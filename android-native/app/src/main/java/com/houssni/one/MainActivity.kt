
package com.houssni.one

import android.content.Context
import android.media.AudioManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.common.PlaybackException
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

private val Black = Color(0xFF08090E)
private val Gold = Color(0xFFFFC857)
private val DarkCard = Color(0xFF171C29)
private val Muted = Color(0xFF9CA3AF)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    background = Black,
                    surface = DarkCard,
                    primary = Gold,
                    onPrimary = Black
                )
            ) {
                HoussniOneApp()
            }
        }
    }
}

@Composable
fun HoussniOneApp() {
    var selected by remember { mutableStateOf("Home") }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = Black
    ) {
        if (selected == "Player") {
            MediaPlayerScreen(
                onBack = { selected = "Home" }
            )
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(
                    start = 20.dp,
                    end = 20.dp,
                    top = 24.dp,
                    bottom = 30.dp
                ),
                verticalArrangement = Arrangement.spacedBy(22.dp)
            ) {
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                "HOUSSNI ONE",
                                color = Gold,
                                fontSize = 27.sp,
                                fontWeight = FontWeight.ExtraBold
                            )
                            Text(
                                "YOUR ENTERTAINMENT WORLD",
                                color = Muted,
                                fontSize = 10.sp,
                                letterSpacing = 2.sp
                            )
                        }

                        Text(
                            "PREMIUM",
                            color = Gold,
                            modifier = Modifier
                                .background(DarkCard, RoundedCornerShape(20.dp))
                                .padding(13.dp),
                            fontWeight = FontWeight.Bold
                        )
                    }
                }

                item {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                Brush.linearGradient(
                                    listOf(
                                        Color(0xFF343044),
                                        Color(0xFF171C29),
                                        Color(0xFF392B16)
                                    )
                                ),
                                RoundedCornerShape(24.dp)
                            )
                            .padding(22.dp)
                    ) {
                        Text("WELCOME TO", color = Gold, fontSize = 12.sp)
                        Text(
                            "YOUR CINEMA",
                            color = Color.White,
                            fontSize = 27.sp,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            "Movies • Series • Live Sports",
                            color = Muted,
                            fontSize = 12.sp
                        )

                        Spacer(Modifier.height(18.dp))

                        Button(
                            onClick = { selected = "Player" },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Gold,
                                contentColor = Black
                            )
                        ) {
                            Text("OPEN MEDIA PLAYER")
                        }
                    }
                }

                item {
                    Column {
                        Text(
                            "EXPLORE",
                            color = Gold,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 2.sp
                        )

                        Spacer(Modifier.height(12.dp))

                        listOf("Live TV", "Movies", "Series", "Sports")
                            .chunked(2).forEach { group ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                                ) {
                                    group.forEach { category ->
                                        CategoryCard(
                                            title = category,
                                            selected = false,
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            selected = "Player"
                                        }
                                    }
                                }
                                Spacer(Modifier.height(12.dp))
                            }
                    }
                }

                item {
                    Column {
                        Text(
                            "CONTINUE WATCHING",
                            color = Color.White,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold
                        )

                        Spacer(Modifier.height(12.dp))

                        LazyRow(
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            items(listOf("Featured", "Popular", "Discover")) { title ->
                                Box(
                                    modifier = Modifier
                                        .width(155.dp)
                                        .height(105.dp)
                                        .background(
                                            Brush.linearGradient(
                                                listOf(
                                                    Color(0xFF252D40),
                                                    Color(0xFF3A2C19)
                                                )
                                            ),
                                            RoundedCornerShape(16.dp)
                                        )
                                        .clickable { selected = "Player" }
                                        .focusable()
                                        .padding(13.dp),
                                    contentAlignment = Alignment.BottomStart
                                ) {
                                    Text(
                                        title,
                                        color = Gold,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }

                item {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(DarkCard, RoundedCornerShape(18.dp))
                            .padding(15.dp),
                        horizontalArrangement = Arrangement.SpaceAround
                    ) {
                        listOf("Home", "Live TV", "Movies", "Player").forEach { item ->
                            Text(
                                item,
                                color = if (selected == item) Gold else Muted,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier
                                    .clickable {
                                        selected = if (item == "Home") "Home" else "Player"
                                    }
                                    .focusable()
                                    .padding(5.dp)
                            )
                        }
                    }
                }

                item {
                    Text(
                        "HOUSSNI ONE • PREMIUM EXPERIENCE",
                        color = Muted,
                        fontSize = 10.sp,
                        modifier = Modifier.fillMaxWidth(),
                        textAlign = TextAlign.Center
                    )
                }
            }
        }
    }
}

@Composable
fun MediaPlayerScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    val audioManager = remember {
        context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    }

    var videoUrl by remember { mutableStateOf("") }
    var fullScreen by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("Enter a video URL to start") }
    var isPlaying by remember { mutableStateOf(false) }
    var currentPosition by remember { mutableLongStateOf(0L) }
    var duration by remember { mutableLongStateOf(0L) }

    val focusRequester = remember { FocusRequester() }

    val player = remember {
        ExoPlayer.Builder(context).build().apply {
            setSeekBackIncrementMs(10000)
            setSeekForwardIncrementMs(10000)
        }
    }

    BackHandler(enabled = fullScreen) {
        fullScreen = false
    }

    DisposableEffect(player) {
        val listener = object : Player.Listener {
            override fun onPlayerError(error: PlaybackException) {
                message = "Playback error: ${error.errorCodeName}"
            }

            override fun onPlaybackStateChanged(playbackState: Int) {
                when (playbackState) {
                    Player.STATE_BUFFERING -> message = "Loading video..."
                    Player.STATE_READY -> message = "Video ready"
                    Player.STATE_ENDED -> message = "Video finished"
                    Player.STATE_IDLE -> message = "Player ready"
                }
                duration = player.duration.coerceAtLeast(0L)
            }

            override fun onIsPlayingChanged(playing: Boolean) {
                isPlaying = playing
            }
        }

        player.addListener(listener)

        onDispose {
            player.removeListener(listener)
            player.release()
        }
    }

    LaunchedEffect(player) {
        while (true) {
            currentPosition = player.currentPosition.coerceAtLeast(0L)
            duration = player.duration.coerceAtLeast(0L)
            isPlaying = player.isPlaying
            kotlinx.coroutines.delay(500)
        }
    }

    LaunchedEffect(fullScreen) {
        focusRequester.requestFocus()
    }

    val keyHandler: (KeyEvent) -> Boolean = { event ->
        if (event.type == KeyEventType.KeyDown) {
            when (event.key) {
                Key.DirectionLeft -> {
                    player.seekBack()
                    true
                }
                Key.DirectionRight -> {
                    player.seekForward()
                    true
                }
                Key.Enter, Key.DirectionCenter -> {
                    if (player.isPlaying) player.pause() else player.play()
                    true
                }
                Key.Back, Key.Escape -> {
                    if (fullScreen) {
                        fullScreen = false
                        true
                    } else {
                        false
                    }
                }
                else -> false
            }
        } else {
            false
        }
    }

    if (fullScreen) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black)
                .onPreviewKeyEvent(keyHandler)
                .focusRequester(focusRequester)
                .focusable()
        ) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    PlayerView(ctx).apply {
                        this.player = player
                        useController = false
                        setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING)
                        isFocusable = false
                        isFocusableInTouchMode = false
                    }
                },
                update = { it.player = player }
            )

            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .background(Color(0xCC08090E))
                    .padding(16.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                PlayerProgress(
                    position = currentPosition,
                    duration = duration,
                    onSeek = { player.seekTo(it) }
                )

                PlayerButtons(
                    isPlaying = isPlaying,
                    onPlayPause = {
                        if (player.isPlaying) player.pause() else player.play()
                    },
                    onBack10 = { player.seekBack() },
                    onForward10 = { player.seekForward() },
                    onVolumeDown = {
                        audioManager.adjustStreamVolume(
                            AudioManager.STREAM_MUSIC,
                            AudioManager.ADJUST_LOWER,
                            0
                        )
                    },
                    onVolumeUp = {
                        audioManager.adjustStreamVolume(
                            AudioManager.STREAM_MUSIC,
                            AudioManager.ADJUST_RAISE,
                            0
                        )
                    }
                )

                Button(
                    onClick = { fullScreen = false },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Gold,
                        contentColor = Black
                    )
                ) {
                    Text("EXIT FULL SCREEN")
                }
            }
        }
    } else {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Black)
                .verticalScroll(rememberScrollState())
                .padding(18.dp)
        ) {
            Text(
                "HOUSSNI ONE",
                color = Gold,
                fontSize = 25.sp,
                fontWeight = FontWeight.ExtraBold
            )

            Text(
                "MEDIA PLAYER",
                color = Muted,
                fontSize = 12.sp,
                letterSpacing = 2.sp
            )

            Spacer(Modifier.height(18.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(230.dp)
                    .background(Color.Black, RoundedCornerShape(16.dp))
                    .onPreviewKeyEvent(keyHandler)
                    .focusRequester(focusRequester)
                    .focusable()
            ) {
                AndroidView(
                    modifier = Modifier.fillMaxSize(),
                    factory = { ctx ->
                        PlayerView(ctx).apply {
                            this.player = player
                            useController = false
                            setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING)
                            isFocusable = false
                            isFocusableInTouchMode = false
                        }
                    },
                    update = { it.player = player }
                )
            }

            Spacer(Modifier.height(12.dp))

            PlayerProgress(
                position = currentPosition,
                duration = duration,
                onSeek = { player.seekTo(it) }
            )

            PlayerButtons(
                isPlaying = isPlaying,
                onPlayPause = {
                    if (player.isPlaying) player.pause() else player.play()
                },
                onBack10 = { player.seekBack() },
                onForward10 = { player.seekForward() },
                onVolumeDown = {
                    audioManager.adjustStreamVolume(
                        AudioManager.STREAM_MUSIC,
                        AudioManager.ADJUST_LOWER,
                        0
                    )
                },
                onVolumeUp = {
                    audioManager.adjustStreamVolume(
                        AudioManager.STREAM_MUSIC,
                        AudioManager.ADJUST_RAISE,
                        0
                    )
                }
            )

            Spacer(Modifier.height(12.dp))

            OutlinedTextField(
                value = videoUrl,
                onValueChange = { videoUrl = it },
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Video URL") },
                placeholder = { Text("https://example.com/video.mp4") },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Gold,
                    focusedLabelColor = Gold,
                    cursorColor = Gold,
                    unfocusedBorderColor = Muted
                )
            )

            Spacer(Modifier.height(12.dp))

            Button(
                onClick = {
                    val url = videoUrl.trim()
                    if (url.startsWith("https://") || url.startsWith("http://")) {
                        player.setMediaItem(MediaItem.fromUri(url))
                        player.prepare()
                        player.play()
                        message = "Loading video..."
                    } else {
                        message = "Please enter a valid video URL"
                    }
                },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Gold,
                    contentColor = Black
                )
            ) {
                Text("PLAY VIDEO", fontWeight = FontWeight.Bold)
            }

            Spacer(Modifier.height(8.dp))

            Button(
                onClick = { fullScreen = true },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(
                    containerColor = DarkCard,
                    contentColor = Gold
                )
            ) {
                Text("FULL SCREEN")
            }

            Text(
                message,
                color = Muted,
                fontSize = 12.sp,
                modifier = Modifier.padding(vertical = 12.dp)
            )

            TextButton(onClick = onBack) {
                Text("← BACK TO HOME", color = Gold)
            }
        }
    }
}

@Composable
fun PlayerProgress(
    position: Long,
    duration: Long,
    onSeek: (Long) -> Unit
) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Slider(
            value = if (duration > 0) {
                position.coerceIn(0L, duration).toFloat()
            } else 0f,
            onValueChange = { onSeek(it.toLong()) },
            valueRange = 0f..(duration.coerceAtLeast(1L).toFloat()),
            enabled = duration > 0,
            colors = SliderDefaults.colors(
                thumbColor = Gold,
                activeTrackColor = Gold,
                inactiveTrackColor = DarkCard
            )
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(formatTime(position), color = Muted, fontSize = 11.sp)
            Text(formatTime(duration), color = Muted, fontSize = 11.sp)
        }
    }
}

@Composable
fun PlayerButtons(
    isPlaying: Boolean,
    onPlayPause: () -> Unit,
    onBack10: () -> Unit,
    onForward10: () -> Unit,
    onVolumeDown: () -> Unit,
    onVolumeUp: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
        verticalAlignment = Alignment.CenterVertically
    ) {
        PlayerControlButton("− VOL", onVolumeDown)
        PlayerControlButton("⏪ 10", onBack10)

        Button(
            onClick = onPlayPause,
            colors = ButtonDefaults.buttonColors(
                containerColor = Gold,
                contentColor = Black
            )
        ) {
            Text(if (isPlaying) "Ⅱ PAUSE" else "▶ PLAY")
        }

        PlayerControlButton("10 ⏩", onForward10)
        PlayerControlButton("+ VOL", onVolumeUp)
    }
}

@Composable
fun PlayerControlButton(
    label: String,
    onClick: () -> Unit
) {
    TextButton(onClick = onClick) {
        Text(
            label,
            color = Gold,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
        )
    }
}

fun formatTime(milliseconds: Long): String {
    val totalSeconds = (milliseconds / 1000).coerceAtLeast(0)
    val hours = totalSeconds / 3600
    val minutes = (totalSeconds % 3600) / 60
    val seconds = totalSeconds % 60

    return if (hours > 0) {
        String.format("%d:%02d:%02d", hours, minutes, seconds)
    } else {
        String.format("%02d:%02d", minutes, seconds)
    }
}

@Composable
fun CategoryCard(
    title: String,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Box(
        modifier = modifier
            .height(105.dp)
            .background(
                if (selected) Color(0xFF3A2D19) else DarkCard,
                RoundedCornerShape(18.dp)
            )
            .clickable { onClick() }
            .focusable()
            .padding(14.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                when (title) {
                    "Live TV" -> "▶"
                    "Movies" -> "▣"
                    "Series" -> "▤"
                    else -> "⚽"
                },
                color = Gold,
                fontSize = 23.sp
            )

            Spacer(Modifier.height(7.dp))

            Text(
                title,
                color = if (selected) Gold else Color.White,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold
            )
        }
    }
}
