package com.ramagro.ai.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        FarmEntity::class,
        DiaryEntity::class,
        ReportEntity::class,
        PlotEntity::class,
        GrainLogEntity::class,
        TokenEntity::class,
        CalculationEntity::class,
        NotificationEntity::class,
        ChatEntity::class,
        FaqEntity::class,
        WeatherCacheEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class RamAgroDatabase : RoomDatabase() {
    abstract fun farmDao(): FarmDao
    abstract fun diaryDao(): DiaryDao
    abstract fun reportDao(): ReportDao
    abstract fun plotDao(): PlotDao
    abstract fun grainLogDao(): GrainLogDao
    abstract fun tokenDao(): TokenDao
    abstract fun calculationDao(): CalculationDao
    abstract fun notificationDao(): NotificationDao
    abstract fun chatDao(): ChatDao
    abstract fun faqDao(): FaqDao
    abstract fun weatherCacheDao(): WeatherCacheDao

    companion object {
        @Volatile
        private var INSTANCE: RamAgroDatabase? = null

        fun getInstance(context: Context): RamAgroDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    RamAgroDatabase::class.java,
                    "ram_agro_offline.db"
                ).fallbackToDestructiveMigration(dropAllTables = false).build().also {
                    INSTANCE = it
                }
            }
        }
    }
}
