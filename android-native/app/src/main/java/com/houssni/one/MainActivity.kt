
package com.houssni.one

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Black = Color(0xFF08090E)
private val Gold = Color(0xFFFFC857)
private val DarkCard = Color(0xFF171C29)
private val Muted = Color(0xFF9CA3AF)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            HoussniOneApp()
        }
    }
}

@Composable
fun HoussniOneApp() {
    var selected by remember { mutableStateOf("Home") }

    val categories = listOf(
        "Live TV", "Movies", "Series", "Sports"
    )

    MaterialTheme(
        colorScheme = darkColorScheme(
            background = Black,
            surface = DarkCard,
            primary = Gold,
            onPrimary = Black
        )
    ) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = Black
        ) {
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
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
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
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier
                                .background(
                                    DarkCard,
                                    RoundedCornerShape(20.dp)
                                )
                                .padding(
                                    horizontal = 13.dp,
                                    vertical = 8.dp
                                )
                        )
                    }
                }

                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(205.dp)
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
                        Column(
                            modifier = Modifier.align(Alignment.CenterStart)
                        ) {
                            Text(
                                "WELCOME TO",
                                color = Gold,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(Modifier.height(8.dp))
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
                            Spacer(Modifier.height(17.dp))
                            Text(
                                "EXPLORE NOW  →",
                                color = Black,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                                modifier = Modifier
                                    .background(
                                        Gold,
                                        RoundedCornerShape(30.dp)
                                    )
                                    .clickable { selected = "Movies" }
                                    .padding(
                                        horizontal = 17.dp,
                                        vertical = 10.dp
                                    )
                                    .focusable()
                            )
                        }
                    }
                }

                item {
                    Column {
                        Text(
                            "EXPLORE",
                            color = Gold,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 2.sp
                        )
                        Spacer(Modifier.height(12.dp))

                        categories.chunked(2).forEach { rowItems ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                rowItems.forEach { category ->
                                    CategoryCard(
                                        title = category,
                                        selected = selected == category,
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        selected = category
                                    }
                                }
                                if (rowItems.size == 1) {
                                    Spacer(Modifier.weight(1f))
                                }
                            }
                            Spacer(Modifier.height(12.dp))
                        }
                    }
                }

                item {
                    Column {
                        Text(
                            if (selected == "Home") "CONTINUE WATCHING"
                            else selected.uppercase(),
                            color = Color.White,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Spacer(Modifier.height(12.dp))

                        LazyRow(
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            items(
                                if (selected == "Home") {
                                    listOf("Featured", "Popular", "Discover")
                                } else {
                                    listOf(
                                        "$selected Collection",
                                        "Popular $selected",
                                        "Discover More"
                                    )
                                }
                            ) { title ->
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
                                        .clickable { }
                                        .focusable()
                                        .padding(13.dp),
                                    contentAlignment = Alignment.BottomStart
                                ) {
                                    Text(
                                        title,
                                        color = Gold,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 13.sp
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
                            .background(
                                DarkCard,
                                RoundedCornerShape(18.dp)
                            )
                            .padding(15.dp),
                        horizontalArrangement = Arrangement.SpaceAround
                    ) {
                        listOf("Home", "Live TV", "Movies", "Sports").forEach {
                            Text(
                                text = it,
                                color = if (selected == it) Gold else Muted,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier
                                    .clickable { selected = it }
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
                        textAlign = androidx.compose.ui.text.style.TextAlign.Center
                    )
                }
            }
        }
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
