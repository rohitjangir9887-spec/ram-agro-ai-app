package com.ramagro.ai.ui.screens

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.ramagro.ai.ui.MainViewModel
import com.ramagro.ai.ui.components.*
import com.ramagro.ai.ui.theme.AgroTheme
import com.ramagro.ai.util.IntentHelper

@Composable
fun AgriGptScreen(
    vm: MainViewModel,
    lang: String,
    initialQuestion: String,
    onBack: () -> Unit
) {
    val c = AgroTheme.colors
    val en = lang == "en"
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val chats by vm.chats.collectAsState()
    val speakingId by vm.speakingId.collectAsState()

    var input by remember { mutableStateOf("") }
    val listState = rememberLazyListState()

    val speechLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
        if (res.resultCode == Activity.RESULT_OK) {
            val spoken = res.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
            if (!spoken.isNullOrBlank()) {
                input = spoken
                vm.askAgriFaq(spoken)
                input = ""
            }
        }
    }

    fun launchSpeech() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, if (en) "en-IN" else "hi-IN")
            putExtra(RecognizerIntent.EXTRA_PROMPT, if (en) "Speak your farming question..." else "अपना कृषि प्रश्न बोलें...")
        }
        runCatching { speechLauncher.launch(intent) }
            .onFailure { vm.showToast(if (en) "Voice input not available" else "आवाज़ इनपुट उपलब्ध नहीं है") }
    }

    val micPermLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) launchSpeech()
        else vm.showToast(if (en) "Microphone permission denied" else "माइक्रोफ़ोन अनुमति नहीं मिली")
    }

    LaunchedEffect(initialQuestion) {
        if (initialQuestion.isNotBlank()) {
            vm.askAgriFaq(initialQuestion)
            vm.initialGptQuestion = ""
        }
    }

    LaunchedEffect(chats.size) {
        if (chats.isNotEmpty()) {
            listState.animateScrollToItem(chats.size - 1)
        }
    }

    val quickChips = if (en) {
        listOf("Yellow rust in wheat", "Aphids in mustard", "Early blight tomato", "When to spray", "Soil Health Card")
    } else {
        listOf("गेहूँ में पीला रतुआ", "सरसों में माहू कीट", "टमाटर में झुलसा", "स्प्रे कब करें", "मुफ़्त मिट्टी जाँच")
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(c.bg)
    ) {
        Box(modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)) {
            AppHeader(
                title = if (en) "AgriGPT Offline Guide" else "AgriGPT कृषि सलाह",
                onBack = onBack,
                right = {
                    IconButton(onClick = { vm.clearChats() }) {
                        Icon(Icons.Default.DeleteSweep, contentDescription = "New chat", tint = c.text2)
                    }
                }
            )
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(c.greenTint)
                .padding(horizontal = 10.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Icon(Icons.Default.Verified, contentDescription = null, tint = c.primary, modifier = Modifier.size(16.dp))
            Text(
                text = if (en) "Answers from offline certified ICAR / KCC FAQ (1800-180-1551)" else "प्रमाणित ICAR / KCC ऑफ़लाइन ज्ञानकोश पर आधारित (1800-180-1551)",
                fontSize = 11.sp,
                color = c.primary,
                fontWeight = FontWeight.Medium
            )
        }

        Spacer(Modifier.height(8.dp))

        LazyColumn(
            state = listState,
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (chats.isEmpty()) {
                item {
                    EmptyState(
                        title = if (en) "Ask any farming question" else "खेती से जुड़ा प्रश्न पूछें",
                        desc = if (en) "Tap a topic below or type/speak your question. Works offline." else "नीचे विषय चुनें या बोलकर/लिखकर पूछें। ऑफ़लाइन काम करता है।",
                        icon = Icons.Default.SupportAgent
                    )
                }
            }
            items(chats, key = { it.id }) { msg ->
                val isUser = msg.role == "user"
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
                ) {
                    Column(
                        modifier = Modifier
                            .widthIn(max = 300.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(if (isUser) c.primary else c.surface)
                            .border(
                                width = if (isUser) 0.dp else 1.dp,
                                color = if (isUser) Color.Transparent else c.border,
                                shape = RoundedCornerShape(14.dp)
                            )
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            text = msg.text,
                            fontSize = 13.5.sp,
                            lineHeight = 20.sp,
                            color = if (isUser) (if (c.isDark) Color(0xFF06281E) else Color.White) else c.text
                        )
                        if (!isUser) {
                            if (msg.source.isNotBlank()) {
                                StatusBadge(msg.source, BadgeTone.INFO)
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                val idKey = "chat_${msg.id}"
                                AudioControls(
                                    speaking = speakingId == idKey,
                                    onToggle = { vm.toggleSpeak(idKey, msg.text) },
                                    labelListen = if (en) "Listen" else "सुनें",
                                    labelStop = if (en) "Stop" else "रोकें"
                                )
                                IconButton(onClick = {
                                    clipboard.setText(AnnotatedString(msg.text))
                                    vm.showToast(if (en) "Copied" else "कॉपी हुआ")
                                }) {
                                    Icon(Icons.Default.ContentCopy, contentDescription = "Copy", tint = c.textMuted, modifier = Modifier.size(16.dp))
                                }
                                IconButton(onClick = { IntentHelper.shareWhatsApp(context, msg.text) }) {
                                    Icon(Icons.Default.Share, contentDescription = "Share", tint = c.textMuted, modifier = Modifier.size(16.dp))
                                }
                            }
                        }
                    }
                }
            }
        }

        // Quick chips
        LazyRow(
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            items(quickChips) { q ->
                FilterChipPill(text = q, selected = false, onClick = { vm.askAgriFaq(q) })
            }
        }

        // Composer
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(c.surface)
                .border(1.dp, c.divider)
                .padding(horizontal = 10.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            IconButton(
                onClick = {
                    val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                    if (granted) launchSpeech() else micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
                },
                modifier = Modifier.testTag("gpt_mic_button")
            ) {
                Icon(Icons.Default.Mic, contentDescription = "Voice input", tint = c.primary)
            }
            OutlinedTextField(
                value = input,
                onValueChange = { input = it },
                placeholder = { Text(if (en) "Ask about crop, pest, spray..." else "फ़सल, रोग या स्प्रे पूछें...") },
                singleLine = true,
                modifier = Modifier.weight(1f).testTag("gpt_input_field")
            )
            IconButton(
                onClick = {
                    if (input.isNotBlank()) {
                        vm.askAgriFaq(input)
                        input = ""
                    }
                },
                modifier = Modifier.testTag("gpt_send_button")
            ) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = c.primary)
            }
        }
    }
}
