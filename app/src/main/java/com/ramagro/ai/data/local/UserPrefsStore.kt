package com.ramagro.ai.data.local

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ramagro.ai.data.model.ThemeMode
import com.ramagro.ai.data.model.UserPrefs
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "ram_agro_prefs")

class UserPrefsStore(private val context: Context) {
    private object Keys {
        val ONBOARDED = booleanPreferencesKey("onboarded")
        val LANG = stringPreferencesKey("lang")
        val FARMER_NAME = stringPreferencesKey("farmer_name")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val WEATHER_ALERT = booleanPreferencesKey("weather_alert")
        val FAVORITES = stringSetPreferencesKey("favorites")
        val SAVED_SCHEMES = stringSetPreferencesKey("saved_schemes")
        val POST_LIKES = stringSetPreferencesKey("post_likes")
        val BACKEND_URL = stringPreferencesKey("backend_url")
        val NIM_API_KEY = stringPreferencesKey("nim_api_key")
        val NIM_MODEL = stringPreferencesKey("nim_model")
    }

    val prefsFlow: Flow<UserPrefs> = context.dataStore.data.map { p ->
        val themeStr = p[Keys.THEME_MODE] ?: ThemeMode.LIGHT.name
        val theme = runCatching { ThemeMode.valueOf(themeStr) }.getOrDefault(ThemeMode.LIGHT)
        UserPrefs(
            onboarded = p[Keys.ONBOARDED] ?: false,
            lang = p[Keys.LANG] ?: "hi",
            farmerName = p[Keys.FARMER_NAME] ?: "",
            themeMode = theme,
            weatherAlert = p[Keys.WEATHER_ALERT] ?: false,
            favorites = p[Keys.FAVORITES] ?: emptySet(),
            savedSchemes = p[Keys.SAVED_SCHEMES] ?: emptySet(),
            postLikes = p[Keys.POST_LIKES] ?: emptySet(),
            backendUrl = p[Keys.BACKEND_URL] ?: "",
            nimApiKey = p[Keys.NIM_API_KEY] ?: "",
            nimModel = p[Keys.NIM_MODEL] ?: "nvidia/nemotron-nano-12b-v2-vl"
        )
    }

    suspend fun setOnboarded(value: Boolean) {
        context.dataStore.edit { it[Keys.ONBOARDED] = value }
    }

    suspend fun setLang(value: String) {
        context.dataStore.edit { it[Keys.LANG] = value }
    }

    suspend fun setFarmerName(value: String) {
        context.dataStore.edit { it[Keys.FARMER_NAME] = value }
    }

    suspend fun setThemeMode(mode: ThemeMode) {
        context.dataStore.edit { it[Keys.THEME_MODE] = mode.name }
    }

    suspend fun setWeatherAlert(enabled: Boolean) {
        context.dataStore.edit { it[Keys.WEATHER_ALERT] = enabled }
    }

    suspend fun toggleFavorite(key: String) {
        context.dataStore.edit { p ->
            val current = (p[Keys.FAVORITES] ?: emptySet()).toMutableSet()
            if (!current.add(key)) current.remove(key)
            p[Keys.FAVORITES] = current
        }
    }

    suspend fun toggleSavedScheme(id: String): Boolean {
        var added = false
        context.dataStore.edit { p ->
            val current = (p[Keys.SAVED_SCHEMES] ?: emptySet()).toMutableSet()
            if (current.contains(id)) {
                current.remove(id)
                added = false
            } else {
                current.add(id)
                added = true
            }
            p[Keys.SAVED_SCHEMES] = current
        }
        return added
    }

    suspend fun togglePostLike(id: String) {
        context.dataStore.edit { p ->
            val current = (p[Keys.POST_LIKES] ?: emptySet()).toMutableSet()
            if (!current.add(id)) current.remove(id)
            p[Keys.POST_LIKES] = current
        }
    }

    suspend fun saveAdminConfig(backendUrl: String, nimApiKey: String, nimModel: String) {
        context.dataStore.edit { p ->
            p[Keys.BACKEND_URL] = backendUrl.trim().trimEnd('/')
            p[Keys.NIM_API_KEY] = nimApiKey.trim()
            p[Keys.NIM_MODEL] = nimModel.trim().ifBlank { "nvidia/nemotron-nano-12b-v2-vl" }
        }
    }

    suspend fun clearNimKey() {
        context.dataStore.edit { p -> p[Keys.NIM_API_KEY] = "" }
    }
}
