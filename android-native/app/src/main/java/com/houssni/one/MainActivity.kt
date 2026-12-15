
package com.houssni.one

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.common.PlaybackException
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

private val Black = Color(0xFF08090E)
private val Gold = Color(0xFFFFC857)
private val CardColor = Color(0xFF171923)
private val Muted = Color(0xFF9DA3B4)
private val White = Color.White

@Composable
fun RemoteFocusButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) {
    var focused by remember { mutableStateOf(false) }

    Box(
        modifier = modifier
            .onFocusChanged { focused = it.isFocused }
            .background(
                if (focused) Color(0xFF34303A) else Color.Transparent,
                RoundedCornerShape(14.dp)
            )
            .border(
                width = if (focused) 3.dp else 0.dp,
                color = Gold,
                shape = RoundedCornerShape(14.dp)
            )
            .clickable { onClick() }
            .focusable()
            .padding(5.dp)
    ) {
        content()
    }
}


private const val PLAYLIST_URL =
    "https://iptv-org.github.io/iptv/index.m3u"

private val TV_CATEGORIES = listOf(
    "All",
    "Sports",
    "Movies",
    "News",
    "Kids",
    "Music",
    "Documentary",
    "Other"
)

data class TvChannel(
    val name: String,
    val url: String,
    val logo: String = "",
    val group: String = ""
)

private fun getChannelCategory(channel: TvChannel): String {
    val text = "${channel.group} ${channel.name}".lowercase()

    return when {
        listOf(
            "sport", "football", "soccer", "basketball",
            "tennis", "cricket", "racing", "formula"
        ).any { text.contains(it) } -> "Sports"

        listOf(
            "movie", "movies", "cinema", "film", "films"
        ).any { text.contains(it) } -> "Movies"

        listOf(
            "news", "newschannel", "breaking"
        ).any { text.contains(it) } -> "News"

        listOf(
            "kids", "kid", "children", "cartoon",
            "animation", "junior"
        ).any { text.contains(it) } -> "Kids"

        listOf(
            "music", "radio", "hits", "songs"
        ).any { text.contains(it) } -> "Music"

        listOf(
            "documentary", "documentaries", "history",
            "discovery", "nature"
        ).any { text.contains(it) } -> "Documentary"

        else -> "Other"
    }
}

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

    BackHandler(enabled = page != "Home") {
        page = when (page) {
            "Player" -> "Live TV"
            else -> "Home"
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
    ) {
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
        ) {
            when (page) {
                "Home" -> HomeScreen(
                    onLive = { page = "Live TV" },
                    onMovies = { page = "Movies" },
                    onSeries = { page = "Series" },
                    onSports = { page = "Sports" }
                )

                "Live TV" -> LiveTvScreen(
                    onChannel = {
                        selectedChannel = it
                        page = "Player"
                    }
                )

                "Player" -> PlayerScreen(
                    channel = selectedChannel,
                    onBack = { page = "Live TV" }
                )

                else -> PlaceholderScreen(title = page)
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

                RemoteFocusButton(
    onClick = onLive,
    modifier = Modifier
        .background(Gold, RoundedCornerShape(12.dp))
        .padding(horizontal = 8.dp, vertical = 4.dp)
) {
    Text(
        "WATCH LIVE TV  ▶",
        color = Black,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.padding(
            horizontal = 18.dp,
            vertical = 12.dp
        )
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
            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                CategoryCard(
                    title = "LIVE TV",
                    emoji = "📺",
                    subtitle = "Watch channels",
                    modifier = Modifier.weight(1f),
                    onClick = onLive
                )

                CategoryCard(
                    title = "MOVIES",
                    emoji = "🎬",
                    subtitle = "Movie library",
                    modifier = Modifier.weight(1f),
                    onClick = onMovies
                )
            }
        }

        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                CategoryCard(
                    title = "SERIES",
                    emoji = "📽",
                    subtitle = "TV series",
                    modifier = Modifier.weight(1f),
                    onClick = onSeries
                )

                CategoryCard(
                    title = "SPORTS",
                    emoji = "⚽",
                    subtitle = "Sports world",
                    modifier = Modifier.weight(1f),
                    onClick = onSports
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
            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                ContinueCard(
                    "Your entertainment",
                    Modifier.weight(1f)
                )

                ContinueCard(
                    "Discover more",
                    Modifier.weight(1f)
                )
            }
        }

        item {
            Spacer(Modifier.height(10.dp))

            Text(
                "HOUSSNI ONE • PREMIUM EXPERIENCE",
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
    RemoteFocusButton(
        onClick = onClick,
        modifier = modifier.height(125.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(CardColor, RoundedCornerShape(12.dp))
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
    currentPage: String,
    onNavigate: (String) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Black)
            .padding(horizontal = 8.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceAround
    ) {
        val items = listOf(
            "Home" to "🏠",
            "Live TV" to "📺",
            "Movies" to "🎬",
            "Series" to "📂"
        )

        items.forEach { (title, emoji) ->
            RemoteFocusButton(
                onClick = { onNavigate(title) },
                modifier = Modifier.weight(1f)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(emoji, fontSize = 20.sp)

                    Text(
                        title,
                        color = if (currentPage == title) Gold else Muted,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

@Composable
fun CategoryFilterChip(
    title: String,
    count: Int,
    selected: Boolean,
    onClick: () -> Unit
) {
    var focused by remember { mutableStateOf(false) }

    Row(
        modifier = Modifier
            .onFocusChanged { focused = it.isFocused }
            .background(
                if (selected || focused) Gold else CardColor,
                RoundedCornerShape(20.dp)
            )
            .border(
                width = if (focused) 3.dp else 1.dp,
                color = if (focused) White else
                    if (selected) Gold else Color(0xFF353846),
                shape = RoundedCornerShape(20.dp)
            )
            .clickable { onClick() }
            .focusable()
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            title,
            color = if (selected || focused) Black else White,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
        )

        Spacer(Modifier.width(6.dp))

        Text(
            count.toString(),
            color = if (selected || focused) Black else Gold,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold
        )
    }
}

@Composable
fun LiveTvScreen(
    onChannel: (TvChannel) -> Unit
) {
    var channels by remember {
        mutableStateOf<List<TvChannel>>(emptyList())
    }

    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf("") }
    var search by remember { mutableStateOf("") }
    var reload by remember { mutableIntStateOf(0) }
    var selectedCategory by remember { mutableStateOf("All") }

    LaunchedEffect(reload) {
        loading = true
        error = ""

        try {
            channels = withContext(Dispatchers.IO) {
                val connection =
                    URL(PLAYLIST_URL).openConnection() as HttpURLConnection

                try {
                    connection.connectTimeout = 20000
                    connection.readTimeout = 30000
                    connection.requestMethod = "GET"
                    connection.setRequestProperty(
                        "User-Agent",
                        "HOUSSNI-ONE/1.0"
                    )

                    connection.inputStream.bufferedReader().use { reader ->
                        val result = mutableListOf<TvChannel>()

                        var name = ""
                        var logo = ""
                        var group = ""

                        reader.forEachLine { raw ->
                            val line = raw.trim()

                            if (line.startsWith("#EXTINF", true)) {
                                name = line.substringAfterLast(",").trim()

                                logo = Regex("tvg-logo=\"([^\"]*)\"")
                                    .find(line)
                                    ?.groupValues
                                    ?.get(1)
                                    .orEmpty()

                                group = Regex("group-title=\"([^\"]*)\"")
                                    .find(line)
                                    ?.groupValues
                                    ?.get(1)
                                    .orEmpty()

                            } else if (
                                line.isNotEmpty() &&
                                !line.startsWith("#") &&
                                name.isNotEmpty()
                            ) {
                                if (result.size < 500) {
                                    result.add(
                                        TvChannel(
                                            name = name,
                                            url = line,
                                            logo = logo,
                                            group = group
                                        )
                                    )
                                }

                                name = ""
                                logo = ""
                                group = ""
                            }
                        }

                        result
                    }
                } finally {
                    connection.disconnect()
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

    val categoryCounts = TV_CATEGORIES.associateWith { category ->
        if (category == "All") {
            channels.size
        } else {
            channels.count {
                getChannelCategory(it) == category
            }
        }
    }

    val filtered = channels.filter { channel ->
        val matchesCategory =
            selectedCategory == "All" ||
                getChannelCategory(channel) == selectedCategory

        val matchesSearch =
            channel.name.contains(search, ignoreCase = true) ||
                channel.group.contains(search, ignoreCase = true)

        matchesCategory && matchesSearch
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(Black),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(Modifier.weight(1f)) {
                    Text(
                        "LIVE TV",
                        color = Gold,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold
                    )

                    Text(
                        "${channels.size} channels loaded",
                        color = Muted,
                        fontSize = 12.sp
                    )
                }

                Text(
                    "↻",
                    color = Gold,
                    fontSize = 28.sp,
                    modifier = Modifier.clickable {
                        reload++
                    }
                )
            }
        }

        item {
            BasicTextField(
                value = search,
                onValueChange = { search = it },
                singleLine = true,
                textStyle = TextStyle(
                    color = White,
                    fontSize = 15.sp
                ),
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
        }

        if (!loading && error.isEmpty()) {
            item {
                Column {
                    Text(
                        "CATEGORIES",
                        color = Gold,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold
                    )

                    Spacer(Modifier.height(9.dp))

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        TV_CATEGORIES.forEach { category ->
                            CategoryFilterChip(
                                title = category,
                                count = categoryCounts[category] ?: 0,
                                selected = selectedCategory == category,
                                onClick = {
                                    selectedCategory = category
                                }
                            )
                        }
                    }
                }
            }

            item {
                Text(
                    "${filtered.size} channels found",
                    color = Muted,
                    fontSize = 11.sp
                )
            }
        }

        if (loading) {
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(35.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    CircularProgressIndicator(color = Gold)

                    Spacer(Modifier.height(12.dp))

                    Text("Loading channels...", color = White)
                }
            }
        } else if (error.isNotEmpty()) {
            item {
                Column {
                    Text(error, color = Color.Red)

                    Button(
                        onClick = { reload++ },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Gold
                        )
                    ) {
                        Text("RETRY", color = Black)
                    }
                }
            }
        } else if (filtered.isEmpty()) {
            item {
                Text(
                    "No channels in this category.",
                    color = Muted
                )
            }
        } else {
            items(
                items = filtered,
                key = { it.url }
            ) { item ->

                var focused by remember(item.url) {
                    mutableStateOf(false)
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .onFocusChanged {
                            focused = it.isFocused
                        }
                        .background(
                            if (focused) Color(0xFF292A35) else CardColor,
                            RoundedCornerShape(12.dp)
                        )
                        .border(
                            width = if (focused) 3.dp else 1.dp,
                            color = if (focused) Gold else
                                Color(0xFF292A35),
                            shape = RoundedCornerShape(12.dp)
                        )
                        .clickable {
                            onChannel(item)
                        }
                        .padding(15.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("▶", color = Gold, fontSize = 20.sp)

                    Spacer(Modifier.width(12.dp))

                    Column(
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(
                            item.name,
                            color = White,
                            fontWeight = FontWeight.Bold
                        )

                        Text(
                            item.group.ifBlank {
                                getChannelCategory(item)
                            },
                            color = Muted,
                            fontSize = 11.sp
                        )
                    }

                    Text(
                        "WATCH",
                        color = Gold,
                        fontSize = 11.sp
                    )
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

    val exoPlayer = remember {
        ExoPlayer.Builder(context).build()
    }

    DisposableEffect(exoPlayer) {
        val listener = object : Player.Listener {

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                playing = isPlaying
            }

            override fun onPlaybackStateChanged(playbackState: Int) {
                message = when (playbackState) {
                    Player.STATE_BUFFERING -> "Buffering..."
                    Player.STATE_READY -> "Ready to watch"
                    Player.STATE_ENDED -> "Playback ended"
                    else -> message
                }
            }

            override fun onPlayerError(error: PlaybackException) {
                message = "Playback error. Try another channel."
            }
        }

        exoPlayer.addListener(listener)

        onDispose {
            exoPlayer.removeListener(listener)
            exoPlayer.release()
        }
    }

    LaunchedEffect(channel?.url) {
        if (channel != null) {
            message = "Connecting..."

            exoPlayer.setMediaItem(
                MediaItem.fromUri(channel.url)
            )

            exoPlayer.prepare()
            exoPlayer.playWhenReady = true
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
            .padding(15.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                "‹",
                color = Gold,
                fontSize = 32.sp,
                modifier = Modifier.clickable {
                    onBack()
                }
            )

            Spacer(Modifier.width(12.dp))

            Column {
                Text(
                    channel?.name ?: "HOUSSNI PLAYER",
                    color = Gold,
                    fontSize = 19.sp,
                    fontWeight = FontWeight.Bold
                )

                Text(
                    message,
                    color = Muted,
                    fontSize = 11.sp
                )
            }
        }

        Spacer(Modifier.height(12.dp))

        AndroidView(
            factory = { viewContext ->
                PlayerView(viewContext).apply {
                    player = exoPlayer
                    useController = true
                }
            },
            update = { playerView ->
                playerView.player = exoPlayer
            },
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
        )

        Spacer(Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Button(
                onClick = {
                    exoPlayer.seekBack()
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = CardColor
                )
            ) {
                Text("−10s", color = Gold)
            }

            Button(
                onClick = {
                    if (exoPlayer.isPlaying) {
                        exoPlayer.pause()
                    } else {
                        exoPlayer.play()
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
                onClick = {
                    exoPlayer.seekForward()
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = CardColor
                )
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

        Text(
            "Coming soon",
            color = Muted
        )
    }
}
