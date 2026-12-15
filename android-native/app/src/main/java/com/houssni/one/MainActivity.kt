
package com.houssni.one

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.URL

private val Black = Color(0xFF08090E)
private val Gold = Color(0xFFFFC857)
private val CardColor = Color(0xFF171923)
private val Muted = Color(0xFF9DA3B4)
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
    var channel by remember { mutableStateOf<TvChannel?>(null) }

    BackHandler(enabled = page != "Home") {
        page = if (page == "Player") "Live TV" else "Home"
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
    ) {
        Box(modifier = Modifier.weight(1f)) {
            when (page) {
                "Home" -> HomeScreen(
                    onLive = { page = "Live TV" },
                    onMovies = { page = "Movies" },
                    onSeries = { page = "Series" },
                    onSports = { page = "Sports" }
                )

                "Live TV" -> LiveTvScreen(
                    onChannel = {
                        channel = it
                        page = "Player"
                    }
                )

                "Player" -> PlayerScreen(
                    channel = channel,
                    onBack = { page = "Live TV" }
                )

                else -> PlaceholderScreen(
                    title = page
                )
            }
        }

        if (page != "Player") {
            BottomNavigationBar(
                current = page,
                onSelect = { page = it }
            )
        }
    }
}

@Composable
fun HomeScreen(
    onLive: () -> Unit,
    onMovies: () -> Unit,
    onSeries: () -> Unit,
    onSports: () -> Unit
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Black),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        "HOUSSNI ONE",
                        color = Gold,
                        fontSize = 27.sp,
                        fontWeight = FontWeight.Black
                    )
                    Text(
                        "PREMIUM ENTERTAINMENT",
                        color = Muted,
                        fontSize = 10.sp,
                        letterSpacing = 2.sp
                    )
                }
                Spacer(Modifier.weight(1f))
                Text("✦", color = Gold, fontSize = 30.sp)
            }
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(
                        Color(0xFF191B27),
                        RoundedCornerShape(22.dp)
                    )
                    .padding(22.dp)
            ) {
                Text(
                    "WELCOME TO",
                    color = White,
                    fontSize = 15.sp,
                    letterSpacing = 3.sp
                )
                Text(
                    "YOUR CINEMA",
                    color = Gold,
                    fontSize = 30.sp,
                    fontWeight = FontWeight.Black
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    "Movies • Series • Live TV • Sports",
                    color = Muted,
                    fontSize = 13.sp
                )
                Spacer(Modifier.height(18.dp))
                Button(
                    onClick = onLive,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Gold
                    )
                ) {
                    Text(
                        "WATCH LIVE TV  ▶",
                        color = Black,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }

        item {
            Text(
                "EXPLORE",
                color = White,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold
            )
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                CategoryCard(
                    "LIVE TV", "📺", "Watch channels",
                    Modifier.weight(1f), onLive
                )
                CategoryCard(
                    "MOVIES", "🎬", "Movie library",
                    Modifier.weight(1f), onMovies
                )
            }
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                CategoryCard(
                    "SERIES", "📽", "TV series",
                    Modifier.weight(1f), onSeries
                )
                CategoryCard(
                    "SPORTS", "⚽", "Sports world",
                    Modifier.weight(1f), onSports
                )
            }
        }

        item {
            Text(
                "CONTINUE WATCHING",
                color = White,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold
            )
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                ContinueCard("Your entertainment", Modifier.weight(1f))
                ContinueCard("Discover more", Modifier.weight(1f))
            }
        }

        item {
            Spacer(Modifier.height(10.dp))
            Text(
                "HOUSSNI ONE  •  PREMIUM EXPERIENCE",
                color = Gold,
                fontSize = 11.sp,
                letterSpacing = 1.sp
            )
        }
    }
}

@Composable
fun CategoryCard(
    title: String,
    emoji: String,
    subtitle: String,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Column(
        modifier = modifier
            .height(125.dp)
            .background(CardColor, RoundedCornerShape(17.dp))
            .clickable { onClick() }
            .padding(15.dp),
        verticalArrangement = Arrangement.Center
    ) {
        Text(emoji, fontSize = 25.sp)
        Spacer(Modifier.height(7.dp))
        Text(
            title,
            color = Gold,
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold
        )
        Text(subtitle, color = Muted, fontSize = 11.sp)
    }
}

@Composable
fun ContinueCard(
    title: String,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .height(95.dp)
            .background(CardColor, RoundedCornerShape(14.dp))
            .padding(13.dp),
        verticalArrangement = Arrangement.Center
    ) {
        Text("▶", color = Gold, fontSize = 22.sp)
        Text(title, color = White, fontSize = 12.sp)
    }
}

@Composable
fun BottomNavigationBar(
    current: String,
    onSelect: (String) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF11131B))
            .navigationBarsPadding()
            .padding(vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceEvenly
    ) {
        listOf(
            "Home" to "⌂",
            "Live TV" to "▣",
            "Movies" to "🎬",
            "Player" to "▶"
        ).forEach { item ->
            Column(
                modifier = Modifier
                    .clickable {
                        if (item.first != "Player") {
                            onSelect(item.first)
                        }
                    }
                    .padding(horizontal = 10.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    item.second,
                    color = if (current == item.first) Gold else Muted,
                    fontSize = 19.sp
                )
                Text(
                    item.first,
                    color = if (current == item.first) Gold else Muted,
                    fontSize = 10.sp
                )
            }
        }
    }
}

@Composable
fun LiveTvScreen(
    onChannel: (TvChannel) -> Unit
) {
    var channels by remember { mutableStateOf<List<TvChannel>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf("") }
    var search by remember { mutableStateOf("") }

    LaunchedEffect(Unit) {
        try {
            channels = withContext(Dispatchers.IO) {
                val connection = URL(PLAYLIST_URL).openConnection()
                connection.connectTimeout = 20000
                connection.readTimeout = 30000
                connection.setRequestProperty("User-Agent", "HOUSSNI-ONE/1.0")

                connection.getInputStream().bufferedReader().use { reader ->
                    val result = mutableListOf<TvChannel>()
                    var name = ""
                    var logo = ""
                    var group = ""

                    reader.forEachLine { raw ->
                        val line = raw.trim()

                        if (line.startsWith("#EXTINF", true)) {
                            name = line.substringAfterLast(",").trim()
                            logo = Regex("tvg-logo=\"([^\"]*)\"")
                                .find(line)?.groupValues?.get(1).orEmpty()
                            group = Regex("group-title=\"([^\"]*)\"")
                                .find(line)?.groupValues?.get(1).orEmpty()
                        } else if (
                            line.isNotEmpty() &&
                            !line.startsWith("#") &&
                            name.isNotEmpty()
                        ) {
                            result.add(TvChannel(name, line, logo, group))
                            name = ""
                            logo = ""
                            group = ""
                        }
                    }
                    result.take(500)
                }
            }

            if (channels.isEmpty()) {
                error = "No channels found."
            }
        } catch (e: Exception) {
            error = "Could not load channels. Check internet connection."
        }
        loading = false
    }

    val filtered = channels.filter {
        it.name.contains(search, true) ||
            it.group.contains(search, true)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(18.dp)
    ) {
        Text(
            "LIVE TV",
            color = Gold,
            fontSize = 26.sp,
            fontWeight = FontWeight.Bold
        )
        Text("${channels.size} channels loaded", color = Muted, fontSize = 12.sp)

        Spacer(Modifier.height(15.dp))

        BasicTextField(
            value = search,
            onValueChange = { search = it },
            singleLine = true,
            textStyle = TextStyle(color = White, fontSize = 15.sp),
            modifier = Modifier
                .fillMaxWidth()
                .background(CardColor, RoundedCornerShape(12.dp))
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
            loading -> Box(
                Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator(color = Gold)
            }

            error.isNotEmpty() -> Text(error, color = Color.Red)

            else -> LazyColumn(
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(filtered) { item ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(CardColor, RoundedCornerShape(12.dp))
                            .clickable { onChannel(item) }
                            .padding(15.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("▶", color = Gold, fontSize = 20.sp)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(item.name, color = White, fontWeight = FontWeight.Bold)
                            if (item.group.isNotBlank()) {
                                Text(item.group, color = Muted, fontSize = 11.sp)
                            }
                        }
                        Text("WATCH", color = Gold, fontSize = 11.sp)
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
    var playing by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("Ready") }

    val player = remember {
        ExoPlayer.Builder(context).build()
    }

    DisposableEffect(player) {
        val listener = object : Player.Listener {
            override fun onIsPlayingChanged(isPlaying: Boolean) {
                playing = isPlaying
            }

            override fun onPlayerError(
                error: androidx.media3.common.PlaybackException
            ) {
                message = "Playback error. Try another channel."
            }
        }
        player.addListener(listener)
        onDispose {
            player.removeListener(listener)
            player.release()
        }
    }

    LaunchedEffect(channel) {
        if (channel != null) {
            message = "Connecting..."
            player.setMediaItem(MediaItem.fromUri(channel.url))
            player.prepare()
            player.playWhenReady = true
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(15.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                "‹",
                color = Gold,
                fontSize = 32.sp,
                modifier = Modifier.clickable { onBack() }
            )
            Spacer(Modifier.width(12.dp))
            Column {
                Text(
                    channel?.name ?: "HOUSSNI PLAYER",
                    color = Gold,
                    fontSize = 19.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(message, color = Muted, fontSize = 11.sp)
            }
        }

        Spacer(Modifier.height(12.dp))

        AndroidView(
            factory = {
                PlayerView(it).apply {
                    player = this@PlayerScreen.run { player }
                    useController = true
                }
            },
            update = { it.player = player },
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
        )

        Spacer(Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            Button(
                onClick = { player.seekBack() },
                colors = ButtonDefaults.buttonColors(containerColor = CardColor)
            ) {
                Text("−10s", color = Gold)
            }

            Button(
                onClick = {
                    if (player.isPlaying) player.pause() else player.play()
                },
                colors = ButtonDefaults.buttonColors(containerColor = Gold)
            ) {
                Text(if (playing) "PAUSE" else "PLAY", color = Black)
            }

            Button(
                onClick = { player.seekForward() },
                colors = ButtonDefaults.buttonColors(containerColor = CardColor)
            ) {
                Text("+10s", color = Gold)
            }
        }
    }
}

@Composable
fun PlaceholderScreen(title: String) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(22.dp)
    ) {
        Text(
            title.uppercase(),
            color = Gold,
            fontSize = 27.sp,
            fontWeight = FontWeight.Bold
        )
        Spacer(Modifier.height(12.dp))
        Text("Coming soon", color = Muted)
    }
}
