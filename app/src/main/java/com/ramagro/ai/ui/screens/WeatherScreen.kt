package com.ramagro.ai.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ramagro.ai.data.model.WeatherData
import com.ramagro.ai.ui.components.*
import com.ramagro.ai.ui.theme.AgroTheme
import com.ramagro.ai.util.GeoMath
import com.ramagro.ai.util.IntentHelper

@Composable
fun WeatherScreen(
    lang: String,
    locationName: String,
    weather: WeatherData,
    dailyAlert: Boolean,
    speakingId: String?,
    onBack: () -> Unit,
    onSearchLocation: (String) -> Unit,
    onToggleAlert: () -> Unit,
    onToggleSpeak: (String, String) -> Unit
) {
    val c = AgroTheme.colors
    val ctx = LocalContext.current
    fun t(hi: String, en: String) = if (lang == "en") en else hi

    var placeQuery by remember { mutableStateOf("") }
    var rangeIdx by remember { mutableIntStateOf(1) }

    val summary = GeoMath.buildHonestWeatherSummary(
        locationName, weather.temp, weather.wind, weather.rainProb, weather.soilMoisture, weather.source, lang
    )
    val days = if (rangeIdx == 0) weather.forecast.take(4) else weather.forecast

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(c.bg),
        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { AppHeader(t("मौसम विवरण", "Weather Details"), onBack = onBack) }

        item {
            SearchBar(
                value = placeQuery,
                onValueChange = { placeQuery = it },
                placeholder = t("शहर या गाँव खोजें (जैसे सीकर, जयपुर)...", "Search city or village..."),
                onSubmit = { if (placeQuery.isNotBlank()) onSearchLocation(placeQuery) }
            )
        }

        item {
            RaCard(containerColor = c.wxClearBg, cornerRadius = 16.dp) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top
                ) {
                    Column {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Icon(Icons.Default.LocationOn, contentDescription = null, tint = c.primary, modifier = Modifier.size(15.dp))
                            Text(locationName, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = c.text)
                        }
                        Spacer(Modifier.height(6.dp))
                        Text("${weather.temp}°C", fontSize = 38.sp, fontWeight = FontWeight.Bold, color = c.text)
                        Text("${weather.condition} · ${t("महसूस ${weather.feelsLike}°C", "Feels ${weather.feelsLike}°C")}", fontSize = 13.sp, color = c.text2)
                    }
                    Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        WeatherGlyph(weather.condition, size = 48.dp)
                        StatusBadge(
                            if (weather.live) t("पूर्वानुमान (Live)", "Live Forecast") else t("कैश डेटा", "Cached"),
                            if (weather.live) BadgeTone.SUCCESS else BadgeTone.WARNING
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    WxCell(t("नमी", "Humidity"), "${weather.humidity}%")
                    WxCell(t("हवा", "Wind"), "${weather.wind} km/h")
                    WxCell(t("मिट्टी*", "Soil*"), weather.soilMoisture?.let { "$it%" } ?: t("अनुपलब्ध", "N/A"))
                    WxCell(t("बारिश", "Rain"), "${weather.rainProb}%")
                }
                Spacer(Modifier.height(10.dp))
                HorizontalDivider(color = c.border)
                Spacer(Modifier.height(8.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Icon(Icons.Default.WbTwilight, contentDescription = null, tint = c.warning, modifier = Modifier.size(15.dp))
                        Text(weather.sunrise, fontSize = 12.sp, color = c.text2)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Icon(Icons.Default.NightsStay, contentDescription = null, tint = c.info, modifier = Modifier.size(15.dp))
                        Text(weather.sunset, fontSize = 12.sp, color = c.text2)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Icon(Icons.Default.WbSunny, contentDescription = null, tint = c.warning, modifier = Modifier.size(15.dp))
                        Text("${weather.maxTemp}° / ${weather.minTemp}°", fontSize = 12.sp, color = c.text2, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }

        item {
            RaCard {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(t("खेती मौसम सारांश", "Farming Weather Summary"), style = MaterialTheme.typography.titleMedium, color = c.text)
                    AudioControls(
                        speaking = speakingId == "wx_detail",
                        onToggle = { onToggleSpeak("wx_detail", summary) },
                        labelListen = t("सुनें", "Listen"),
                        labelStop = t("रोकें", "Stop")
                    )
                }
                Spacer(Modifier.height(8.dp))
                Text(summary, fontSize = 13.5.sp, color = c.text2, lineHeight = 21.sp)
                Spacer(Modifier.height(6.dp))
                Text(
                    t("नोट: स्प्रे की अनुकूलता केवल मौसम पर आधारित है — दवा निर्णय फ़सल जाँच के बाद लें।", "Note: Spray suitability reflects weather only; base treatment on verified crop diagnosis."),
                    fontSize = 11.5.sp,
                    color = c.textMuted
                )
            }
        }

        item {
            RaCard {
                Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(t("दैनिक पूर्वानुमान", "Forecast"), style = MaterialTheme.typography.titleMedium, color = c.text)
                    SegmentedToggle(
                        options = listOf(t("4 दिन", "4-Day"), t("6 दिन", "6-Day")),
                        selectedIndex = rangeIdx,
                        onSelect = { rangeIdx = it },
                        modifier = Modifier.width(156.dp)
                    )
                }
                Spacer(Modifier.height(8.dp))
                days.forEachIndexed { idx, d ->
                    if (idx > 0) HorizontalDivider(color = c.divider)
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(d.day, fontWeight = FontWeight.SemiBold, color = c.text, modifier = Modifier.width(56.dp))
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                            Icon(Icons.Default.Umbrella, contentDescription = null, tint = c.info, modifier = Modifier.size(14.dp))
                            Text("${d.rainProb}%", fontSize = 12.5.sp, color = c.text2)
                        }
                        Text("${d.max}° / ${d.min}°", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = c.text)
                    }
                }
            }
        }

        item {
            RaCard(containerColor = c.sand) {
                Text(t("डेटा स्रोत व पारदर्शिता", "Data Sources"), fontSize = 13.5.sp, fontWeight = FontWeight.Bold, color = c.text)
                Spacer(Modifier.height(4.dp))
                Text("• ${t("पूर्वानुमान स्रोत", "Forecast")}: ${weather.source}", fontSize = 12.5.sp, color = c.text2)
                Text("• ${t("*मिट्टी नमी अनुमानित है (जहाँ उपलब्ध हो); वास्तविक जाँच खेत में करें।", "*Soil moisture is estimated where available; verify in field.")}", fontSize = 12.5.sp, color = c.text2)
            }
        }

        item {
            RaCard {
                Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text(t("दैनिक मौसम सूचना", "Daily Weather Alert"), fontSize = 14.sp, fontWeight = FontWeight.Bold, color = c.text)
                        Text(t("स्थानीय रिमाइंडर प्राथमिकता", "Local reminder preference"), fontSize = 12.sp, color = c.textMuted)
                    }
                    Switch(checked = dailyAlert, onCheckedChange = { onToggleAlert() })
                }
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                SectionHeader(t("मौसम के अनुसार स्प्रे समय", "Weather Spray Suitability"))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SprayBox("6–9 AM", if (weather.sprayOk) t("अनुकूल", "Suitable") else t("सावधान", "Caution"), if (weather.sprayOk) c.mintCard else c.peach, Modifier.weight(1f))
                    SprayBox("12–3 PM", t("तेज़ धूप", "Avoid"), c.yellowPale, Modifier.weight(1f))
                    SprayBox("4–6 PM", t("उपयुक्त", "Good"), c.mintCard, Modifier.weight(1f))
                }
            }
        }

        item {
            PrimaryButton(
                text = t("आधिकारिक IMD जिला चेतावनी", "Official IMD District Alerts"),
                icon = Icons.AutoMirrored.Filled.OpenInNew,
                variant = ButtonVariant.SOFT,
                onClick = { IntentHelper.openUrl(ctx, "https://mausam.imd.gov.in/") }
            )
        }
        item { Spacer(Modifier.height(10.dp)) }
    }
}

@Composable
private fun WxCell(label: String, value: String) {
    val c = AgroTheme.colors
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, fontSize = 11.sp, color = c.textMuted)
        Text(value, fontSize = 13.5.sp, fontWeight = FontWeight.Bold, color = c.text)
    }
}

@Composable
private fun SprayBox(time: String, status: String, bg: androidx.compose.ui.graphics.Color, modifier: Modifier) {
    val c = AgroTheme.colors
    RaCard(modifier = modifier, containerColor = bg, padding = 10.dp) {
        Text(time, fontWeight = FontWeight.Bold, fontSize = 12.5.sp, color = c.text, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        Text(status, fontSize = 11.sp, color = c.text2, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
    }
}
