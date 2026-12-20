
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
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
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


// Public playlists: open/free sources. No fixed channel limit is applied.
private val PLAYLIST_SOURCES = listOf(
    "https://iptv-org.github.io/iptv/index.m3u" to false,
    "https://de1.api.radio-browser.info/m3u/stations" to true,
    "https://raw.githubusercontent.com/AlonDrilich/radio-playlists/main/countries/ma.m3u" to true
)

private val TV_CATEGORIES = listOf(
    "All", "TV", "Radio", "Sports", "Movies", "News", "Kids",
    "Music", "Documentary", "Entertainment", "Religious", "Education",
    "Arabic", "French", "Morocco", "France", "Algeria", "Tunisia",
    "Egypt", "Saudi Arabia", "UAE", "USA", "UK", "Spain", "Germany", "Italy", "Canada", "Brazil", "India", "Japan", "Turkey"
)

data class TvChannel(
    val name: String,
    val url: String,
    val logo: String = "",
    val group: String = "",
    val country: String = "",
    val language: String = "",
    val isRadio: Boolean = false
)

private fun attr(line: String, key: String): String =
    Regex("""(?i)(?:^|\s)$key="([^"]*)"""")
        .find(line)?.groupValues?.getOrNull(1).orEmpty()

private fun parseM3u(text: String, sourceIsRadio: Boolean): List<TvChannel> {
    val clean = text.removePrefix("\uFEFF").trimStart()
    if (!clean.startsWith("#EXTM3U", ignoreCase = true)) return emptyList()

    val result = mutableListOf<TvChannel>()
    var name = ""
    var logo = ""
    var group = ""
    var country = ""
    var language = ""
    var radio = sourceIsRadio

    clean.lineSequence().forEach { raw ->
        val line = raw.trim()
        if (line.startsWith("#EXTINF", ignoreCase = true)) {
            name = line.substringAfterLast(',').trim()
            logo = attr(line, "tvg-logo")
            group = attr(line, "group-title")
            country = attr(line, "tvg-country")
            language = attr(line, "tvg-language")
            val meta = "$group $name".lowercase()
            radio = sourceIsRadio || listOf("radio", "fm", "am", "audio").any { meta.contains(it) }
        } else if (line.isNotEmpty() && !line.startsWith("#") && name.isNotBlank()) {
            result.add(TvChannel(name, line, logo, group, country, language, radio))
            name = ""; logo = ""; group = ""; country = ""; language = ""
            radio = sourceIsRadio
        }
    }
    return result
}

private fun fetchPlaylist(url: String, isRadio: Boolean): List<TvChannel> {
    val connection = URL(url).openConnection() as HttpURLConnection
    try {
        connection.connectTimeout = 25000
        connection.readTimeout = 60000
        connection.requestMethod = "GET"
        connection.instanceFollowRedirects = true
        connection.setRequestProperty("User-Agent", "HOUSSNI-ONE/1.0")
        connection.setRequestProperty("Accept", "application/x-mpegURL, audio/x-mpegurl, */*")
        val status = connection.responseCode
        if (status !in 200..299) throw Exception("HTTP $status")
        val body = connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        return parseM3u(body, isRadio)
    } finally {
        connection.disconnect()
    }
}

// Keeps the playlist in memory while navigating between Live TV and Player.
private object PlaylistMemoryCache {
    @Volatile
    var channels: List<TvChannel>? = null
}

private fun getChannelCategory(channel: TvChannel): String {
    val text = "${channel.group} ${channel.name}".lowercase()
    return when {
        channel.isRadio -> "Radio"
        listOf("sport", "football", "soccer", "basketball", "tennis", "cricket", "racing", "formula").any { text.contains(it) } -> "Sports"
        listOf("movie", "movies", "cinema", "film", "films").any { text.contains(it) } -> "Movies"
        listOf("news", "newschannel", "breaking").any { text.contains(it) } -> "News"
        listOf("kids", "kid", "children", "cartoon", "animation", "junior").any { text.contains(it) } -> "Kids"
        listOf("music", "hits", "songs").any { text.contains(it) } -> "Music"
        listOf("documentary", "documentaries", "history", "discovery", "nature").any { text.contains(it) } -> "Documentary"
        else -> "TV"
    }
}

private fun matchesCategory(channel: TvChannel, category: String): Boolean {
    val meta = "${channel.name} ${channel.group} ${channel.country} ${channel.language}".lowercase()
    return when (category) {
        "All" -> true
        "TV" -> !channel.isRadio
        "Radio" -> channel.isRadio
        "Entertainment" -> listOf("entertain", "series", "show", "variety").any { meta.contains(it) }
        "Religious" -> listOf("relig", "islam", "quran", "church", "christian").any { meta.contains(it) }
        "Education" -> listOf("educat", "learn", "school", "university").any { meta.contains(it) }
        "Arabic" -> channel.language.contains("arab", true) || meta.contains("arab")
        "French" -> channel.language.contains("french", true) || channel.language.contains("fra", true) || meta.contains("france") || meta.contains("french")
        "Morocco" -> channel.country.contains("morocco", true) || channel.country.equals("MA", true) || meta.contains("morocco") || meta.contains("maroc")
        "France" -> channel.country.contains("france", true) || channel.country.equals("FR", true) || meta.contains("france")
        "Algeria" -> channel.country.contains("algeria", true) || channel.country.equals("DZ", true) || meta.contains("algeria") || meta.contains("algerie")
        "Tunisia" -> channel.country.contains("tunisia", true) || channel.country.equals("TN", true) || meta.contains("tunisia") || meta.contains("tunisie")
        "Egypt" -> channel.country.contains("egypt", true) || channel.country.equals("EG", true) || meta.contains("egypt") || meta.contains("masr")
        "USA" -> channel.country.equals("US", true) || channel.country.contains("united states", true)
        "UK" -> channel.country.equals("GB", true) || channel.country.contains("united kingdom", true)
        "Spain" -> channel.country.equals("ES", true) || channel.country.contains("spain", true)
        "Saudi Arabia" -> channel.country.equals("SA", true) || meta.contains("saudi")
        "UAE" -> channel.country.equals("AE", true) || meta.contains("emirates") || meta.contains("uae")
        "Germany" -> channel.country.equals("DE", true) || meta.contains("germany")
        "Italy" -> channel.country.equals("IT", true) || meta.contains("italy")
        "Canada" -> channel.country.equals("CA", true) || meta.contains("canada")
        "Brazil" -> channel.country.equals("BR", true) || meta.contains("brazil")
        "India" -> channel.country.equals("IN", true) || meta.contains("india")
        "Japan" -> channel.country.equals("JP", true) || meta.contains("japan")
        "Turkey" -> channel.country.equals("TR", true) || meta.contains("turkey") || meta.contains("turkiye")
        else -> getChannelCategory(channel) == category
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
    currentPage = page,
    onNavigate = { page = it }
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
    // Restore the last loaded list immediately when returning from Player.
    var channels by remember {
        mutableStateOf(PlaylistMemoryCache.channels ?: emptyList())
    }

    var loading by remember { mutableStateOf(PlaylistMemoryCache.channels == null) }
    var error by remember { mutableStateOf("") }
    var search by remember { mutableStateOf("") }
    var reload by remember { mutableIntStateOf(0) }
    var selectedCategory by remember { mutableStateOf("All") }

    LaunchedEffect(reload) {
        // Returning from Player must not trigger another network download.
        if (reload == 0 && PlaylistMemoryCache.channels != null) {
            channels = PlaylistMemoryCache.channels.orEmpty()
            loading = false
            return@LaunchedEffect
        }

        // Keep the old list visible while the user manually refreshes.
        loading = channels.isEmpty()
        error = ""

        try {
            val sourceResults = withContext(Dispatchers.IO) {
                coroutineScope {
                    PLAYLIST_SOURCES.map { (sourceUrl, isRadio) ->
                        async { runCatching { fetchPlaylist(sourceUrl, isRadio) } }
                    }.awaitAll()
                }
            }
            val loaded = sourceResults.flatMap { it.getOrElse { emptyList() } }
            // No fixed channel cap: keep all parsed entries and remove duplicate streams.
            val unique = loaded.distinctBy { it.url.substringBefore('|').trim() }

            if (unique.isNotEmpty()) {
                channels = unique
                PlaylistMemoryCache.channels = unique
            } else if (channels.isEmpty()) {
                error = "No channels loaded. Check your internet connection or playlist sources."
            } else {
                error = "Refresh failed. Showing the previously loaded list."
            }
        } catch (e: Exception) {
            error = if (channels.isEmpty()) {
                e.message ?: "Unable to load playlists"
            } else {
                "Refresh failed. Showing the previously loaded list."
            }
        }
        loading = false
    }

    val categoryCounts = TV_CATEGORIES.associateWith { category ->
        if (category == "All") {
            channels.size
        } else {
            channels.count { matchesCategory(it, category) }
        }
    }

    val filtered = channels.filter { channel ->
        val matchesSelectedCategory = matchesCategory(channel, selectedCategory)

        val matchesSearch =
            channel.name.contains(search, ignoreCase = true) ||
                channel.group.contains(search, ignoreCase = true)

        matchesSelectedCategory && matchesSearch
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
                        "${channels.size} channels and radio stations loaded",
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

                    Text("Loading TV channels and radio stations...", color = White)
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

                  RemoteFocusButton(
    onClick = { onChannel(item) },
    modifier = Modifier.fillMaxWidth()
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(CardColor, RoundedCornerShape(12.dp))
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
                listOfNotNull(
                    if (item.isRadio) "RADIO" else "TV",
                    item.group.takeIf { it.isNotBlank() },
                    item.country.takeIf { it.isNotBlank() },
                    item.language.takeIf { it.isNotBlank() }
                ).joinToString(" • "),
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
            exoPlayer.setMediaItem(MediaItem.fromUri(channel.url))
            exoPlayer.prepare()
            exoPlayer.playWhenReady = true
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Black)
    ) {
        AndroidView(
            factory = { viewContext ->
                PlayerView(viewContext).apply {
                    player = exoPlayer
                    useController = true
                    controllerAutoShow = true
                    controllerShowTimeoutMs = 4000
                    controllerHideOnTouch = true
                    setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING)
                }
            },
            update = { playerView ->
                playerView.player = exoPlayer
            },
            modifier = Modifier
                .fillMaxSize()
                .weight(1f)
        )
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
