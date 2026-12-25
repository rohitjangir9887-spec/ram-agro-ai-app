package com.ramagro.ai.data.model

import kotlinx.serialization.Serializable

@Serializable
data class TreatmentOption(
    val name: String,
    val type: String,
    val amount: String,
    val perUnit: String,
    val timing: String,
    val repeat: String
)

@Serializable
data class WeatherDay(
    val day: String,
    val max: Int,
    val min: Int,
    val rainProb: Int,
    val icon: String
)

@Serializable
data class WeatherData(
    val temp: Int = 22,
    val feelsLike: Int = 21,
    val humidity: Int = 48,
    val wind: Int = 8,
    val rainMm: Double = 0.0,
    val rainProb: Int = 8,
    val soilMoisture: Int? = null,
    val condition: String = "साफ़ आसमान",
    val maxTemp: Int = 23,
    val minTemp: Int = 11,
    val sunrise: String = "—",
    val sunset: String = "—",
    val sprayOk: Boolean = true,
    val forecast: List<WeatherDay> = defaultForecast(),
    val source: String = "Cached default (MET Norway pending)",
    val updatedAt: String = "",
    val live: Boolean = false
) {
    companion object {
        fun defaultForecast() = listOf(
            WeatherDay("गुरु", 26, 11, 0, "fog"),
            WeatherDay("शुक्र", 26, 12, 0, "fog"),
            WeatherDay("शनि", 24, 10, 35, "rain"),
            WeatherDay("रवि", 23, 9, 10, "fog"),
            WeatherDay("सोम", 19, 8, 0, "sun"),
            WeatherDay("मंगल", 22, 9, 0, "sun")
        )
    }
}

data class CropNpk(
    val id: String,
    val name: String,
    val nameEn: String,
    val n: Double,
    val p: Double,
    val k: Double
)

data class AreaUnit(
    val id: String,
    val label: String,
    val toAcreFactor: Double
)

data class BighaPreset(
    val id: String,
    val label: String,
    val sqm: Double
)

data class OutbreakAlert(
    val id: String,
    val name: String,
    val village: String,
    val dist: String,
    val severity: String,
    val lat: Double,
    val lng: Double
)

data class MandiItem(
    val id: String,
    val commodity: String,
    val market: String,
    val date: String,
    val price: Int,
    val change: Double,
    val unit: String = "Q"
)

data class AgriProduct(
    val id: String,
    val category: String,
    val categoryHi: String,
    val name: String,
    val brand: String,
    val mrp: Int,
    val price: Int,
    val discount: Int,
    val sizes: Int,
    val dose: String
)

data class DealerInfo(
    val id: String,
    val name: String,
    val type: String,
    val distance: String,
    val phone: String,
    val address: String,
    val lat: Double,
    val lng: Double,
    val stock: List<String>
)

data class GovtScheme(
    val id: String,
    val name: String,
    val benefit: String,
    val desc: String,
    val status: String,
    val url: String
)

data class AgriArticle(
    val id: String,
    val tag: String,
    val title: String,
    val readTime: String,
    val summary: String
)

data class NaturalProduct(
    val id: String,
    val category: String,
    val name: String,
    val nameEn: String,
    val purpose: String,
    val purposeEn: String,
    val dosePerAcre: Double,
    val unit: String,
    val tankDose: String,
    val prepDays: String,
    val ingredients: List<String>,
    val steps: List<String>,
    val videoUrl: String,
    val refUrl: String,
    val refLabel: String,
    val accentHex: Long,
    val bgHex: Long
)

data class CommunityReply(
    val id: String,
    val author: String,
    val text: String
)

data class CommunityPost(
    val id: String,
    val author: String,
    val village: String,
    val crop: String,
    val title: String,
    val body: String,
    val photoPath: String = "",
    val likes: Int = 0,
    val createdAt: String,
    val replies: List<CommunityReply> = emptyList()
)

data class ScanReport(
    val id: String,
    val crop: String,
    val category: String,
    val diseaseName: String,
    val subtitle: String,
    val severity: String,
    val affectedPart: String = "",
    val location: String = "",
    val imagePath: String = "",
    val source: String = "offline_icar_guide",
    val chemical: TreatmentOption,
    val organic: TreatmentOption,
    val tips: List<String>,
    val createdAt: String
)

data class GeoPoint(
    val lat: Double,
    val lng: Double
)

data class FieldAreaResult(
    val sqm: Int,
    val acre: Double,
    val hectare: Double,
    val bigha: Double
)

data class WaterBudgetResult(
    val kc: Double,
    val et0: Double,
    val needMm: Double,
    val litersPerDay: Int,
    val irrigateNow: Boolean,
    val note: String
)

data class NasaRainResult(
    val days: Int,
    val totalRainMm: Double,
    val avgRainMm: Double,
    val source: String
)

data class SoilGridsResult(
    val ph: Double?,
    val soc: Double?,
    val clay: Double?,
    val sand: Double?,
    val source: String
)

data class SeedSpec(
    val seedRatePerAcreKg: Double,
    val seedsPerGram: Double,
    val germPct: Int,
    val spacingNote: String
)

data class GrainCalcResult(
    val crop: String,
    val bigha: Double,
    val seedKg: Double,
    val measuredPerGram: String,
    val totalSeeds: Int,
    val expectedPlants: Int,
    val spacingNote: String,
    val germPct: Int
)

data class FertilizerResult(
    val crop: String,
    val area: Double,
    val unitLabel: String,
    val ureaKg: Int,
    val ureaBags: Double,
    val dapKg: Int,
    val dapBags: Double,
    val mopKg: Int,
    val mopBags: Double
)

data class TokenPrefill(
    val crop: String,
    val area: Double,
    val unit: String,
    val bags: Int
)

enum class ThemeMode { LIGHT, DARK, SYSTEM }

data class UserPrefs(
    val onboarded: Boolean = false,
    val lang: String = "hi",
    val farmerName: String = "",
    val themeMode: ThemeMode = ThemeMode.LIGHT,
    val weatherAlert: Boolean = false,
    val favorites: Set<String> = emptySet(),
    val savedSchemes: Set<String> = emptySet(),
    val postLikes: Set<String> = emptySet(),
    val backendUrl: String = "",
    val nimApiKey: String = "",
    val nimModel: String = "nvidia/nemotron-nano-12b-v2-vl"
)
