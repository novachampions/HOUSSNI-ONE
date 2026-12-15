
package com.houssni.one

import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.URL

private val Black = Color(0xFF080808)
private val Gold = Color(0xFFD4AF37)
private val DarkCard = Color(0xFF191919)
private val Muted = Color(0xFFAAAAAA)
private val White = Color.White

private const val PLAYLIST_URL =
    "https://iptv-org.github.io/iptv/index.m3u"

data class TvChannel(
    val name: String,
    val url: String,
    val logo: String = "",
    val group: String = ""
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                HoussniOneApp()
            }
        }
    }
}

@Composable
fun HoussniOneApp() {
    var page by remember { mutableStateOf("Home") }
    var selectedChannel by remember { mutableStateOf<TvChannel?>(null) }

    when (page) {
        "Home" -> HomeScreen(
            onLive = { page = "Live TV" },
            onMovies = { page = "Movies" },
            onSeries = { page = "Series" },
            onSports = { page = "Sports" }
        )

        "Live TV" -> LiveTvScreen(
            onBack = { page = "Home" },
            onChannel = {
                selectedChannel = it
                page = "Player"
            }
        )

        "Player" -> PlayerScreen(
            channel = selectedChannel,
            onBack = { page = "Live TV" }
        )

        else -> PlaceholderScreen(
            title = page,
            onBack = { page = "Home" }
        )
    }
}

@Composable
fun HomeScreen(
    onLive: () -> Unit,
    onMovies: () -> Unit,
    onSeries: () -> Unit,
    onSports: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(22.dp)
    ) {
        Text(
            "HOUSSNI ONE",
            color = Gold,
            fontSize = 30.sp,
            fontWeight = FontWeight.Black
        )

        Text(
            "YOUR ENTERTAINMENT WORLD",
            color = Muted,
            fontSize = 12.sp
        )

        Spacer(Modifier.height(28.dp))

        Text(
            "Discover",
            color = White,
            fontSize = 23.sp,
            fontWeight = FontWeight.Bold
        )

        Spacer(Modifier.height(16.dp))

        HomeCategory("LIVE TV", "Watch television channels", onLive)
        HomeCategory("MOVIES", "Movies library", onMovies)
        HomeCategory("SERIES", "Your favorite series", onSeries)
        HomeCategory("SPORTS", "Sports entertainment", onSports)

        Spacer(Modifier.weight(1f))

        Text(
            "HOUSSNI ONE • PREMIUM EXPERIENCE",
            color = Gold,
            fontSize = 11.sp
        )
    }
}

@Composable
fun HomeCategory(
    title: String,
    subtitle: String,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp)
            .background(DarkCard, RoundedCornerShape(14.dp))
            .clickable { onClick() }
            .padding(18.dp)
    ) {
        Text(
            title,
            color = Gold,
            fontSize = 19.sp,
            fontWeight = FontWeight.Bold
        )
        Text(
            subtitle,
            color = Muted,
            fontSize = 13.sp
        )
    }
}

@Composable
fun LiveTvScreen(
    onBack: () -> Unit,
    onChannel: (TvChannel) -> Unit
) {
    var channels by remember { mutableStateOf<List<TvChannel>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf("") }
    var search by remember { mutableStateOf("") }

    LaunchedEffect(Unit) {
        loading = true
        error = ""

        try {
            channels = withContext(Dispatchers.IO) {
                val connection = URL(PLAYLIST_URL).openConnection()
                connection.connectTimeout = 20000
                connection.readTimeout = 30000
                connection.setRequestProperty(
                    "User-Agent",
                    "HOUSSNI-ONE/1.0"
                )

                connection.getInputStream().bufferedReader().use { reader ->
                    val result = mutableListOf<TvChannel>()
                    var pendingName = ""
                    var pendingLogo = ""
                    var pendingGroup = ""

                    reader.forEachLine { rawLine ->
                        val line = rawLine.trim()

                        if (line.startsWith("#EXTINF", true)) {
                            pendingName = line.substringAfterLast(",").trim()
                            pendingLogo = Regex("""tvg-logo="([^"]*)"""")
                                .find(line)?.groupValues?.get(1).orEmpty()
                            pendingGroup = Regex("""group-title="([^"]*)"""")
                                .find(line)?.groupValues?.get(1).orEmpty()
                        } else if (
                            line.isNotEmpty() &&
                            !line.startsWith("#") &&
                            pendingName.isNotEmpty()
                        ) {
                            result.add(
                                TvChannel(
                                    name = pendingName,
                                    url = line,
                                    logo = pendingLogo,
                                    group = pendingGroup
                                )
                            )
                            pendingName = ""
                            pendingLogo = ""
                            pendingGroup = ""
                        }
                    }

                    result.take(500)
                }
            }

            if (channels.isEmpty()) {
                error = "No channels found in playlist."
            }
        } catch (e: Exception) {
            error = "Could not load channels. Check your internet connection."
        }

        loading = false
    }

    val filtered = channels.filter {
        it.name.contains(search, ignoreCase = true) ||
            it.group.contains(search, ignoreCase = true)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(18.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                "‹",
                color = Gold,
                fontSize = 34.sp,
                modifier = Modifier.clickable { onBack() }
            )

            Spacer(Modifier.width(12.dp))

            Column {
                Text(
                    "LIVE TV",
                    color = Gold,
                    fontSize = 25.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    "${channels.size} channels loaded",
                    color = Muted,
                    fontSize = 12.sp
                )
            }
        }

        Spacer(Modifier.height(16.dp))

        BasicTextField(
            value = search,
            onValueChange = { search = it },
            singleLine = true,
            textStyle = TextStyle(color = White, fontSize = 16.sp),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            modifier = Modifier
                .fillMaxWidth()
                .background(DarkCard, RoundedCornerShape(12.dp))
                .padding(15.dp),
            decorationBox = { inner ->
                if (search.isEmpty()) {
                    Text("Search channels...", color = Muted)
                }
                inner()
            }
        )

        Spacer(Modifier.height(12.dp))

        when {
            loading -> {
                Box(
                    Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = Gold)
                        Spacer(Modifier.height(12.dp))
                        Text("Loading channels...", color = White)
                    }
                }
            }

            error.isNotEmpty() -> {
                Column {
                    Text(error, color = Color.Red)
                    Spacer(Modifier.height(12.dp))
                    Text(
                        "Please check your connection and try again.",
                        color = Muted
                    )
                }
            }

            else -> {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    items(filtered) { channel ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    DarkCard,
                                    RoundedCornerShape(12.dp)
                                )
                                .clickable { onChannel(channel) }
                                .padding(15.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("▶", color = Gold, fontSize = 20.sp)

                            Spacer(Modifier.width(14.dp))

                            Column(Modifier.weight(1f)) {
                                Text(
                                    channel.name,
                                    color = White,
                                    fontWeight = FontWeight.Bold
                                )
                                if (channel.group.isNotBlank()) {
                                    Text(
                                        channel.group,
                                        color = Muted,
                                        fontSize = 11.sp
                                    )
                                }
                            }

                            Text("WATCH", color = Gold, fontSize = 11.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun PlayerScreen(
    channel: TvChannel?,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var message by remember { mutableStateOf("Ready to play") }
    var playing by remember { mutableStateOf(false) }

    val player = remember {
        ExoPlayer.Builder(context).build()
    }

    DisposableEffect(player) {
        onDispose {
            player.release()
        }
    }

    LaunchedEffect(channel) {
        if (channel != null) {
            message = "Connecting..."
            try {
                player.setMediaItem(MediaItem.fromUri(channel.url))
                player.prepare()
                player.playWhenReady = true
                message = "Connecting to ${channel.name}"
            } catch (e: Exception) {
                message = "Unable to play this channel"
            }
        }
    }

    DisposableEffect(player) {
        val listener = object : Player.Listener {
            override fun onIsPlayingChanged(isPlaying: Boolean) {
                playing = isPlaying
            }

            override fun onPlayerError(error: androidx.media3.common.PlaybackException) {
                message = "Playback error. Try another channel."
            }
        }

        player.addListener(listener)

        onDispose {
            player.removeListener(listener)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                "‹",
                color = Gold,
                fontSize = 34.sp,
                modifier = Modifier.clickable { onBack() }
            )

            Spacer(Modifier.width(12.dp))

            Column {
                Text(
                    channel?.name ?: "HOUSSNI PLAYER",
                    color = Gold,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(message, color = Muted, fontSize = 12.sp)
            }
        }

        Spacer(Modifier.height(14.dp))

        AndroidView(
            factory = {
                PlayerView(it).apply {
                    this.player = player
                    useController = true
                }
            },
            update = {
                it.player = player
            },
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .background(Color.Black)
        )

        Spacer(Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Button(
                onClick = { player.seekBack() },
                colors = ButtonDefaults.buttonColors(
                    containerColor = DarkCard
                )
            ) {
                Text("−10s", color = Gold)
            }

            Button(
                onClick = {
                    if (player.isPlaying) {
                        player.pause()
                    } else {
                        player.play()
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = Gold
                )
            ) {
                Text(
                    if (playing) "PAUSE" else "PLAY",
                    color = Black
                )
            }

            Button(
                onClick = { player.seekForward() },
                colors = ButtonDefaults.buttonColors(
                    containerColor = DarkCard
                )
            ) {
                Text("+10s", color = Gold)
            }
        }
    }
}

@Composable
fun PlaceholderScreen(
    title: String,
    onBack: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(22.dp)
    ) {
        Text(
            "‹ BACK",
            color = Gold,
            fontSize = 18.sp,
            modifier = Modifier.clickable { onBack() }
        )

        Spacer(Modifier.height(30.dp))

        Text(
            title,
            color = Gold,
            fontSize = 28.sp,
            fontWeight = FontWeight.Bold
        )

        Spacer(Modifier.height(12.dp))

        Text(
            "Coming soon",
            color = White,
            fontSize = 16.sp
        )
    }
}
