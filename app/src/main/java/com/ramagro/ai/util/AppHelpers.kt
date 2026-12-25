package com.ramagro.ai.util

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.ramagro.ai.data.model.FieldAreaResult
import com.ramagro.ai.data.model.GeoPoint
import com.ramagro.ai.data.model.WaterBudgetResult
import com.ramagro.ai.data.seed.AgriData
import java.net.URLEncoder
import java.util.Locale
import kotlin.math.*

object GeoMath {
    private const val EARTH_RADIUS_M = 6378137.0

    fun computeFieldArea(points: List<GeoPoint>, bighaType: String = "pucca"): FieldAreaResult {
        if (points.size < 3) return FieldAreaResult(0, 0.0, 0.0, 0.0)
        // Spherical polygon area (same method as @turf/area)
        var areaRad = 0.0
        val n = points.size
        for (i in 0 until n) {
            val p1 = points[i]
            val p2 = points[(i + 1) % n]
            val p3 = points[(i + 2) % n]
            val lowerLng = Math.toRadians(p1.lng)
            val middleLat = Math.toRadians(p2.lat)
            val upperLng = Math.toRadians(p3.lng)
            areaRad += (upperLng - lowerLng) * sin(middleLat)
        }
        val sqm = abs(areaRad * EARTH_RADIUS_M * EARTH_RADIUS_M / 2.0)
        val bighaSqm = AgriData.BIGHA_PRESETS.firstOrNull { it.id == bighaType }?.sqm ?: 2529.285
        return FieldAreaResult(
            sqm = sqm.roundToInt(),
            acre = round2(sqm / 4046.8564),
            hectare = round2(sqm / 10000.0),
            bigha = round2(sqm / bighaSqm)
        )
    }

    private fun round2(v: Double): Double = (v * 100.0).roundToInt() / 100.0

    fun estimateWaterBudget(
        crop: String,
        areaBigha: Double,
        temp: Int,
        rainMm: Double,
        soilMoisture: Int?
    ): WaterBudgetResult {
        val kcMap = mapOf(
            "गेहूँ" to 0.95, "सरसों" to 0.8, "धान" to 1.15, "टमाटर" to 1.0,
            "प्याज़" to 0.85, "बाजरा" to 0.7, "चना" to 0.75, "कपास" to 1.05
        )
        val kc = kcMap[crop] ?: 0.9
        val et0 = (0.17 * temp + 0.5).coerceIn(2.5, 7.5)
        val needMm = max(0.0, et0 * kc - rainMm * 0.8)
        val litersPerDay = (needMm * 2529.285 * areaBigha.coerceAtLeast(0.1)).roundToInt()
        val irrigateNow = if (soilMoisture != null) soilMoisture < 20 else needMm > 3.0
        val note = if (irrigateNow) {
            "अनुमानित दैनिक आवश्यकता ~${"%.1f".format(Locale.US, needMm)} mm (${formatInr(litersPerDay)} L/$areaBigha बीघा) — हल्की सिंचाई की योजना बनाएँ।"
        } else {
            "फ़िलहाल नमी संतुलित है (~${"%.1f".format(Locale.US, needMm)} mm/दिन आवश्यकता)।"
        }
        return WaterBudgetResult(
            kc = kc,
            et0 = (et0 * 10).roundToInt() / 10.0,
            needMm = (needMm * 10).roundToInt() / 10.0,
            litersPerDay = litersPerDay,
            irrigateNow = irrigateNow,
            note = note
        )
    }

    fun buildHonestWeatherSummary(
        location: String,
        temp: Int,
        wind: Int,
        rainProb: Int,
        soilMoisture: Int?,
        source: String,
        lang: String
    ): String {
        val sprayOk = wind < 12 && rainProb < 35
        val src = source.ifBlank { "MET Norway" }
        return if (lang == "en") {
            "$location: ${temp}°C, wind $wind km/h, rain chance $rainProb% ($src).\n\n" +
                (if (sprayOk) "Morning 6–10 AM is suitable for spraying." else "Postpone spraying due to wind or rain risk.") +
                (if (soilMoisture != null) " Estimated soil moisture: $soilMoisture%." else "")
        } else {
            "$location: तापमान ${temp}°C, हवा $wind km/h और बारिश संभावना $rainProb% ($src)।\n\n" +
                (if (sprayOk) "सुबह 6 से 10 बजे के बीच छिड़काव के लिए मौसम अनुकूल है।" else "तेज़ हवा या बारिश संभावना के कारण अभी छिड़काव टालें।") +
                (if (soilMoisture != null) " अनुमानित मिट्टी नमी: $soilMoisture%।" else " वास्तविक मिट्टी नमी की जाँच खेत में हाथ से करें।")
        }
    }

    fun formatInr(amount: Int): String {
        val s = abs(amount).toString()
        val formatted = if (s.length <= 3) s else {
            val last3 = s.takeLast(3)
            val rest = s.dropLast(3)
            val sb = StringBuilder()
            var count = 0
            for (i in rest.length - 1 downTo 0) {
                sb.append(rest[i])
                count++
                if (count == 2 && i != 0) {
                    sb.append(',')
                    count = 0
                }
            }
            sb.reverse().toString() + "," + last3
        }
        return if (amount < 0) "-$formatted" else formatted
    }
}

object QrCodeUtil {
    fun generateQrBitmap(content: String, sizePx: Int = 512): Bitmap? {
        return runCatching {
            val hints = mapOf(
                EncodeHintType.MARGIN to 1,
                EncodeHintType.CHARACTER_SET to "UTF-8"
            )
            val matrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, sizePx, sizePx, hints)
            val bmp = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
            for (x in 0 until sizePx) {
                for (y in 0 until sizePx) {
                    bmp.setPixel(x, y, if (matrix[x, y]) Color.BLACK else Color.WHITE)
                }
            }
            bmp
        }.getOrNull()
    }
}

class TtsHelper(context: Context) : TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = TextToSpeech(context.applicationContext, this)
    private var ready = false
    private var onComplete: (() -> Unit)? = null

    override fun onInit(status: Int) {
        ready = status == TextToSpeech.SUCCESS
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {}
            override fun onDone(utteranceId: String?) { onComplete?.invoke() }
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) { onComplete?.invoke() }
        })
    }

    fun speak(text: String, lang: String, onDone: () -> Unit = {}) {
        onComplete = onDone
        if (!ready) {
            onDone()
            return
        }
        tts?.language = if (lang == "en") Locale.forLanguageTag("en-IN") else Locale.forLanguageTag("hi-IN")
        tts?.setSpeechRate(0.96f)
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ram_agro_tts_${System.currentTimeMillis()}")
    }

    fun stop() {
        runCatching { tts?.stop() }
        onComplete = null
    }

    fun shutdown() {
        runCatching {
            tts?.stop()
            tts?.shutdown()
        }
        tts = null
    }
}

object IntentHelper {
    fun shareWhatsApp(context: Context, text: String) {
        val url = "https://wa.me/?text=${URLEncoder.encode(text, "UTF-8")}"
        val waIntent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
        val fallback = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
        }
        runCatching { context.startActivity(waIntent) }
            .onFailure { runCatching { context.startActivity(Intent.createChooser(fallback, "Share")) } }
    }

    fun openUrl(context: Context, url: String) {
        runCatching {
            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        }
    }

    fun dialPhone(context: Context, phone: String) {
        runCatching {
            context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone")))
        }
    }
}
