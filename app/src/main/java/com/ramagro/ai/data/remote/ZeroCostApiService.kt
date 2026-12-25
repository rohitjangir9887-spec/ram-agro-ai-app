package com.ramagro.ai.data.remote

import com.ramagro.ai.data.local.WeatherCacheDao
import com.ramagro.ai.data.local.WeatherCacheEntity
import com.ramagro.ai.data.model.NasaRainResult
import com.ramagro.ai.data.model.SoilGridsResult
import com.ramagro.ai.data.model.WeatherData
import com.ramagro.ai.data.model.WeatherDay
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.*
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class ZeroCostApiService(private val weatherCacheDao: WeatherCacheDao) {

    val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(12, TimeUnit.SECONDS)
        .build()

    private val json = Json { ignoreUnknownKeys = true }

    private val hiDays = listOf("रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि")
    private val enDays = listOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat")

    private fun mapMetSymbol(sym: String): Triple<String, String, String> {
        return when {
            sym.contains("thunder") -> Triple("आँधी-तूफ़ान", "Thunderstorm", "storm")
            sym.contains("rain") || sym.contains("shower") -> Triple("बारिश संभावना", "Rain", "rain")
            sym.contains("fog") -> Triple("कोहरा / धुंध", "Foggy", "fog")
            sym.contains("partly") || sym.contains("fair") -> Triple("आंशिक बादल", "Partly Cloudy", "partly")
            sym.contains("cloudy") -> Triple("बादल छाए", "Cloudy", "cloud")
            else -> Triple("साफ़ आसमान", "Clear Sky", "sun")
        }
    }

    private fun dayLabel(isoDate: String, lang: String): String {
        return runCatching {
            val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.US)
            val d = sdf.parse(isoDate) ?: return ""
            val cal = Calendar.getInstance().apply { time = d }
            val idx = cal.get(Calendar.DAY_OF_WEEK) - 1
            if (lang == "en") enDays[idx] else hiDays[idx]
        }.getOrDefault("")
    }

    private fun nowIso(): String {
        val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        sdf.timeZone = TimeZone.getTimeZone("UTC")
        return sdf.format(Calendar.getInstance().time)
    }

    suspend fun fetchWeather(lat: Double, lng: Double, lang: String): WeatherData = withContext(Dispatchers.IO) {
        val cacheKey = "%.2f,%.2f,%s".format(Locale.US, lat, lng, lang)
        val cached = runCatching { weatherCacheDao.getCache(cacheKey) }.getOrNull()
        if (cached != null && System.currentTimeMillis() - cached.updatedAt < 30 * 60 * 1000L) {
            runCatching { json.decodeFromString<WeatherData>(cached.dataJson) }.getOrNull()?.let {
                return@withContext it
            }
        }

        // Primary: MET Norway
        runCatching {
            val url = "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=%.4f&lon=%.4f"
                .format(Locale.US, lat, lng)
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "RamAgroAI/3.0 (Android; contact: rohitjangir9887@gmail.com)")
                .build()
            httpClient.newCall(req).execute().use { resp ->
                if (resp.isSuccessful) {
                    val body = resp.body?.string().orEmpty()
                    val root = json.parseToJsonElement(body).jsonObject
                    val series = root["properties"]?.jsonObject?.get("timeseries")?.jsonArray
                    if (!series.isNullOrEmpty()) {
                        val nowObj = series[0].jsonObject
                        val dataObj = nowObj["data"]?.jsonObject
                        val details = dataObj?.get("instant")?.jsonObject?.get("details")?.jsonObject
                        val sym = dataObj?.get("next_1_hours")?.jsonObject?.get("summary")?.jsonObject
                            ?.get("symbol_code")?.jsonPrimitive?.contentOrNull
                            ?: dataObj?.get("next_6_hours")?.jsonObject?.get("summary")?.jsonObject
                                ?.get("symbol_code")?.jsonPrimitive?.contentOrNull
                            ?: "clearsky"
                        val (condHi, condEn, _) = mapMetSymbol(sym)
                        val temp = details?.get("air_temperature")?.jsonPrimitive?.doubleOrNull ?: 22.0
                        val humidity = details?.get("relative_humidity")?.jsonPrimitive?.doubleOrNull ?: 50.0
                        val windSpeedMs = details?.get("wind_speed")?.jsonPrimitive?.doubleOrNull ?: 2.0
                        val windKmh = (windSpeedMs * 3.6).roundToInt()
                        val rainMm = dataObj?.get("next_1_hours")?.jsonObject?.get("details")?.jsonObject
                            ?.get("precipitation_amount")?.jsonPrimitive?.doubleOrNull ?: 0.0
                        val rainProb = if (rainMm > 0) min(95, (rainMm * 40).roundToInt()) else 5

                        val dayMap = linkedMapOf<String, MutableList<JsonObject>>()
                        for (el in series) {
                            val item = el.jsonObject
                            val iso = item["time"]?.jsonPrimitive?.contentOrNull?.take(10) ?: continue
                            dayMap.getOrPut(iso) { mutableListOf() }.add(item)
                        }
                        val forecast = dayMap.entries.take(6).map { (iso, items) ->
                            val temps = items.mapNotNull {
                                it["data"]?.jsonObject?.get("instant")?.jsonObject?.get("details")?.jsonObject
                                    ?.get("air_temperature")?.jsonPrimitive?.doubleOrNull
                            }
                            val mid = items[items.size / 2]["data"]?.jsonObject
                            val dSym = mid?.get("next_6_hours")?.jsonObject?.get("summary")?.jsonObject
                                ?.get("symbol_code")?.jsonPrimitive?.contentOrNull ?: "clearsky"
                            val (_, _, icon) = mapMetSymbol(dSym)
                            val rainSum = items.sumOf {
                                it["data"]?.jsonObject?.get("next_1_hours")?.jsonObject?.get("details")?.jsonObject
                                    ?.get("precipitation_amount")?.jsonPrimitive?.doubleOrNull ?: 0.0
                            }
                            WeatherDay(
                                day = dayLabel(iso, lang),
                                max = (temps.maxOrNull() ?: temp).roundToInt(),
                                min = (temps.minOrNull() ?: temp - 8).roundToInt(),
                                rainProb = if (rainSum > 0.2) min(95, (rainSum * 25).roundToInt()) else 5,
                                icon = icon
                            )
                        }
                        val result = WeatherData(
                            temp = temp.roundToInt(),
                            feelsLike = temp.roundToInt(),
                            humidity = humidity.roundToInt(),
                            wind = windKmh,
                            rainMm = ((rainMm * 10).roundToInt() / 10.0),
                            rainProb = rainProb,
                            soilMoisture = null,
                            condition = if (lang == "en") condEn else condHi,
                            maxTemp = forecast.firstOrNull()?.max ?: temp.roundToInt(),
                            minTemp = forecast.firstOrNull()?.min ?: (temp.roundToInt() - 9),
                            sunrise = "—",
                            sunset = "—",
                            sprayOk = windKmh < 12 && rainProb < 35,
                            forecast = forecast,
                            source = "MET Norway (api.met.no)",
                            updatedAt = nowIso(),
                            live = true
                        )
                        weatherCacheDao.putCache(
                            WeatherCacheEntity(cacheKey, json.encodeToString(result), System.currentTimeMillis())
                        )
                        return@withContext result
                    }
                }
            }
        }

        // Fallback: Open-Meteo
        val omUrl = "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lng" +
            "&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m" +
            "&hourly=precipitation_probability,soil_moisture_0_to_1cm" +
            "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset" +
            "&timezone=auto&forecast_days=6"
        val req = Request.Builder().url(omUrl).build()
        httpClient.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) {
                if (cached != null) {
                    runCatching { json.decodeFromString<WeatherData>(cached.dataJson) }.getOrNull()?.let {
                        return@withContext it
                    }
                }
                error("Weather unavailable")
            }
            val root = json.parseToJsonElement(resp.body?.string().orEmpty()).jsonObject
            val c = root["current"]!!.jsonObject
            val wind = (c["wind_speed_10m"]?.jsonPrimitive?.doubleOrNull ?: 8.0).roundToInt()
            val rainProb = root["hourly"]?.jsonObject?.get("precipitation_probability")?.jsonArray
                ?.firstOrNull()?.jsonPrimitive?.intOrNull ?: 0
            val soilRaw = root["hourly"]?.jsonObject?.get("soil_moisture_0_to_1cm")?.jsonArray
                ?.firstOrNull()?.jsonPrimitive?.doubleOrNull
            val soilMoisture = soilRaw?.let { min(99, max(5, (it * 100).roundToInt())) }
            val daily = root["daily"]?.jsonObject
            val sunriseRaw = daily?.get("sunrise")?.jsonArray?.firstOrNull()?.jsonPrimitive?.contentOrNull.orEmpty()
            val sunsetRaw = daily?.get("sunset")?.jsonArray?.firstOrNull()?.jsonPrimitive?.contentOrNull.orEmpty()
            val sunrise = if ("T" in sunriseRaw) sunriseRaw.substringAfter("T").take(5) else "—"
            val sunset = if ("T" in sunsetRaw) sunsetRaw.substringAfter("T").take(5) else "—"
            val times = daily?.get("time")?.jsonArray.orEmpty()
            val wCodes = daily?.get("weather_code")?.jsonArray.orEmpty()
            val maxArr = daily?.get("temperature_2m_max")?.jsonArray.orEmpty()
            val minArr = daily?.get("temperature_2m_min")?.jsonArray.orEmpty()
            val rainArr = daily?.get("precipitation_probability_max")?.jsonArray.orEmpty()
            val forecast = times.take(6).mapIndexed { i, el ->
                val dc = wCodes.getOrNull(i)?.jsonPrimitive?.intOrNull ?: 0
                val icon = when {
                    dc >= 61 -> "rain"
                    dc >= 45 -> "fog"
                    dc >= 2 -> "partly"
                    else -> "sun"
                }
                WeatherDay(
                    day = dayLabel(el.jsonPrimitive.content, lang),
                    max = (maxArr.getOrNull(i)?.jsonPrimitive?.doubleOrNull ?: 24.0).roundToInt(),
                    min = (minArr.getOrNull(i)?.jsonPrimitive?.doubleOrNull ?: 12.0).roundToInt(),
                    rainProb = rainArr.getOrNull(i)?.jsonPrimitive?.intOrNull ?: 0,
                    icon = icon
                )
            }
            val temp = c["temperature_2m"]?.jsonPrimitive?.doubleOrNull ?: 22.0
            val wCode = c["weather_code"]?.jsonPrimitive?.intOrNull ?: 0
            val cond = when {
                wCode >= 61 -> if (lang == "en") "Rain" else "बारिश"
                wCode >= 2 -> if (lang == "en") "Partly Cloudy" else "आंशिक बादल"
                else -> if (lang == "en") "Clear Sky" else "साफ़ आसमान"
            }
            val result = WeatherData(
                temp = temp.roundToInt(),
                feelsLike = (c["apparent_temperature"]?.jsonPrimitive?.doubleOrNull ?: temp).roundToInt(),
                humidity = (c["relative_humidity_2m"]?.jsonPrimitive?.doubleOrNull ?: 50.0).roundToInt(),
                wind = wind,
                rainMm = (((c["precipitation"]?.jsonPrimitive?.doubleOrNull ?: 0.0) * 10).roundToInt() / 10.0),
                rainProb = rainProb,
                soilMoisture = soilMoisture,
                condition = cond,
                maxTemp = forecast.firstOrNull()?.max ?: temp.roundToInt(),
                minTemp = forecast.firstOrNull()?.min ?: (temp.roundToInt() - 9),
                sunrise = sunrise,
                sunset = sunset,
                sprayOk = wind < 12 && rainProb < 35,
                forecast = forecast,
                source = "Open-Meteo (Free)",
                updatedAt = nowIso(),
                live = true
            )
            weatherCacheDao.putCache(
                WeatherCacheEntity(cacheKey, json.encodeToString(result), System.currentTimeMillis())
            )
            return@withContext result
        }
    }

    suspend fun reverseGeocode(lat: Double, lng: Double, lang: String): String? = withContext(Dispatchers.IO) {
        runCatching {
            val accept = if (lang == "en") "en" else "hi"
            val url = "https://nominatim.openstreetmap.org/reverse?format=json&lat=$lat&lon=$lng&accept-language=$accept"
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "RamAgroAI/3.0 (Android)")
                .build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@withContext null
                val a = json.parseToJsonElement(resp.body?.string().orEmpty()).jsonObject["address"]?.jsonObject ?: return@withContext null
                val village = a["village"]?.jsonPrimitive?.contentOrNull
                    ?: a["suburb"]?.jsonPrimitive?.contentOrNull
                    ?: a["town"]?.jsonPrimitive?.contentOrNull
                    ?: a["city_district"]?.jsonPrimitive?.contentOrNull
                    ?: a["city"]?.jsonPrimitive?.contentOrNull
                val district = a["county"]?.jsonPrimitive?.contentOrNull
                    ?: a["state_district"]?.jsonPrimitive?.contentOrNull
                    ?: a["state"]?.jsonPrimitive?.contentOrNull
                when {
                    village != null && district != null -> "$village, $district"
                    else -> village ?: district
                }
            }
        }.getOrNull()
    }

    suspend fun searchLocation(query: String): Pair<String, Pair<Double, Double>>? = withContext(Dispatchers.IO) {
        runCatching {
            val encoded = URLEncoder.encode(query.trim(), "UTF-8")
            val url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=$encoded"
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "RamAgroAI/3.0 (Android)")
                .build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@withContext null
                val arr = json.parseToJsonElement(resp.body?.string().orEmpty()).jsonArray
                val item = arr.firstOrNull()?.jsonObject ?: return@withContext null
                val lat = item["lat"]?.jsonPrimitive?.contentOrNull?.toDoubleOrNull() ?: return@withContext null
                val lng = item["lon"]?.jsonPrimitive?.contentOrNull?.toDoubleOrNull() ?: return@withContext null
                val disp = item["display_name"]?.jsonPrimitive?.contentOrNull
                    ?.split(",")?.take(2)?.joinToString(",")?.trim()
                    ?: query
                disp to (lat to lng)
            }
        }.getOrNull()
    }

    suspend fun fetchRainViewerTileTemplate(): String? = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder().url("https://api.rainviewer.com/public/weather-maps.json").build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@withContext null
                val root = json.parseToJsonElement(resp.body?.string().orEmpty()).jsonObject
                val host = root["host"]?.jsonPrimitive?.contentOrNull ?: return@withContext null
                val past = root["radar"]?.jsonObject?.get("past")?.jsonArray ?: return@withContext null
                val path = past.lastOrNull()?.jsonObject?.get("path")?.jsonPrimitive?.contentOrNull ?: return@withContext null
                "$host$path/256/{z}/{x}/{y}/2/1_1.png"
            }
        }.getOrNull()
    }

    suspend fun fetchNasaPowerHistory(lat: Double, lng: Double): NasaRainResult? = withContext(Dispatchers.IO) {
        runCatching {
            val endCal = Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, -3) }
            val startCal = Calendar.getInstance().apply { time = endCal.time; add(Calendar.DAY_OF_YEAR, -14) }
            val fmt = SimpleDateFormat("yyyyMMdd", Locale.US)
            val url = "https://power.larc.nasa.gov/api/temporal/daily/point?parameters=PRECTOTCORR,T2M_MAX,T2M_MIN&community=AG" +
                "&longitude=${"%.3f".format(Locale.US, lng)}&latitude=${"%.3f".format(Locale.US, lat)}" +
                "&start=${fmt.format(startCal.time)}&end=${fmt.format(endCal.time)}&format=JSON"
            val req = Request.Builder().url(url).build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@withContext null
                val root = json.parseToJsonElement(resp.body?.string().orEmpty()).jsonObject
                val prec = root["properties"]?.jsonObject?.get("parameter")?.jsonObject?.get("PRECTOTCORR")?.jsonObject
                    ?: return@withContext null
                val vals = prec.values.mapNotNull { it.jsonPrimitive.doubleOrNull }.filter { it > -90 }
                val total = vals.sumOf { max(0.0, it) }
                NasaRainResult(
                    days = vals.size,
                    totalRainMm = ((total * 10).roundToInt() / 10.0),
                    avgRainMm = if (vals.isNotEmpty()) ((total / vals.size * 100).roundToInt() / 100.0) else 0.0,
                    source = "NASA POWER (AG)"
                )
            }
        }.getOrNull()
    }

    suspend fun fetchSoilGridsEstimate(lat: Double, lng: Double): SoilGridsResult? = withContext(Dispatchers.IO) {
        runCatching {
            val url = "https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${"%.4f".format(Locale.US, lng)}" +
                "&lat=${"%.4f".format(Locale.US, lat)}&property=phh2o&property=soc&property=clay&property=sand&depth=0-5cm&value=mean"
            val req = Request.Builder().url(url).build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@withContext null
                val root = json.parseToJsonElement(resp.body?.string().orEmpty()).jsonObject
                val layers = root["properties"]?.jsonObject?.get("layers")?.jsonArray ?: return@withContext null
                fun pick(name: String): Double? {
                    val l = layers.firstOrNull { it.jsonObject["name"]?.jsonPrimitive?.contentOrNull == name }?.jsonObject
                        ?: return null
                    val mean = l["depths"]?.jsonArray?.firstOrNull()?.jsonObject?.get("values")?.jsonObject
                        ?.get("mean")?.jsonPrimitive?.doubleOrNull ?: return null
                    val factor = l["unit_measure"]?.jsonObject?.get("d_factor")?.jsonPrimitive?.doubleOrNull ?: 1.0
                    return ((mean / factor) * 10).roundToInt() / 10.0
                }
                SoilGridsResult(
                    ph = pick("phh2o"),
                    soc = pick("soc"),
                    clay = pick("clay"),
                    sand = pick("sand"),
                    source = "SoilGrids (क्षेत्रीय अनुमान — असली जाँच हेतु Soil Health Card कराएँ)"
                )
            }
        }.getOrNull()
    }

    suspend fun checkBackendHealth(baseUrl: String): Boolean = withContext(Dispatchers.IO) {
        val clean = baseUrl.trim().trimEnd('/')
        if (clean.isBlank()) return@withContext false
        runCatching {
            val req = Request.Builder().url("$clean/api/health").build()
            httpClient.newCall(req).execute().use { it.isSuccessful }
        }.getOrDefault(false)
    }
}
