package com.ramagro.ai.ui.screens

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ramagro.ai.data.model.FieldAreaResult
import com.ramagro.ai.data.model.GeoPoint
import com.ramagro.ai.data.seed.AgriData
import com.ramagro.ai.ui.MainViewModel
import com.ramagro.ai.ui.components.*
import com.ramagro.ai.ui.theme.AgroTheme
import com.ramagro.ai.util.GeoMath
import com.ramagro.ai.util.QrCodeUtil
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.math.*

private object OsmTileLoader {
    private val client = OkHttpClient.Builder()
        .connectTimeout(6, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .build()

    private val cache = object : LinkedHashMap<String, Bitmap>(64, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Bitmap>?): Boolean = size > 80
    }

    suspend fun fetchTile(url: String): Bitmap? = withContext(Dispatchers.IO) {
        synchronized(cache) { cache[url]?.let { return@withContext it } }
        runCatching {
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "RamAgroAI/1.0 Android (offline-first farming assistant)")
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use null
                val bytes = resp.body?.bytes() ?: return@use null
                val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return@use null
                synchronized(cache) { cache[url] = bmp }
                bmp
            }
        }.getOrNull()
    }
}

private fun latLngToWorld(lat: Double, lng: Double, zoom: Int): Pair<Double, Double> {
    val n = (1 shl zoom).toDouble()
    val x = (lng + 180.0) / 360.0 * n * 256.0
    val latRad = Math.toRadians(lat.coerceIn(-85.0511, 85.0511))
    val y = (1.0 - ln(tan(latRad) + 1.0 / cos(latRad)) / PI) / 2.0 * n * 256.0
    return x to y
}

private fun worldToLatLng(wx: Double, wy: Double, zoom: Int): GeoPoint {
    val n = (1 shl zoom).toDouble()
    val lng = wx / (n * 256.0) * 360.0 - 180.0
    val latRad = atan(sinh(PI * (1.0 - 2.0 * wy / (n * 256.0))))
    return GeoPoint(Math.toDegrees(latRad), lng)
}

@Composable
fun LiveMapScreen(
    vm: MainViewModel,
    lang: String,
    startMeasure: Boolean,
    onBack: () -> Unit,
    onRequestGps: () -> Unit,
    onUseAreaInCalc: (Double) -> Unit
) {
    val c = AgroTheme.colors
    val en = lang == "en"
    val coords by vm.coords.collectAsState()
    val locationName by vm.locationName.collectAsState()
    val isOnline by vm.isOnline.collectAsState()

    var center by remember { mutableStateOf(coords) }
    var zoom by remember { mutableIntStateOf(if (startMeasure) 16 else 11) }
    var panOffset by remember { mutableStateOf(Offset.Zero) }
    var mapSize by remember { mutableStateOf(IntSize(1, 1)) }

    var measureMode by remember { mutableStateOf(startMeasure) }
    var showRadar by remember { mutableStateOf(false) }
    var radarTemplate by remember { mutableStateOf<String?>(null) }
    var showAlerts by remember { mutableStateOf(true) }
    var showDealers by remember { mutableStateOf(true) }
    var bighaType by remember { mutableStateOf("pucca") }
    var polygonPoints by remember { mutableStateOf<List<GeoPoint>>(emptyList()) }
    var searchQuery by remember { mutableStateOf("") }

    var savePlotName by remember { mutableStateOf("") }
    var savePlotCrop by remember { mutableStateOf("गेहूँ") }
    var showSaveDialog by remember { mutableStateOf(false) }
    var qrPlotCode by remember { mutableStateOf<String?>(null) }
    var qrAreaSnapshot by remember { mutableStateOf<FieldAreaResult?>(null) }

    val areaResult = remember(polygonPoints, bighaType) {
        GeoMath.computeFieldArea(polygonPoints, bighaType)
    }

    LaunchedEffect(coords) {
        if (!measureMode) center = coords
    }

    LaunchedEffect(showRadar) {
        if (showRadar && radarTemplate == null) {
            radarTemplate = vm.repo.api.fetchRainViewerTileTemplate()
        }
    }

    // Tile loading for current viewport
    val centerWorld = remember(center, zoom) { latLngToWorld(center.lat, center.lng, zoom) }
    val originWx = centerWorld.first - mapSize.width / 2.0 - panOffset.x
    val originWy = centerWorld.second - mapSize.height / 2.0 - panOffset.y
    val maxTile = (1 shl zoom) - 1
    val startTx = floor(originWx / 256.0).toInt().coerceIn(0, maxTile)
    val endTx = floor((originWx + mapSize.width) / 256.0).toInt().coerceIn(0, maxTile)
    val startTy = floor(originWy / 256.0).toInt().coerceIn(0, maxTile)
    val endTy = floor((originWy + mapSize.height) / 256.0).toInt().coerceIn(0, maxTile)

    val tiles = remember { mutableStateMapOf<String, Bitmap>() }
    val radarTiles = remember { mutableStateMapOf<String, Bitmap>() }

    LaunchedEffect(startTx, endTx, startTy, endTy, zoom, isOnline, showRadar, radarTemplate) {
        if (!isOnline) return@LaunchedEffect
        for (tx in startTx..endTx) {
            for (ty in startTy..endTy) {
                val key = "$zoom/$tx/$ty"
                if (!tiles.containsKey(key)) {
                    OsmTileLoader.fetchTile("https://tile.openstreetmap.org/$key.png")?.let {
                        tiles[key] = it
                    }
                }
                val rTpl = radarTemplate
                if (showRadar && rTpl != null && !radarTiles.containsKey(key)) {
                    val rUrl = rTpl.replace("{z}", "$zoom").replace("{x}", "$tx").replace("{y}", "$ty")
                    OsmTileLoader.fetchTile(rUrl)?.let {
                        radarTiles[key] = it
                    }
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(c.bg)
    ) {
        Box(modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)) {
            AppHeader(
                title = if (en) "Live Farm Map" else "लाइव खेत नक्शा",
                onBack = onBack,
                right = {
                    IconButton(onClick = {
                        onRequestGps()
                        center = coords
                        panOffset = Offset.Zero
                    }) {
                        Icon(Icons.Default.MyLocation, contentDescription = "GPS", tint = c.primary)
                    }
                }
            )
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            SearchBar(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = if (en) "Search village, mandi or city..." else "गाँव, मंडी या शहर खोजें...",
                onSubmit = { vm.searchLocation(searchQuery) }
            )

            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                item {
                    FilterChipPill(
                        text = if (en) "Measure Plot" else "खेत नापें",
                        selected = measureMode,
                        icon = Icons.Default.Straighten,
                        onClick = { measureMode = !measureMode }
                    )
                }
                item {
                    FilterChipPill(
                        text = if (en) "Rain Radar" else "बारिश रडार",
                        selected = showRadar,
                        icon = Icons.Default.WaterDrop,
                        onClick = { showRadar = !showRadar }
                    )
                }
                item {
                    FilterChipPill(
                        text = if (en) "Alerts" else "रोग चेतावनी",
                        selected = showAlerts,
                        icon = Icons.Default.Warning,
                        onClick = { showAlerts = !showAlerts }
                    )
                }
                item {
                    FilterChipPill(
                        text = if (en) "Dealers" else "केंद्र",
                        selected = showDealers,
                        icon = Icons.Default.Storefront,
                        onClick = { showDealers = !showDealers }
                    )
                }
            }
        }

        Spacer(Modifier.height(8.dp))

        // Interactive Slippy OSM Tile Canvas
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .padding(horizontal = 16.dp)
                .clip(RoundedCornerShape(16.dp))
                .border(1.dp, c.border, RoundedCornerShape(16.dp))
                .background(if (c.isDark) Color(0xFF10201B) else Color(0xFFE5EFE9))
                .onSizeChanged { mapSize = it }
                .pointerInput(measureMode, zoom, center) {
                    detectTransformGestures { _, pan, gestureZoom, _ ->
                        panOffset += pan
                        if (gestureZoom > 1.35f && zoom < 18) {
                            zoom += 1
                            panOffset = Offset.Zero
                        } else if (gestureZoom < 0.7f && zoom > 5) {
                            zoom -= 1
                            panOffset = Offset.Zero
                        }
                    }
                }
                .pointerInput(measureMode, zoom, center, panOffset, mapSize) {
                    detectTapGestures { tap ->
                        if (measureMode) {
                            val cw = latLngToWorld(center.lat, center.lng, zoom)
                            val wx = cw.first - mapSize.width / 2.0 - panOffset.x + tap.x
                            val wy = cw.second - mapSize.height / 2.0 - panOffset.y + tap.y
                            polygonPoints = polygonPoints + worldToLatLng(wx, wy, zoom)
                        }
                    }
                }
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                // Offline grid background
                val gridStep = 48.dp.toPx()
                val gridColor = if (c.isDark) Color(0xFF1D3A30) else Color(0xFFD2E1D8)
                var gx = (panOffset.x % gridStep)
                while (gx < size.width) {
                    drawLine(gridColor, Offset(gx, 0f), Offset(gx, size.height), strokeWidth = 1f)
                    gx += gridStep
                }
                var gy = (panOffset.y % gridStep)
                while (gy < size.height) {
                    drawLine(gridColor, Offset(0f, gy), Offset(size.width, gy), strokeWidth = 1f)
                    gy += gridStep
                }

                // OSM + RainViewer tiles
                val cw = latLngToWorld(center.lat, center.lng, zoom)
                val ox = cw.first - size.width / 2.0 - panOffset.x
                val oy = cw.second - size.height / 2.0 - panOffset.y

                for (tx in startTx..endTx) {
                    for (ty in startTy..endTy) {
                        val key = "$zoom/$tx/$ty"
                        val dstX = (tx * 256.0 - ox).roundToInt()
                        val dstY = (ty * 256.0 - oy).roundToInt()
                        tiles[key]?.let { bmp ->
                            drawImage(
                                image = bmp.asImageBitmap(),
                                dstOffset = IntOffset(dstX, dstY),
                                dstSize = IntSize(257, 257)
                            )
                        }
                        if (showRadar) {
                            radarTiles[key]?.let { bmp ->
                                drawImage(
                                    image = bmp.asImageBitmap(),
                                    dstOffset = IntOffset(dstX, dstY),
                                    dstSize = IntSize(257, 257),
                                    alpha = 0.55f
                                )
                            }
                        }
                    }
                }

                fun toScreen(pt: GeoPoint): Offset {
                    val w = latLngToWorld(pt.lat, pt.lng, zoom)
                    return Offset((w.first - ox).toFloat(), (w.second - oy).toFloat())
                }

                // Outbreak alert markers
                if (showAlerts) {
                    AgriData.OUTBREAK_ALERTS.forEach { alert ->
                        val p = toScreen(GeoPoint(alert.lat, alert.lng))
                        drawCircle(Color(0x33DC2626), radius = 26f, center = p)
                        drawCircle(Color(0xFFDC2626), radius = 10f, center = p)
                        drawCircle(Color.White, radius = 4f, center = p)
                    }
                }

                // Dealer markers
                if (showDealers) {
                    AgriData.OFFLINE_DEALERS.forEach { d ->
                        val p = toScreen(GeoPoint(d.lat, d.lng))
                        drawCircle(Color(0xFF0369A1), radius = 11f, center = p)
                        drawCircle(Color.White, radius = 4.5f, center = p)
                    }
                }

                // Current GPS pin
                val myPos = toScreen(coords)
                drawCircle(Color(0x4000875A), radius = 22f, center = myPos)
                drawCircle(Color(0xFF00875A), radius = 9f, center = myPos)
                drawCircle(Color.White, radius = 3.5f, center = myPos)

                // Measurement polygon
                if (polygonPoints.isNotEmpty()) {
                    val screenPts = polygonPoints.map(::toScreen)
                    val path = Path().apply {
                        moveTo(screenPts.first().x, screenPts.first().y)
                        for (i in 1 until screenPts.size) lineTo(screenPts[i].x, screenPts[i].y)
                        if (screenPts.size >= 3) close()
                    }
                    if (screenPts.size >= 3) {
                        drawPath(path, color = Color(0x4000875A))
                    }
                    drawPath(path, color = Color(0xFF00875A), style = Stroke(width = 4f))
                    screenPts.forEachIndexed { _, pt ->
                        drawCircle(Color.White, radius = 10f, center = pt)
                        drawCircle(Color(0xFF00875A), radius = 6.5f, center = pt)
                    }
                }
            }

            // Location pill top-left
            Box(
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(10.dp)
                    .clip(RoundedCornerShape(999.dp))
                    .background(c.surface.copy(alpha = 0.92f))
                    .border(1.dp, c.border, RoundedCornerShape(999.dp))
                    .padding(horizontal = 10.dp, vertical = 5.dp)
            ) {
                Text(
                    text = if (measureMode) {
                        if (en) "Tap corners (${polygonPoints.size} pts)" else "नक्शे पर कोने टैप करें (${polygonPoints.size})"
                    } else {
                        "$locationName · z$zoom"
                    },
                    fontSize = 11.5.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = c.text
                )
            }

            // Zoom & GPS buttons right
            Column(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(10.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                SmallMapControl(Icons.Default.Add, "Zoom in") { if (zoom < 18) { zoom++; panOffset = Offset.Zero } }
                SmallMapControl(Icons.Default.Remove, "Zoom out") { if (zoom > 5) { zoom--; panOffset = Offset.Zero } }
                if (measureMode) {
                    SmallMapControl(Icons.Default.AddLocationAlt, "Add GPS corner") {
                        polygonPoints = polygonPoints + coords
                    }
                }
            }

            if (!isOnline) {
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .padding(10.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(c.warningBg)
                        .padding(horizontal = 10.dp, vertical = 5.dp)
                ) {
                    Text(
                        text = if (en) "Offline grid mode — GPS measurement works" else "ऑफ़लाइन ग्रिड मोड — GPS मापन काम करता है",
                        fontSize = 11.sp,
                        color = c.warning,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        // Bottom panel
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (measureMode) {
                RaCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = if (en) "Measured Area" else "मापा गया क्षेत्रफल",
                                fontSize = 11.5.sp,
                                color = c.text2
                            )
                            Text(
                                text = "${areaResult.bigha} ${if (en) "Bigha" else "बीघा"} · ${areaResult.acre} ${if (en) "Acre" else "एकड़"}",
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Bold,
                                color = c.primary
                            )
                            Text(
                                text = "${areaResult.hectare} ha · ${areaResult.sqm} m²",
                                fontSize = 11.5.sp,
                                color = c.textMuted
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            IconButton(
                                onClick = { if (polygonPoints.isNotEmpty()) polygonPoints = polygonPoints.dropLast(1) },
                                enabled = polygonPoints.isNotEmpty()
                            ) {
                                Icon(Icons.Default.Undo, contentDescription = "Undo", tint = c.text2)
                            }
                            IconButton(
                                onClick = { polygonPoints = emptyList() },
                                enabled = polygonPoints.isNotEmpty()
                            ) {
                                Icon(Icons.Default.Clear, contentDescription = "Clear", tint = c.error)
                            }
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AgriData.BIGHA_PRESETS.forEach { preset ->
                            FilterChipPill(
                                text = preset.label,
                                selected = bighaType == preset.id,
                                onClick = { bighaType = preset.id }
                            )
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        PrimaryButton(
                            text = if (en) "Save & Plot QR" else "सेव व Plot QR",
                            icon = Icons.Default.QrCode,
                            compact = true,
                            enabled = polygonPoints.size >= 3,
                            onClick = { showSaveDialog = true },
                            modifier = Modifier.weight(1f).testTag("save_plot_qr_button")
                        )
                        PrimaryButton(
                            text = if (en) "Use in NPK Calc" else "खाद गणना में भेजें",
                            icon = Icons.Default.Calculate,
                            variant = ButtonVariant.SOFT,
                            compact = true,
                            enabled = areaResult.bigha > 0,
                            onClick = { onUseAreaInCalc(areaResult.bigha) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            } else {
                // Legend + Quick Measure trigger
                RaCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            LegendDot(Color(0xFF00875A), if (en) "You" else "आप")
                            LegendDot(Color(0xFFDC2626), if (en) "Alerts (${AgriData.OUTBREAK_ALERTS.size})" else "चेतावनी")
                            LegendDot(Color(0xFF0369A1), if (en) "Dealers" else "केंद्र")
                        }
                        PrimaryButton(
                            text = if (en) "Measure" else "नापें",
                            icon = Icons.Default.Straighten,
                            compact = true,
                            onClick = {
                                measureMode = true
                                zoom = max(zoom, 16)
                            },
                            modifier = Modifier.width(120.dp)
                        )
                    }
                }
            }
        }
    }

    if (showSaveDialog) {
        AlertDialog(
            onDismissRequest = { showSaveDialog = false },
            containerColor = c.surface,
            title = { Text(if (en) "Save Farm Plot" else "खेत का नाम व फ़सल") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = savePlotName,
                        onValueChange = { savePlotName = it },
                        label = { Text(if (en) "Plot Name" else "खेत का नाम") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = savePlotCrop,
                        onValueChange = { savePlotCrop = it },
                        label = { Text(if (en) "Crop" else "फ़सल") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text(
                        text = "${areaResult.bigha} बीघा · ${areaResult.acre} एकड़ · ${areaResult.sqm} m²",
                        fontSize = 12.5.sp,
                        color = c.primary,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val code = vm.savePlotAndFarm(savePlotName.trim(), savePlotCrop.trim().ifBlank { "गेहूँ" }, areaResult)
                        qrPlotCode = code
                        qrAreaSnapshot = areaResult
                        showSaveDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = c.primary)
                ) {
                    Text(if (en) "Save & Show QR" else "सेव करें")
                }
            },
            dismissButton = {
                TextButton(onClick = { showSaveDialog = false }) {
                    Text(if (en) "Cancel" else "रद्द करें")
                }
            }
        )
    }

    qrPlotCode?.let { code ->
        val snap = qrAreaSnapshot ?: areaResult
        val qrBitmap = remember(code) {
            QrCodeUtil.generateQrBitmap("RAMAGRO|$code|$savePlotCrop|${snap.bigha}bigha|${snap.acre}acre", 420)
        }
        AlertDialog(
            onDismissRequest = { qrPlotCode = null },
            containerColor = c.surface,
            title = { Text(if (en) "Plot QR Saved" else "Plot QR तैयार है") },
            text = {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (qrBitmap != null) {
                        Image(
                            bitmap = qrBitmap.asImageBitmap(),
                            contentDescription = "Plot QR Code",
                            modifier = Modifier.size(180.dp).clip(RoundedCornerShape(10.dp))
                        )
                    }
                    Text(code, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = c.primary)
                    Text("${snap.bigha} बीघा · ${snap.acre} एकड़ · ${snap.sqm} m²", fontSize = 12.5.sp, color = c.text2)
                }
            },
            confirmButton = {
                Button(onClick = { qrPlotCode = null }) { Text(if (en) "Done" else "ठीक है") }
            }
        )
    }
}

@Composable
private fun SmallMapControl(icon: androidx.compose.ui.graphics.vector.ImageVector, desc: String, onClick: () -> Unit) {
    val c = AgroTheme.colors
    Surface(
        onClick = onClick,
        shape = CircleShape,
        color = c.surface.copy(alpha = 0.94f),
        shadowElevation = 2.dp,
        modifier = Modifier.size(48.dp)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(icon, contentDescription = desc, tint = c.text, modifier = Modifier.size(20.dp))
        }
    }
}

@Composable
private fun LegendDot(color: Color, label: String) {
    val c = AgroTheme.colors
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Box(modifier = Modifier.size(9.dp).clip(CircleShape).background(color))
        Text(label, fontSize = 11.5.sp, color = c.text2, fontWeight = FontWeight.Medium)
    }
}
