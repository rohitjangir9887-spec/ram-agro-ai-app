package com.ramagro.ai.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ramagro.ai.R
import com.ramagro.ai.data.model.ThemeMode

@Immutable
data class AgroExtendedColors(
    val bg: Color,
    val surface: Color,
    val surface2: Color,
    val text: Color,
    val text2: Color,
    val textMuted: Color,
    val primary: Color,
    val primaryDark: Color,
    val greenTint: Color,
    val sageCard: Color,
    val mintCard: Color,
    val pistachioCard: Color,
    val yellowCard: Color,
    val yellowPale: Color,
    val sand: Color,
    val skyCard: Color,
    val info: Color,
    val peach: Color,
    val btnDark: Color,
    val btnDarkFg: Color,
    val border: Color,
    val divider: Color,
    val success: Color,
    val successBg: Color,
    val warning: Color,
    val warningBg: Color,
    val error: Color,
    val errorBg: Color,
    val priceUp: Color,
    val priceDown: Color,
    val priceFlat: Color,
    val wxClearBg: Color,
    val wxSunnyBg: Color,
    val wxCloudyBg: Color,
    val wxRainBg: Color,
    val wxNightBg: Color,
    val wxNightFg: Color,
    val isDark: Boolean
)

val LightAgroColors = AgroExtendedColors(
    bg = Color(0xFFFFFFFF),
    surface = Color(0xFFFFFFFF),
    surface2 = Color(0xFFF6F8F7),
    text = Color(0xFF171717),
    text2 = Color(0xFF4B5563),
    textMuted = Color(0xFF6B7280),
    primary = Color(0xFF00875A),
    primaryDark = Color(0xFF064E3B),
    greenTint = Color(0xFFE9F8F0),
    sageCard = Color(0xFFE9F8F0),
    mintCard = Color(0xFFE9F8F0),
    pistachioCard = Color(0xFFECFDF5),
    yellowCard = Color(0xFFFEF9E7),
    yellowPale = Color(0xFFFFFBEB),
    sand = Color(0xFFF4F6F8),
    skyCard = Color(0xFFEAF4FF),
    info = Color(0xFF0369A1),
    peach = Color(0xFFFFF1E6),
    btnDark = Color(0xFF064E3B),
    btnDarkFg = Color(0xFFFFFFFF),
    border = Color(0xFFE5E7EB),
    divider = Color(0xFFF1F5F9),
    success = Color(0xFF00875A),
    successBg = Color(0xFFE9F8F0),
    warning = Color(0xFFB45309),
    warningBg = Color(0xFFFEF3C7),
    error = Color(0xFFDC2626),
    errorBg = Color(0xFFFEE2E2),
    priceUp = Color(0xFF00875A),
    priceDown = Color(0xFFDC2626),
    priceFlat = Color(0xFF6B7280),
    wxClearBg = Color(0xFFEAF4FF),
    wxSunnyBg = Color(0xFFFFFBEB),
    wxCloudyBg = Color(0xFFF1F5F9),
    wxRainBg = Color(0xFFE0F2FE),
    wxNightBg = Color(0xFF0F2922),
    wxNightFg = Color(0xFFF8FAFC),
    isDark = false
)

val DarkAgroColors = AgroExtendedColors(
    bg = Color(0xFF0D1411),
    surface = Color(0xFF141E19),
    surface2 = Color(0xFF1B2721),
    text = Color(0xFFF1F5F9),
    text2 = Color(0xFFCBD5E1),
    textMuted = Color(0xFF94A3B8),
    primary = Color(0xFF34D399),
    primaryDark = Color(0xFF10B981),
    greenTint = Color(0xFF132D23),
    sageCard = Color(0xFF132D23),
    mintCard = Color(0xFF132D23),
    pistachioCard = Color(0xFF153126),
    yellowCard = Color(0xFF2A2412),
    yellowPale = Color(0xFF241F10),
    sand = Color(0xFF1B2420),
    skyCard = Color(0xFF15283B),
    info = Color(0xFF7DD3FC),
    peach = Color(0xFF2E2118),
    btnDark = Color(0xFF34D399),
    btnDarkFg = Color(0xFF06281E),
    border = Color(0xFF24332C),
    divider = Color(0xFF1D2A24),
    success = Color(0xFF34D399),
    successBg = Color(0xFF123125),
    warning = Color(0xFFFBBF24),
    warningBg = Color(0xFF362910),
    error = Color(0xFFF87171),
    errorBg = Color(0xFF3B1A1A),
    priceUp = Color(0xFF34D399),
    priceDown = Color(0xFFF87171),
    priceFlat = Color(0xFF94A3B8),
    wxClearBg = Color(0xFF15283B),
    wxSunnyBg = Color(0xFF2B2512),
    wxCloudyBg = Color(0xFF1B242A),
    wxRainBg = Color(0xFF132536),
    wxNightBg = Color(0xFF091310),
    wxNightFg = Color(0xFFF1F5F9),
    isDark = true
)

val LocalAgroColors = staticCompositionLocalOf { LightAgroColors }

val AppFontFamily = FontFamily(
    Font(R.font.inter, FontWeight.Normal),
    Font(R.font.inter, FontWeight.Medium),
    Font(R.font.inter, FontWeight.SemiBold),
    Font(R.font.inter, FontWeight.Bold)
)

val DevanagariFontFamily = FontFamily(
    Font(R.font.noto_sans_devanagari, FontWeight.Normal),
    Font(R.font.noto_sans_devanagari, FontWeight.Medium),
    Font(R.font.noto_sans_devanagari, FontWeight.SemiBold),
    Font(R.font.noto_sans_devanagari, FontWeight.Bold)
)

private val RamAgroTypography = Typography(
    headlineMedium = TextStyle(
        fontFamily = DevanagariFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 22.sp,
        lineHeight = 30.sp
    ),
    titleLarge = TextStyle(
        fontFamily = DevanagariFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
        lineHeight = 26.sp
    ),
    titleMedium = TextStyle(
        fontFamily = DevanagariFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 22.sp
    ),
    bodyLarge = TextStyle(
        fontFamily = DevanagariFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 23.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = DevanagariFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 13.5.sp,
        lineHeight = 20.sp
    ),
    labelLarge = TextStyle(
        fontFamily = DevanagariFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelMedium = TextStyle(
        fontFamily = DevanagariFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelSmall = TextStyle(
        fontFamily = AppFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp
    )
)

private val RamAgroShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(22.dp)
)

@Composable
fun RamAgroTheme(
    themeMode: ThemeMode = ThemeMode.LIGHT,
    content: @Composable () -> Unit
) {
    val useDark = when (themeMode) {
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
    }
    val agro = if (useDark) DarkAgroColors else LightAgroColors
    val m3Scheme = if (useDark) {
        darkColorScheme(
            primary = agro.primary,
            onPrimary = Color(0xFF06281E),
            secondary = agro.info,
            background = agro.bg,
            onBackground = agro.text,
            surface = agro.surface,
            onSurface = agro.text,
            surfaceVariant = agro.surface2,
            onSurfaceVariant = agro.text2,
            outline = agro.border,
            error = agro.error
        )
    } else {
        lightColorScheme(
            primary = agro.primary,
            onPrimary = Color.White,
            secondary = agro.info,
            background = agro.bg,
            onBackground = agro.text,
            surface = agro.surface,
            onSurface = agro.text,
            surfaceVariant = agro.surface2,
            onSurfaceVariant = agro.text2,
            outline = agro.border,
            error = agro.error
        )
    }
    CompositionLocalProvider(LocalAgroColors provides agro) {
        MaterialTheme(
            colorScheme = m3Scheme,
            typography = RamAgroTypography,
            shapes = RamAgroShapes,
            content = content
        )
    }
}

object AgroTheme {
    val colors: AgroExtendedColors
        @Composable get() = LocalAgroColors.current
}
