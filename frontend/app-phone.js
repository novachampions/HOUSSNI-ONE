
const toast = document.getElementById('toast');
let toastTimer;

function note(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
}

function show(id) {
  const page = document.getElementById(id);
  if (!page) {
    note('Page introuvable : ' + id);
    return;
  }

  document.querySelectorAll('.screen').forEach(el =>
    el.classList.remove('active')
  );

  page.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(el =>
    el.classList.toggle(
      'selected',
      el.dataset.screen === id ||
      (el.id === 'adminNav' && id === 'adminScreen')
    )
  );

  window.scrollTo(0, 0);
}

const SUPABASE_URL = 'https://odnmjlwsiqaudnkydryc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_vTTAUQOPPvZbFTJM0U8CAg_n5wACTJ-';

const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

let currentUser = null;
const XTREAM_FUNCTION_URL =
  SUPABASE_URL + '/functions/v1/smooth-responder';

async function xtreamRequest(action, categoryId = null, extra = {}) {
  const { data: { session }, error } = await sb.auth.getSession();

  if (error || !session) {
    note('خاصك تسجل الدخول أولاً.');
    return null;
  }

  const response = await fetch(XTREAM_FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_PUBLISHABLE_KEY,
      'Authorization': 'Bearer ' + session.access_token
    },
    body: JSON.stringify({ action, categoryId, ...extra })
  });

  const result = await response.json();

  if (!response.ok) {
    note(result.error || 'Erreur de chargement.');
    return null;
  }

  return result;
}

function getSportToday() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}


function renderSportMatches(matches, targetId) {
  const container = document.getElementById(targetId);
  if (!container) return;

  if (!Array.isArray(matches) || matches.length === 0) {
    container.innerHTML = `
      <div class="sport-empty">
        <span>⚽</span>
        <p>لا توجد مباريات متاحة حالياً</p>
      </div>
    `;
    return;
  }

  const getLogo = (match, side) => {
    const team = match[side] || {};
    return (
      match[side + '_logo_url'] ||
      match[side + '_logo'] ||
      team.logo ||
      team.logo_url ||
      team.image ||
      ''
    );
  };

  const getName = (match, side) => {
    const team = match[side] || {};
    return (
      team.name ||
      match[side + '_team'] ||
      match[side + '_name'] ||
      'غير معروف'
    );
  };

  const getScore = (match, side) => {
    const team = match[side] || {};
    return (
      team.score != null ? team.score :
(match[side + '_score'] != null ? match[side + '_score'] : '-')
    );
  };

  const grouped = {};

  matches.forEach(match => {
    const league =
      match.league_name ||
      (match.league && match.league.name) ||
      (match.competition && match.competition.name) ||
      'مباريات كرة القدم';

    if (!grouped[league]) grouped[league] = [];
    grouped[league].push(match);
  });

  const imageHTML = (url, name) => {
    if (!url) {
      return `<div class="sport-team-logo sport-logo-placeholder">⚽</div>`;
    }

    return `
      <img
        class="sport-team-logo"
        src="${escapeHTML(String(url))}"
        alt="${escapeHTML(name)}"
        loading="lazy"
        onerror="this.onerror=null;this.outerHTML='<div class=&quot;sport-team-logo sport-logo-placeholder&quot;>⚽</div>'"
      >
    `;
  };

  container.innerHTML = Object.entries(grouped).map(([league, games]) => `
    <div class="sport-league-group">
      <div class="sport-league-header">
        <span>🏆</span>
        <b>${escapeHTML(league)}</b>
        <small>${games.length} مباريات</small>
      </div>

      ${games.map(match => {
        const home = getName(match, 'home');
        const away = getName(match, 'away');
        const homeLogo = getLogo(match, 'home');
        const awayLogo = getLogo(match, 'away');

        const homeScore = getScore(match, 'home');
        const awayScore = getScore(match, 'away');

        const status = String(match.status || '').toUpperCase();
        const isLive = status === 'LIVE';

        const date = match.datetime || match.date || '';
        const time = date
          ? new Date(date).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit'
            })
          : '';

        const statusText = isLive
          ? '● مباشر'
          : status === 'FINISHED'
            ? 'انتهت'
            : time || 'لم تبدأ';

        return `
          <div class="sport-match-card" data-match-id="${escapeHTML(String(match.id || match.fixture_id || ''))}" onclick="openSportMatch(this.dataset.matchId)">

            <div class="sport-match-status ${isLive ? 'is-live' : ''}">
              ${statusText}
            </div>

            <div class="sport-match-content">

              <div class="sport-team">
                ${imageHTML(homeLogo, home)}
                <b>${escapeHTML(home)}</b>
              </div>

              <div class="sport-score">
                <strong>${escapeHTML(String(homeScore))}</strong>
                <span>:</span>
                <strong>${escapeHTML(String(awayScore))}</strong>
              </div>

              <div class="sport-team">
                ${imageHTML(awayLogo, away)}
                <b>${escapeHTML(away)}</b>
              </div>

            </div>
          </div>
        `;
      }).join('')}
    </div>
  `).join('');
}


async function loadSportFixtures(date, targetId) {
  const container = document.getElementById(targetId);
  if (!container) return;

  container.innerHTML = '<p>Chargement...</p>';

  const result = await xtreamRequest('sport_fixtures', null, { date });

  if (!result) {
    container.innerHTML = '<p>تعذر تحميل المباريات.</p>';
    return;
  }

  renderSportMatches(result.data, targetId);
}

async function loadSportLive() {
  const container = document.getElementById('sportLiveList');
  if (!container) return;

  container.innerHTML = '<p>Chargement...</p>';

  const result = await xtreamRequest('sport_live');

  if (!result) {
    container.innerHTML = '<p>تعذر تحميل المباريات المباشرة.</p>';
    return;
  }

  renderSportMatches(result.data, 'sportLiveList');
}

async function loadSportCenter() {
  const dateInput = document.getElementById('sportDate');

  if (dateInput && !dateInput.value) {
    dateInput.value = getSportToday();
  }

  if (!window.sportTabsInitialized) {
    window.sportTabsInitialized = true;

    document.querySelectorAll('[data-sport-view]').forEach(button => {
      button.addEventListener('click', async () => {
        const view = button.dataset.sportView;

        document.querySelectorAll('[data-sport-view]').forEach(tab => {
          tab.classList.toggle('active', tab === button);
        });

        document.querySelectorAll('.sport-view').forEach(section => {
          section.style.display = 'none';
        });

        const target = document.getElementById(
          view === 'live' ? 'sportLiveView' :
          view === 'fixtures' ? 'sportFixturesView' :
          view === 'leagues' ? 'sportLeaguesView' :
          'sportStandingsView'
        );

        if (target) target.style.display = 'block';

        if (view === 'live') {
          await loadSportLive();
        }

        if (view === 'fixtures') {
          await loadSportFixtures(
            dateInput.value || getSportToday(),
            'sportFixturesList'
          );
        }
      });
    });

     const sportRefreshBtn = document.getElementById('sportRefreshBtn');
if (sportRefreshBtn) {
  sportRefreshBtn.addEventListener('click', () => {
      loadSportFixtures(
        dateInput.value || getSportToday(),
        'sportFixturesList'
      );
    });
  }

  await loadSportLive();
      }
}
  


async function loadXtreamCategories(targetId, type) {
  const container = document.getElementById(targetId);
  if (!container) return;

  const action = type === 'movie' ? 'movies' : type;
  const targetIdForList = type === 'live' ? 'liveChannels' :
                          type === 'movie' ? 'filmsList' : 'seriesList';

  const target = document.getElementById(targetIdForList);
  if (!target) return;

  let backButton = document.getElementById(targetId + 'Back');

  if (!backButton) {
    backButton = document.createElement('button');
    backButton.id = targetId + 'Back';
    backButton.type = 'button';
    backButton.textContent = '← رجوع للتصنيفات';
    backButton.className = 'primary';
    backButton.style.display = 'none';
    container.parentNode.insertBefore(backButton, target);

    backButton.addEventListener('click', () => {
      container.style.display = '';
      backButton.style.display = 'none';
      target.innerHTML = '';
    });
  }

  container.style.display = '';
  backButton.style.display = 'none';
  container.innerHTML = '<p>Chargement des catégories...</p>';

  const data = await xtreamRequest(type + '_categories');

  if (!Array.isArray(data) || data.length === 0) {
    container.innerHTML = '<p>Aucune catégorie disponible.</p>';
    return;
  }

  const getLiveCategoryImage = (name) => {
  return './live-category-lion.png';
};

    const getCategoryCard = (category, active = false) => {
    const name = category ? category.category_name : 'الكل';
    const image = type === 'live'
  ? './live-category-lion.png'
  : './movie-series-lion.png'

    const icon = '';

    return `
      <button class="cat category-card ${active ? 'active' : ''}"
        data-category-id="${category ? escapeHTML(category.category_id) : ''}">
        <span class="category-card-art"
          ${image ? `style="background-image: linear-gradient(to top, rgba(4,15,12,.8), transparent), url('${image}')"` : ''}>
          ${icon}
        </span>
        <span class="category-card-name">${escapeHTML(name)}</span>
      </button>
    `;
  };

  container.innerHTML =
    getCategoryCard(null, true) +
    data.map(category => getCategoryCard(category)).join('');

  container.querySelectorAll('[data-category-id]').forEach(button => {
    button.addEventListener('click', () => {
      container.style.setProperty('display', 'none', 'important');
      backButton.style.display = 'block';

      const categoryId = button.dataset.categoryId || null;
      loadXtreamList(action, targetIdForList, categoryId);
    });
  });
}

async function playOnVLC(streamId, extension, contentType, button) {
  if (!streamId) {
    note('رقم الحلقة غير متوفر.');
    return;
  }

  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = 'جاري فتح VLC...';

  try {
    const result = await xtreamRequest('play', null, {
      streamId: String(streamId),
      contentType,
      extension: extension || (contentType === 'live' ? 'ts' : 'mp4')
    });

    if (!result || !result.url) {
      note('تعذر الحصول على رابط التشغيل.');
      return;
    }

    const url = result.url;
    const userAgent = navigator.userAgent || '';

    const isIOS =
      /iPhone|iPad|iPod/i.test(userAgent) ||
      (navigator.platform === 'MacIntel' &&
       navigator.maxTouchPoints > 1);

    const isAndroid = /Android/i.test(userAgent);

    if (isIOS) {
      window.location.href =
        'vlc-x-callback://x-callback-url/stream?url=' +
        encodeURIComponent(url);
    } else if (isAndroid) {
      const scheme = url.startsWith('https://') ? 'https' : 'http';
      const address = url.replace(/^https?:\/\//, '');

      window.location.href =
        `intent://${address}#Intent;scheme=${scheme};package=org.videolan.vlc;type=video/*;end`;
    } else {
      note('التشغيل عبر VLC متاح على Android و iPhone.');
    }

  } catch (error) {
    console.error(error);
    note('وقع خطأ أثناء فتح VLC.');
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

async function loadFreeIptv() {
  const content = document.getElementById('freeIptvContent');
  if (!content) return;
    if (content.dataset.loaded === 'true') return;

  content.innerHTML = '<p>Chargement des chaînes gratuites...</p>';

  const playlistUrl =
    'https://dearbulut.github.io/iptv/playlists/index.m3u';

  try {
    const response = await fetch(playlistUrl);
    if (!response.ok) throw new Error('Playlist unavailable');

    const playlist = await response.text();
    const lines = playlist.split(/\r?\n/);
    const channels = [];

    
    let currentChannel = null;

    for (const line of lines) {
      const value = line.trim();

      if (value.startsWith('#EXTINF')) {
        const attrs = {};
        const regex = /([\w-]+)="([^"]*)"/g;
        let match;

        while ((match = regex.exec(value)) !== null) {
          attrs[match[1]] = match[2];
        }

        currentChannel = {
          name: value.substring(value.lastIndexOf(',') + 1).trim(),
          country: attrs['tvg-country'] || '',
          category: attrs['group-title'] || '',
          logo: attrs['tvg-logo'] || ''
        };

      } else if (
        value &&
        !value.startsWith('#') &&
        currentChannel
      ) {
        channels.push({
          ...currentChannel,
          url: value
        });

        currentChannel = null;
      }
    }

    if (!channels.length) {
      content.innerHTML = '<p>ما كايناش قنوات متاحة حالياً.</p>';
      return;
    }

    
  
content.innerHTML = `
  <div class="iptv-shell">

    <div class="iptv-library-head">
      <div>
        <span>HOUSSNI ONE</span>
        <h2>LIVE TV</h2>
      </div>
      <span class="iptv-live-badge">● LIVE</span>
    </div>

    <div id="freeIptvPlayer" class="iptv-player-panel"></div>

    <div class="iptv-browser">

      <aside class="iptv-sidebar">
        <h3>التصنيفات</h3>

        <div id="freeIptvNav"></div>

        <div class="iptv-old-filters" hidden>
          <select id="freeIptvCountry">
            <option value="">جميع الدول</option>
          </select>

          <select id="freeIptvCategory">
            <option value="">جميع التصنيفات</option>
          </select>
        </div>
      </aside>

      <section class="iptv-channel-area">
        <div class="iptv-channels-head">
          <h3>القنوات المباشرة</h3>
          <span id="freeIptvCount">${channels.length} قناة</span>
        </div>

        <input
          id="freeIptvSearch"
          type="search"
          placeholder="🔎 ابحث عن قناة..."
        >

        <div id="freeIptvGrid" class="free-iptv-grid"></div>
      </section>

    </div>
  </div>
`;




const grid = document.getElementById('freeIptvGrid');
const searchInput = document.getElementById('freeIptvSearch');
const countrySelect = document.getElementById('freeIptvCountry');
const categorySelect = document.getElementById('freeIptvCategory');
const countLabel = document.getElementById('freeIptvCount');
const nav = document.getElementById('freeIptvNav');

const countries = [...new Set(
  channels.map(c => c.country).filter(Boolean)
)].sort();

const categories = [...new Set(
  channels.map(c => c.category).filter(Boolean)
)].sort();

countries.forEach(country => {
  const option = document.createElement('option');
  option.value = country;
  option.textContent = country;
  countrySelect.appendChild(option);
});

categories.forEach(category => {
  const option = document.createElement('option');
  option.value = category;
  option.textContent = category;
  categorySelect.appendChild(option);
});

channels.forEach((channel, index) => {
  const button = document.createElement('button');
  button.className = 'free-iptv-channel';
  button.dataset.index = index;

  if (channel.logo) {
    const logo = document.createElement('img');
    logo.src = channel.logo;
    logo.alt = '';
    logo.loading = 'lazy';
    logo.style.width = '35px';
    logo.style.height = '35px';
    logo.style.objectFit = 'contain';
    logo.style.marginLeft = '10px';
    logo.onerror = () => logo.remove();
    button.appendChild(logo);
  }

  const name = document.createElement('span');
  name.textContent = channel.name;
  button.appendChild(name);
  grid.appendChild(button);
});

function filterFreeIptvChannels() {
  const search = searchInput.value.toLowerCase().trim();
  const country = countrySelect.value;
  const category = categorySelect.value;
  let visible = 0;

  grid.querySelectorAll('.free-iptv-channel').forEach(button => {
    const channel = channels[Number(button.dataset.index)];

    const matches =
      channel.name.toLowerCase().includes(search) &&
      (!country || channel.country === country) &&
      (!category || channel.category === category);

    button.hidden = !matches;
    if (matches) visible++;
  });

  countLabel.textContent = visible + ' قناة';
}

function addNavSection(title, items, type) {
  const heading = document.createElement('h4');
  heading.textContent = title;
  nav.appendChild(heading);

  items.forEach(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'iptv-nav-item';
    button.textContent = item.label;

    button.addEventListener('click', () => {
      countrySelect.value = type === 'country' ? item.value : '';
      categorySelect.value = type === 'category' ? item.value : '';
      filterFreeIptvChannels();

      nav.querySelectorAll('.iptv-nav-item').forEach(el => {
        el.classList.remove('active');
      });
      button.classList.add('active');
    });

    nav.appendChild(button);
  });
}

addNavSection('الدول', [
  { label: '🌍 جميع الدول', value: '' },
  ...countries.map(country => ({
    label: country,
    value: country
  }))
], 'country');

addNavSection('التصنيفات', [
  { label: '📺 جميع التصنيفات', value: '' },
  ...categories.map(category => ({
    label: category,
    value: category
  }))
], 'category');

searchInput.addEventListener('input', filterFreeIptvChannels);
countrySelect.addEventListener('change', filterFreeIptvChannels);
categorySelect.addEventListener('change', filterFreeIptvChannels);


    const playerBox = document.getElementById('freeIptvPlayer');
if (!playerBox) return;
    const videoContainer = document.createElement('div');
videoContainer.id = 'freeIptvVideoContainer';
videoContainer.className = 'shaka-video-container';
videoContainer.style.width = '100%';
videoContainer.style.aspectRatio = '16 / 9';
videoContainer.style.background = '#000';
videoContainer.style.borderRadius = '14px';
videoContainer.style.overflow = 'hidden';

const video = document.createElement('video');
video.id = 'freeIptvVideo';
video.className = 'shaka-video';
video.autoplay = true;
video.playsInline = true;
video.preload = 'metadata';
video.style.width = '100%';
video.style.height = '100%';
video.style.objectFit = 'contain';

videoContainer.appendChild(video);
    videoContainer.style.position = 'relative';

const fullscreenButton = document.createElement('button');
fullscreenButton.type = 'button';
fullscreenButton.innerHTML = '⛶';
fullscreenButton.title = 'ملء الشاشة';

fullscreenButton.style.cssText = `
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 999;
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 50%;
  background: rgba(0,0,0,.75);
  color: white;
  font-size: 28px;
  cursor: pointer;
`;

fullscreenButton.onclick = async () => {
  try {
    if (videoContainer.requestFullscreen) {
      await videoContainer.requestFullscreen();

      if (screen.orientation?.lock) {
        await screen.orientation.lock('landscape');
      }

    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  } catch (error) {
    console.error('Fullscreen error:', error);
  }
};

videoContainer.appendChild(fullscreenButton);
playerBox.appendChild(videoContainer);

content.querySelectorAll('.free-iptv-channel')
  .forEach(button => {
    button.addEventListener('click', async () => {
      const channel = channels[Number(button.dataset.index)];

      try {
        button.disabled = true;

        if (window.freeIptvShakaShakaUI) {
  await window.freeIptvShakaShakaUI.destroy();
  window.freeIptvShakaShakaUI = null;
  window.freeIptvShakaPlayer = null;
} else if (window.freeIptvShakaPlayer) {
  await window.freeIptvShakaPlayer.destroy();
  window.freeIptvShakaPlayer = null;
        }

        if (!window.shaka) {
          throw new Error('Shaka Player غير متوفر');
        }

        shaka.polyfill.installAll();

        const player = new shaka.Player();
        window.freeIptvShakaPlayer = player;

        const shakaUI = new shaka.ui.Overlay(
  player,
  videoContainer,
  video
);

shakaUI.configure({
  controlPanelElements: [
    'play_pause',
    'time_and_duration',
    'spacer',
    'mute',
    'volume',
    'fullscreen',
    'overflow_menu'
  ],

  overflowMenuButtons: [
    'quality',
    'captions',
    'language',
    'playback_rate',
    'picture_in_picture'
  ],

  addSeekBar: true,
  addBigPlayButton: true,
  fadeDelay: 3
});

 window.freeIptvShakaShakaUI = shakaUI;

await player.attach(video);

        player.addEventListener('error', event => {
          console.error('Shaka error:', event.detail);
        });

        await player.load(channel.url);
await video.play();

     } catch (error) {
  console.error('FREE IPTV PLAYER:', error);

  console.error('ERROR DETAILS:', {
    message: error?.data?.[1]?.message || error?.message,
    code: error?.code,
    category: error?.category,
    data: error?.data
  });

  alert(
    'Player Error: ' +
    (error?.message || error?.code || 'Unknown error')
  );
} finally {
  button.disabled = false;
      }
    });
  });
  content.dataset.loaded = 'true';
  } catch (error) {
    console.error('FREE IPTV:', error);
    content.innerHTML =
      '<p>تعذر تحميل القنوات. حاول مرة أخرى.</p>';
  }
}
async function openSeriesDetails(seriesId, seriesTitle, seriesImage) {
  const home = document.getElementById('seriesHome');
  const details = document.getElementById('seriesDetails');
  const infoBox = document.getElementById('seriesInfo');
  const seasonsBox = document.getElementById('seriesSeasons');
  const episodesBox = document.getElementById('seriesEpisodes');

  if (!seriesId || !details || !infoBox || !seasonsBox || !episodesBox) {
    note('تعذر فتح تفاصيل المسلسل.');
    return;
  }

  if (home) home.style.display = 'none';
  details.style.display = 'block';

  infoBox.innerHTML = `<h2>${escapeHTML(seriesTitle)}</h2>`;
  seasonsBox.innerHTML = '';
  episodesBox.innerHTML = '<p>جاري تحميل الحلقات...</p>';

  const backButton = document.getElementById('backToSeries');
  if (backButton) {
    backButton.onclick = () => {
      details.style.display = 'none';
      if (home) home.style.display = 'block';
    };
  }

  try {
    const result = await xtreamRequest('series_info', null, {
      seriesId: String(seriesId)
    });

    if (!result) {
      episodesBox.innerHTML = '<p>تعذر تحميل معلومات المسلسل.</p>';
      return;
    }

    const info = result.info || {};
    const title = info.name || seriesTitle;
    const image =
      info.cover ||
      info.cover_big ||
      seriesImage ||
      '';

infoBox.innerHTML = `
  <div class="series-info-card">

    <div class="series-info-top">
      ${image ? `
        <img
          src="${escapeHTML(String(image))}"
          alt="${escapeHTML(title)}"
          class="series-detail-cover"
          onerror="this.style.display='none'"
        >
      ` : ''}

      <div class="series-info-main">
        <span class="series-info-label">HOUSSNI ONE • SERIES</span>

        <h2>${escapeHTML(title)}</h2>

        ${info.genre ? `
          <div class="series-info-meta">
            <span class="series-info-genre">
              ${escapeHTML(info.genre)}
            </span>
          </div>
        ` : ''}

        ${info.rating ? `
          <div class="series-info-rating">
            <span>★</span>
            <b>${escapeHTML(String(info.rating))}</b>
            <small>التقييم</small>
          </div>
        ` : ''}
      </div>
    </div>

    ${info.plot ? `
      <div class="series-info-plot">
        <h3>نبذة عن المسلسل</h3>
        <p>${escapeHTML(info.plot)}</p>
      </div>
    ` : ''}

  </div>
`;
    


    const rawEpisodes = result.episodes || {};
    let groups = [];

    if (Array.isArray(rawEpisodes)) {
      const grouped = {};

      rawEpisodes.forEach(episode => {
        const season = String(episode.season || 1);
        if (!grouped[season]) grouped[season] = [];
        grouped[season].push(episode);
      });

      groups = Object.entries(grouped);
    } else {
      groups = Object.entries(rawEpisodes)
        .filter(entry => Array.isArray(entry[1]));
    }

    groups.sort((a, b) => Number(a[0]) - Number(b[0]));

    if (!groups.length) {
      seasonsBox.innerHTML = '';
      episodesBox.innerHTML = '<p>لا توجد حلقات متاحة لهذا المسلسل.</p>';
      return;
    }

    seasonsBox.innerHTML = groups.map(([season, episodes]) => `
      <span class="series-season-tag">
        الموسم ${escapeHTML(season)}
        (${episodes.length})
      </span>
    `).join('');

    episodesBox.innerHTML = groups.map(([season, episodes]) => `
      <div class="series-season-block">
        <h3>الموسم ${escapeHTML(season)}</h3>

        <div class="series-episode-list">
          ${episodes.map((episode, index) => {
            const episodeId =
              episode.id ||
              episode.episode_id ||
              episode.stream_id;

            const episodeTitle =
              episode.title ||
              episode.name ||
              `الحلقة ${episode.episode_num || index + 1}`;

            const episodeImage =
  (episode.info && episode.info.movie_image) ||
  (episode.info && episode.info.cover_big) ||
  '';

            const episodeExtension =
              episode.container_extension || 'mp4';

            return `
              <div class="series-episode-card">
                ${episodeImage ? `
                  <img
                    src="${escapeHTML(String(episodeImage))}"
                    alt=""
                    onerror="this.style.display='none'"
                  >
                ` : '<div class="series-episode-placeholder">▶</div>'}

                <div class="series-episode-info">
                  <b>${escapeHTML(episodeTitle)}</b>
                  <small>الحلقة ${escapeHTML(String(episode.episode_num || index + 1))}</small>
                </div>

                <button
                  type="button"
                  class="series-episode-play"
                  data-episode-id="${escapeHTML(String(episodeId || ''))}"
                  data-extension="${escapeHTML(String(episodeExtension))}"
                  ${episodeId ? '' : 'disabled'}
                >
                  ▶ VLC
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');

    episodesBox.querySelectorAll('.series-episode-play').forEach(button => {
      button.addEventListener('click', () => {
        playOnVLC(
          button.dataset.episodeId,
          button.dataset.extension,
          'series',
          button
        );
      });
    });

  } catch (error) {
    console.error('Series details error:', error);
    episodesBox.innerHTML = '<p>وقع خطأ أثناء تحميل الحلقات.</p>';
  }
}


async function loadXtreamList(action, targetId, categoryId = null) {
  const container = document.getElementById(targetId);
  if (!container) return;

  container.innerHTML = '<p>Chargement...</p>';

  const data = await xtreamRequest(action, categoryId);

  if (!data) {
    container.innerHTML = '<p>Impossible de charger le contenu.</p>';
    return;
  }

  if (!Array.isArray(data) || data.length === 0) {
    container.innerHTML = '<p>Aucun contenu disponible.</p>';
    return;
  }

  const isLive = action === 'live';
  const isMovie = action === 'movies';
  const isSeries = action === 'series';

  container.innerHTML = data.map(item => {
    const rawName =
      item.name ||
      item.stream_name ||
      item.title ||
      'Sans titre';

    const name = escapeHTML(rawName);

    const image =
      item.stream_icon ||
      item.stream_icon_url ||
      item.logo ||
      item.icon ||
      item.cover ||
      item.movie_image ||
      item.backdrop_path ||
      item.cover_big ||
      '';

    const streamId = item.stream_id;
    const seriesId = item.series_id || item.stream_id || item.id;

    const extension =
      item.container_extension || (isLive ? 'ts' : 'mp4');

    const category =
      item.category_name ||
      (isLive ? 'قناة مباشرة' : isMovie ? 'فيلم' : 'مسلسل');

    return `
      <article class="media-card ${isLive ? 'media-card-channel' : 'media-card-poster'}">
        <div class="media-card-art">
          ${image ? `
            <img
              class="${isLive ? 'media-channel-logo' : 'media-poster-image'}"
              src="${escapeHTML(String(image))}"
              alt="${name}"
              loading="lazy"
              referrerpolicy="no-referrer"
              onerror="this.onerror=null;this.style.display='none';this.closest('.media-card-art').classList.add('media-no-image')"
            >
          ` : '<span class="media-image-fallback">HOUSSNI ONE</span>'}

          <span class="media-type-tag">${escapeHTML(category)}</span>
        </div>

        <div class="media-card-info">
          <h3>${name}</h3>

          ${isLive || isMovie ? `
            ${streamId ? `
              <button
                type="button"
                class="vlc-play-btn"
                data-stream-id="${escapeHTML(String(streamId))}"
                data-extension="${escapeHTML(String(extension))}"
                data-content-type="${isLive ? 'live' : 'movie'}"
              >
                ▶ مشاهدة على VLC
              </button>
            ` : '<span>رقم المحتوى غير متوفر</span>'}
          ` : isSeries ? `
            <button
              type="button"
              class="series-open-btn"
              data-series-id="${escapeHTML(String(seriesId || ''))}"
              data-series-title="${escapeHTML(rawName)}"
              data-series-image="${escapeHTML(String(image))}"
              ${seriesId ? '' : 'disabled'}
            >
              عرض المواسم والحلقات
            </button>
          ` : ''}
        </div>
      </article>
    `;
  }).join('');

  container.querySelectorAll('.vlc-play-btn').forEach(button => {
    button.addEventListener('click', () => {
      playOnVLC(
        button.dataset.streamId,
        button.dataset.extension,
        button.dataset.contentType,
        button
      );
    });
  });

  container.querySelectorAll('.series-open-btn').forEach(button => {
    button.addEventListener('click', () => {
      openSeriesDetails(
        button.dataset.seriesId,
        button.dataset.seriesTitle,
        button.dataset.seriesImage
      );
    });
  });
        }


// HOUSSNI ONE - GLOBAL SEARCH
let searchCache = null;

async function runGlobalSearch() {
  const input = document.getElementById('globalSearch');
  const results = document.getElementById('searchResults');
  const query = input.value.trim().toLowerCase();

  if (!query) {
    note('كتب اسم القناة أو الفيلم أو المسلسل.');
    return;
  }

  results.innerHTML = '<p>جاري البحث...</p>';

  if (!searchCache) {
    const [live, movies, series] = await Promise.all([
      xtreamRequest('live'),
      xtreamRequest('movies'),
      xtreamRequest('series')
    ]);

    if (!live || !movies || !series) {
      results.innerHTML = '<p>تعذر تحميل نتائج البحث.</p>';
      return;
    }

    searchCache = { live, movies, series };
  }

  const sources = [
    { key: 'live', label: 'قناة مباشرة', screen: 'liveScreen', target: 'liveChannels' },
    { key: 'movies', label: 'فيلم', screen: 'filmsScreen', target: 'filmsList' },
    { key: 'series', label: 'مسلسل', screen: 'seriesScreen', target: 'seriesList' }
  ];

  const matches = [];

  sources.forEach(source => {
    searchCache[source.key].forEach(item => {
      const name = item.name || item.stream_name || item.title || '';
      if (name.toLowerCase().includes(query)) {
        matches.push({ name, ...source });
      }
    });
  });

  if (matches.length === 0) {
    results.innerHTML = '<p>ما لقينا حتى نتيجة.</p>';
    return;
  }

  results.innerHTML = matches.slice(0, 30).map((item, index) => `
    <button class="search-result-item" data-result="${index}">
      <b>${escapeHTML(item.name)}</b>
      <small>${item.label}</small>
    </button>
  `).join('');

  results.querySelectorAll('[data-result]').forEach(button => {
    button.addEventListener('click', async () => {
      const item = matches[Number(button.dataset.result)];
      show(item.screen);
      await loadXtreamList(item.key, item.target);
    });
  });
}

document.getElementById('searchBtn').addEventListener('click', runGlobalSearch);

document.getElementById('globalSearch').addEventListener('keydown', event => {
  if (event.key === 'Enter') runGlobalSearch();
});

let currentRole = 'user';


async function refreshSession() {
  try {
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;

    currentUser = (data.session && data.session.user) || null;
    currentRole = 'user';

    const adminNav = document.getElementById('adminNav');
    const noteEl = document.querySelector('.demo-note');

    if (!currentUser) {
      if (adminNav) adminNav.style.display = 'none';
      if (noteEl) noteEl.textContent = 'Authentification sécurisée via Supabase.';
      return;
    }

    const { data: profile, error: profileError } = await sb
      .from('profiles')
      .select('role, display_name')
      .eq('id', currentUser.id)
      .maybeSingle();

    if (profileError) throw profileError;

    currentRole = String((profile && profile.role) || 'user').toLowerCase();

    if (noteEl) noteEl.textContent = 'Authentification sécurisée via Supabase.';

    if (adminNav) {
      adminNav.style.display = currentRole === 'admin' ? '' : 'none';
    }

  } catch (error) {
    console.error('Admin error:', error);
    note('Erreur de lecture du profil : ' + error.message);
  }
}

document.getElementById('openLogin').onclick = async () => {
  await refreshSession();

  if (currentUser) {
    show('accountScreen');
    await loadAccountInfo();
  } else {
    show('authScreen');
  }
};

async function loadAccountInfo() {
  const container = document.getElementById('accountInfo');

  if (!currentUser) {
    show('authScreen');
    return;
  }

  container.innerHTML = '<p>Chargement du compte...</p>';

  try {
    const [profileResult, subscriptionResult] = await Promise.all([
      sb.from('profiles')
        .select('display_name, email, role, is_active, created_at')
        .eq('id', currentUser.id)
        .maybeSingle(),

      sb.from('subscriptions')
        .select('plan_name, status, starts_at, expires_at, created_at')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
    ]);

    if (profileResult.error) throw profileResult.error;
    if (subscriptionResult.error) throw subscriptionResult.error;

    const profile = profileResult.data || {};
    const sub = subscriptionResult.data;

    const date = value => value
      ? new Date(value).toLocaleDateString('fr-FR')
      : '—';

    const accountActive = profile.is_active !== false;

    let subStatus = 'لا يوجد اشتراك';
    let subClass = 'account-bad';

    if (sub) {
      const now = Date.now();
      const started = !sub.starts_at || new Date(sub.starts_at).getTime() <= now;
      const notExpired = !sub.expires_at || new Date(sub.expires_at).getTime() > now;

      if (sub.status === 'active' && started && notExpired) {
        subStatus = 'نشط';
        subClass = 'account-good';
      } else if (sub.status === 'cancelled') {
        subStatus = 'ملغى';
      } else if (sub.status === 'pending') {
        subStatus = 'في الانتظار';
      } else {
        subStatus = 'منتهي';
      }
    }

    container.innerHTML = `
      <div class="account-profile-card">
        <div class="account-avatar">♙</div>
        <div>
          <small>HOUSSNI ONE MEMBER</small>
          <h2>${escapeHTML(profile.display_name || 'مستخدم')}</h2>
          <p>${escapeHTML(profile.email || currentUser.email || '')}</p>
        </div>
      </div>

      <div class="account-info-card">
        <h3>معلومات الحساب</h3>
        <div class="account-info-row"><span>تاريخ الإنشاء</span><b>${date(profile.created_at)}</b></div>
        <div class="account-info-row"><span>حالة الحساب</span><b class="${accountActive ? 'account-good' : 'account-bad'}">${accountActive ? 'نشط' : 'غير نشط'}</b></div>
      </div>

      <div class="account-info-card">
        <h3>الاشتراك</h3>
        <div class="account-info-row"><span>الباقة</span><b>${escapeHTML(sub?.plan_name || 'بدون اشتراك')}</b></div>
        <div class="account-info-row"><span>تاريخ البداية</span><b>${date(sub?.starts_at)}</b></div>
        <div class="account-info-row"><span>تاريخ النهاية</span><b>${date(sub?.expires_at)}</b></div>
        <div class="account-info-row"><span>حالة الاشتراك</span><b class="${subClass}">${subStatus}</b></div>
      </div>
    `;
  } catch (error) {
    console.error('Account error:', error);
    container.innerHTML = '<p>تعذر تحميل معلومات الحساب.</p>';
  }
}
document.getElementById('homeLink').onclick = event => {
  event.preventDefault();
  show('homeScreen');
};

 document.querySelectorAll('.nav-item[data-screen]').forEach(button => {
  button.onclick = async () => {
    const screen = button.dataset.screen;

    if (screen === 'authScreen' || screen === 'accountScreen') {
      await refreshSession();

      if (currentUser) {
        show('accountScreen');
        await loadAccountInfo();
      } else {
        show('authScreen');
      }

      return;
    }

    show(screen);
  };
});


document.querySelectorAll('.cat[data-section]').forEach(button => {
  button.addEventListener('click', async () => {
    document.querySelectorAll('.cat').forEach(cat =>
      cat.classList.remove('active')
    );

    button.classList.add('active');

    const section = button.dataset.section;
    show(section);

    if (section === 'liveScreen') {
  await loadXtreamCategories('liveCategories', 'live');
    }
if (section === 'freeIptvScreen') {
  await loadFreeIptv();
}
    if (section === 'filmsScreen') {
  await loadXtreamCategories('movieCategories', 'movie');
    }

    if (section === 'seriesScreen') {
  await loadXtreamCategories('seriesCategories', 'series');
    }

    if (section === 'sportsScreen') {
  await loadSportCenter();
    }
  });
});


const adminNavButton = document.getElementById('adminNav');
if (adminNavButton) adminNavButton.onclick = async () => {
  await refreshSession();

  if (!currentUser) {
    note('Connectez-vous d’abord.');
    show('authScreen');
    return;
  }

  if (currentRole !== 'admin') {
    note('Accès réservé à l’administrateur.');
    return;
  }

    show('adminScreen');
  await loadAdminStats();
};

document.getElementById('accountLogout').onclick = async () => {
  const { error } = await sb.auth.signOut();

  if (error) {
    note('تعذر تسجيل الخروج: ' + error.message);
    return;
  }

  currentUser = null;
  currentRole = 'user';
  show('homeScreen');
  note('تم تسجيل الخروج.');
};
document.getElementById('adminBack').onclick = () => show('homeScreen');

document.getElementById('showSignup').onclick = () => {
  document.getElementById('loginForm').style.display = 'none';
  document.getElementById('signupForm').style.display = 'block';
};

document.getElementById('showLogin').onclick = () => {
  document.getElementById('signupForm').style.display = 'none';
  document.getElementById('loginForm').style.display = 'block';
};

document.getElementById('loginBtn').onclick = async () => {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPass').value;

  if (!email || !password) {
    note('Entrez votre e-mail et mot de passe.');
    return;
  }

  const { error } = await sb.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    note(error.message);
    return;
  }

  await refreshSession();
  note('Connexion réussie.');
  show('accountScreen');
await loadAccountInfo();
};

document.getElementById('signupBtn').onclick = async () => {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPass').value;

  if (!name || !email || password.length < 8) {
    note('Nom, e-mail et mot de passe (8 caractères minimum) requis.');
    return;
  }

  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
  data: { display_name: name },
  emailRedirectTo: 'https://novachampions.github.io/HOUSSNI-ONE/frontend/index.html'
    }
  });

  if (error) {
    note(error.message);
    return;
  }

  if (data.session) {
    await refreshSession();
    show('accountScreen');
await loadAccountInfo();
    note('Compte créé et connecté.');
  } else {
    note('Compte créé. Vérifiez votre e-mail.');
  }
};

document.getElementById('serverInfo').onclick = () => {
  note('La gestion des serveurs nécessite encore le backend.');
};

document.querySelectorAll('[data-msg]').forEach(button => {
  button.onclick = () => note(button.dataset.msg);
});

sb.auth.onAuthStateChange(() => {
  setTimeout(refreshSession, 0);
});
function escapeHTML(value) {
  return String(value != null ? value : '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}



async function loadAdminStats() {
  const status = document.getElementById('adminStatsStatus');

  if (!currentUser || currentRole !== 'admin') {
    if (status) status.textContent = 'Accès administrateur requis.';
    return;
  }

  if (status) status.textContent = 'Chargement des statistiques...';

  try {
    const now = new Date().toISOString();

    const [users, subscriptions, servers] = await Promise.all([
      sb.from('profiles').select('id', { count: 'exact', head: true }),
      sb.from('subscriptions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active')
        .or(`starts_at.is.null,starts_at.lte.${now}`)
        .or(`expires_at.is.null,expires_at.gt.${now}`),
      sb.from('server_configs')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true)
    ]);

    if (users.error) {
  status.textContent = 'PROFILES: ' + users.error.message;
  return;
}

if (subscriptions.error) {
  status.textContent = 'SUBSCRIPTIONS: ' + subscriptions.error.message;
  return;
}

if (servers.error) {
  status.textContent = 'SERVERS: ' + servers.error.message;
  return;
}

    

    document.getElementById('adminUsersCount').textContent = users.count ?? 0;
    document.getElementById('adminSubscriptionsCount').textContent = subscriptions.count ?? 0;
    document.getElementById('adminServersCount').textContent = servers.count ?? 0;

    if (status) status.textContent = 'Statistiques actualisées.';
  } catch (error) {
    if (status) status.textContent = 'Erreur : ' + error.message;
  }
}


async function loadUsers() {
  const list = document.getElementById('usersList');
  const message = document.getElementById('usersMessage');

  if (!currentUser || currentRole !== 'admin') {
    message.textContent = 'Accès administrateur requis.';
    return;
  }

  message.textContent = 'Chargement...';
  list.innerHTML = '';

  const { data, error } = await sb
    .from('profiles')
    .select('id, display_name, email, role, is_active')
    .order('display_name');

  if (error) {
    message.textContent = 'Erreur : ' + error.message;
    return;
  }

  message.textContent = data.length + ' compte(s) trouvé(s).';

  list.innerHTML = data.map(user => `
    <div class="admin-section">
      <b>${escapeHTML(user.display_name || 'Sans nom')}</b>
      <p>${escapeHTML(user.email || 'E-mail non disponible')}</p>
      <p>Rôle : ${escapeHTML(user.role)}</p>
      <p>État : ${user.is_active ? 'Actif' : 'Inactif'}</p>
    </div>
  `).join('');
  
  
}


async function loadSubscriptions() {
  const message = document.getElementById('subscriptionsMessage');
  const list = document.getElementById('subscriptionsList');
  const userSelect = document.getElementById('subscriptionUser');

  if (!currentUser || currentRole !== 'admin') {
    message.textContent = 'Accès administrateur requis.';
    return;
  }

  message.textContent = 'Chargement...';
  list.innerHTML = '';

  const [usersResult, subsResult] = await Promise.all([
    sb.from('profiles')
      .select('id, display_name, email')
      .order('display_name'),

    sb.from('subscriptions')
      .select('user_id, plan_name, status, starts_at, expires_at')
      .order('expires_at', { ascending: true })
  ]);

  if (usersResult.error || subsResult.error) {
    message.textContent = 'Erreur : ' +
      (usersResult.error || subsResult.error).message;
    return;
  }

  const users = usersResult.data || [];
  const subscriptions = subsResult.data || [];

  userSelect.innerHTML =
    '<option value="">Choisir un utilisateur</option>' +
    users.map(user => `
      <option value="${escapeHTML(user.id)}">
        ${escapeHTML(user.display_name || user.email || user.id)}
      </option>
    `).join('');

  const userMap = {};
  users.forEach(user => {
    userMap[user.id] = user.display_name || user.email || user.id;
  });

  message.textContent =
    subscriptions.length + ' abonnement(s) trouvé(s).';

  list.innerHTML = subscriptions.map(sub => {
    const expired = new Date(sub.expires_at) <= new Date();
    const status = expired && sub.status === 'active'
      ? 'Expiré'
      : sub.status;

    return `
      <div class="admin-section">
        <b>${escapeHTML(userMap[sub.user_id] || sub.user_id)}</b>
        <p>Formule : ${escapeHTML(sub.plan_name)}</p>
        <p>Statut : ${escapeHTML(status)}</p>
        <p>Début : ${new Date(sub.starts_at).toLocaleString()}</p>
        <p>Expiration : ${new Date(sub.expires_at).toLocaleString()}</p>
        <button class="primary" data-edit-sub="${escapeHTML(sub.user_id)}">Modifier</button>
        <button class="primary" data-extend-sub="${escapeHTML(sub.user_id)}">+30 jours</button>
        <button class="logout" data-cancel-sub="${escapeHTML(sub.user_id)}">Annuler</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-edit-sub]').forEach(button => {
    button.onclick = () => {
      const sub = subscriptions.find(
        item => item.user_id === button.dataset.editSub
      );
      if (!sub) return;

      document.getElementById('subscriptionUser').value = sub.user_id;
      document.getElementById('subscriptionPlan').value = sub.plan_name;
      document.getElementById('subscriptionStatus').value = sub.status;

      const toLocal = date => {
        const d = new Date(date);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 16);
      };

      document.getElementById('subscriptionStart').value = toLocal(sub.starts_at);
      document.getElementById('subscriptionEnd').value = toLocal(sub.expires_at);

      document.getElementById('subscriptionUser').scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });

      note('Modifiez les informations puis enregistrez.');
    };
  });

  list.querySelectorAll('[data-extend-sub]').forEach(button => {
    button.onclick = async () => {
      const sub = subscriptions.find(
        item => item.user_id === button.dataset.extendSub
      );
      if (!sub) return;

      const now = new Date();
      const oldExpiry = new Date(sub.expires_at);
      const newExpiry = new Date(
        Math.max(now.getTime(), oldExpiry.getTime()) +
        30 * 24 * 60 * 60 * 1000
      );

      const startDate = new Date(sub.starts_at) > now
        ? new Date(sub.starts_at)
        : now;

      if (!confirm('Prolonger cet abonnement de 30 jours ?')) return;

      const { error } = await sb.rpc('admin_set_subscription', {
        p_user_id: sub.user_id,
        p_plan_name: sub.plan_name,
        p_status: 'active',
        p_starts_at: startDate.toISOString(),
        p_expires_at: newExpiry.toISOString()
      });

      if (error) {
        note('Erreur : ' + error.message);
        return;
      }

      note('Abonnement prolongé de 30 jours.');
      await loadSubscriptions();
    };
  });

  list.querySelectorAll('[data-cancel-sub]').forEach(button => {
    button.onclick = async () => {
      const sub = subscriptions.find(
        item => item.user_id === button.dataset.cancelSub
      );
      if (!sub) return;

      if (!confirm('Annuler cet abonnement ?')) return;

      const { error } = await sb.rpc('admin_set_subscription', {
        p_user_id: sub.user_id,
        p_plan_name: sub.plan_name,
        p_status: 'cancelled',
        p_starts_at: sub.starts_at,
        p_expires_at: sub.expires_at
      });

      if (error) {
        note('Erreur : ' + error.message);
        return;
      }

      note('Abonnement annulé.');
      await loadSubscriptions();
    };
  });
}


document.getElementById('subscriptionsBtn').onclick = async () => {
  await refreshSession();

  if (!currentUser || currentRole !== 'admin') {
    note('Accès administrateur requis.');
    return;
  }

  show('subscriptionsScreen');
  await loadSubscriptions();
};

document.getElementById('subscriptionsBack').onclick =
  () => show('adminScreen');

document.getElementById('refreshSubscriptions').onclick =
  loadSubscriptions;
document.getElementById('saveSubscription').onclick = async () => {
  await refreshSession();

  if (!currentUser || currentRole !== 'admin') {
    note('Accès administrateur requis.');
    return;
  }

  const userId = document.getElementById('subscriptionUser').value;
  const plan = document.getElementById('subscriptionPlan').value.trim();
  const start = document.getElementById('subscriptionStart').value;
  const end = document.getElementById('subscriptionEnd').value;
  const status = document.getElementById('subscriptionStatus').value;

  if (!userId || !plan || !start || !end) {
    note('Veuillez remplir tous les champs.');
    return;
  }

  const startsAt = new Date(start);
  const expiresAt = new Date(end);

  if (
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(expiresAt.getTime()) ||
    expiresAt <= startsAt
  ) {
    note('Dates invalides.');
    return;
  }

  const button = document.getElementById('saveSubscription');
  button.disabled = true;
  button.textContent = 'Enregistrement...';

  try {
    const { error } = await sb.rpc('admin_set_subscription', {
      p_user_id: userId,
      p_plan_name: plan,
      p_status: status,
      p_starts_at: startsAt.toISOString(),
      p_expires_at: expiresAt.toISOString()
    });

    if (error) throw error;

    note('Abonnement enregistré avec succès.');
    await loadSubscriptions();
  } catch (error) {
    console.error('Subscription save error:', error);
    note('Erreur : ' + error.message);
  } finally {
    button.disabled = false;
    button.textContent = "Enregistrer l'abonnement";
  }
};
document.getElementById('usersBtn').onclick = async () => {
  await refreshSession();

  if (!currentUser || currentRole !== 'admin') {
    note('Accès administrateur requis.');
    return;
  }

  show('usersScreen');
  await loadUsers();
};

document.getElementById('usersBack').onclick = () => show('adminScreen');

document.getElementById('refreshUsers').onclick = loadUsers;
refreshSession();

async function openSportMatch(matchId) {
  if (!matchId) {
    note('رقم المباراة غير متوفر.');
    return;
  }

  const details = document.getElementById('sportMatchDetails');
  if (!details) return;

  document.querySelectorAll('.sport-view').forEach(el => {
    el.style.display = 'none';
  });

  details.style.display = 'block';
  details.innerHTML = '<p>جاري تحميل تفاصيل المباراة...</p>';

  try {
    const [matchRes, eventsRes, statsRes, lineupsRes] =
      await Promise.all([
        xtreamRequest('sport_match', null, { matchId }),
        xtreamRequest('sport_events', null, { matchId }),
        xtreamRequest('sport_stats', null, { matchId }),
        xtreamRequest('sport_lineups', null, { matchId })
      ]);

    if (!matchRes) {
      details.innerHTML = '<p>تعذر تحميل المباراة.</p>';
      return;
    }

    const match = matchRes.fixture || matchRes.data || matchRes;
    const events = (eventsRes && eventsRes.data) || [];
const stats = (statsRes && statsRes.data) || {};
const lineups = (lineupsRes && lineupsRes.data) || {};
    const safe = value => escapeHTML(String(value != null ? value : ''));
    const home = match.home_team || 'Home';
    const away = match.away_team || 'Away';
    const homeLogo = match.home_logo_url || '';
    const awayLogo = match.away_logo_url || '';

    const logo = (url, name) => url
      ? `<img src="${safe(url)}" alt="${safe(name)}"
          class="sport-team-logo"
          onerror="this.style.display='none'">`
      : '<div class="sport-team-logo sport-logo-placeholder">⚽</div>';

    const status = match.minute || match.status || '';
   const homeScore = match.home_score != null ? match.home_score : '-';
const awayScore = match.away_score != null ? match.away_score : '-';

    details.innerHTML = `
      <button class="sport-back-btn" id="sportBackBtn">
        ← العودة للمباريات
      </button>

      <div class="sport-detail-header">
        <small>${safe(match.league_name || '')}</small>
        <div class="sport-detail-score">
          <div>${logo(homeLogo, home)}<b>${safe(home)}</b></div>
          <strong>${safe(homeScore)} - ${safe(awayScore)}</strong>
          <div>${logo(awayLogo, away)}<b>${safe(away)}</b></div>
        </div>
        <span>${safe(status)}</span>
      </div>

      <div class="sport-detail-tabs">
        <button class="active" data-detail-tab="events">الأحداث</button>
        <button data-detail-tab="stats">الإحصائيات</button>
        <button data-detail-tab="lineups">التشكيلة والاحتياط</button>
      </div>

      <div id="sportDetailEvents" class="sport-detail-panel">
        <h3>⚽ أحداث المباراة</h3>
        ${
          events.length
            ? events.map(event => `
              <div class="sport-event-row">
                <b>${safe(event.minute || '')}</b>
                <span>${safe(event.player_name || '')}</span>
                <span>${safe(event.event_type || '')}</span>
                <small>${safe(event.extra_info || '')}</small>
              </div>
            `).join('')
            : '<p>الأحداث غير متوفرة حالياً.</p>'
        }
      </div>

      <div id="sportDetailStats" class="sport-detail-panel" style="display:none">
        <h3>📊 إحصائيات المباراة</h3>
        <div class="sport-stats-head">
          <b>${safe(home)}</b>
          <b>الإحصائيات</b>
          <b>${safe(away)}</b>
        </div>
        ${
          (statsRes && statsRes.available) === false
            ? '<p>الإحصائيات غير متوفرة لهذه المباراة.</p>'
            : Object.entries(stats.home || {}).map(([key, value]) => {
                const awayValue = (stats.away && stats.away[key] != null) ? stats.away[key] : '-';
                return `
                  <div class="sport-stat-row">
                    <b>${safe(value)}</b>
                    <span>${safe(key.split('_').join(' '))}</span>
                    <b>${safe(awayValue)}</b>
                  </div>
                `;
              }).join('') || '<p>لا توجد إحصائيات متاحة.</p>'
        }
      </div>

      <div id="sportDetailLineups" class="sport-detail-panel" style="display:none">
        <h3>📋 التشكيلات الرسمية</h3>
        ${
          lineups.home || lineups.away
            ? `
              <div class="sport-lineups-grid">
                <div>
                  <h4>${safe(home)} - الأساسيون</h4>
                  ${renderSportPlayers(lineups.home && lineups.home.starters)}
<h4>الاحتياط</h4>
${renderSportPlayers(lineups.home && lineups.home.subs)}
</div>
<div>
  <h4>${safe(away)} - الأساسيون</h4>
  ${renderSportPlayers(lineups.away && lineups.away.starters)}
  <h4>الاحتياط</h4>
  ${renderSportPlayers(lineups.away && lineups.away.subs)}
</div>
              </div>
            `
            : '<p>التشكيلات غير متوفرة حالياً.</p>'
        }
      </div>
    `;

    document.getElementById('sportBackBtn').onclick = () => {
      details.style.display = 'none';
      const active = document.querySelector(
        '[data-sport-view].active'
      );
      const view = (active && active.dataset.sportView) || 'live';

      const target = document.getElementById(
        view === 'live' ? 'sportLiveView' :
        view === 'fixtures' ? 'sportFixturesView' :
        view === 'leagues' ? 'sportLeaguesView' :
        'sportStandingsView'
      );

      if (target) target.style.display = 'block';
    };

    details.querySelectorAll('[data-detail-tab]').forEach(button => {
      button.onclick = () => {
        details.querySelectorAll('[data-detail-tab]').forEach(tab => {
          tab.classList.toggle('active', tab === button);
        });

        details.querySelectorAll('.sport-detail-panel').forEach(panel => {
          panel.style.display = 'none';
        });

        const panel = document.getElementById(
          button.dataset.detailTab === 'events'
            ? 'sportDetailEvents'
            : button.dataset.detailTab === 'stats'
              ? 'sportDetailStats'
              : 'sportDetailLineups'
        );

        if (panel) panel.style.display = 'block';
      };
    });

  } catch (error) {
    console.error(error);
    details.innerHTML = '<p>وقع خطأ أثناء تحميل تفاصيل المباراة.</p>';
  }
}

function renderSportPlayers(players) {
  if (!Array.isArray(players) || !players.length) {
    return '<p>غير متوفر</p>';
  }

  return players.map(player => `
    <div class="sport-player-row">
      <span>${safeSportText(player.shirt != null ? player.shirt : '')}</span>
      <b>${safeSportText(player.name || 'Joueur')}</b>
      <small>${safeSportText(player.position || '')}</small>
      ${player.is_captain ? '<span>©</span>' : ''}
    </div>
  `).join('');
}

function safeSportText(value) {
  return escapeHTML(String(value != null ? value : ''));
}

// HOUSSNI ONE - ANDROID TV REMOTE OK BUTTON
document.addEventListener('keydown', function (event) {
  const isOK =
    event.key === 'Enter' ||
    event.key === 'NumpadEnter' ||
    event.key === ' ' ||
    event.key === 'Select' ||
    event.key === 'DPAD_CENTER' ||
    event.code === 'NumpadEnter' ||
    event.keyCode === 23 ||
    event.keyCode === 66;

  if (!isOK || event.repeat) return;

  const selector =
    'button:not([disabled]), a[href], [role="button"], [tabindex]:not([tabindex="-1"])';

  const active = document.activeElement;
  const target = event.target;

  const control =
    (active && active.closest ? active.closest(selector) : null) ||
    (target && target.closest ? target.closest(selector) : null);

  if (!control) return;

  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
  control.click();
}, true);
// HOUSSNI ONE - LANGUAGE SYSTEM
const languageSelect = document.getElementById('languageSelect');

const homeTranslations = {
  ar: {
    welcome: 'مرحبا بك في',
    intro: 'اكتشف عالماً من الأفلام والمسلسلات والقنوات والرياضة، بتجربة تجمع الأصالة والحداثة.',
    movies: 'اكتشف الأفلام',
    live: 'القنوات المباشرة',
    discover: 'اكتشف محتواك',
    search: 'ابحث عن فيلم، مسلسل أو قناة...',
    searchBtn: 'بحث',
    browse: 'تصفح حسب اهتمامك',
    world: 'عالمك الترفيهي',
    liveTitle: 'البث المباشر',
    liveDesc: 'قنواتك المفضلة',
    moviesTitle: 'الأفلام',
    moviesDesc: 'عالم السينما',
    seriesTitle: 'المسلسلات',
    seriesDesc: 'حكايات لا تنتهي',
    sportsTitle: 'الرياضة',
    sportsDesc: 'المباريات والنتائج',
    editorial: 'أكثر من مجرد مشاهدة.',
    editorialDesc: 'مساحتك الخاصة للاستمتاع بالمحتوى الذي تحبه، في مكان واحد.',
    home: 'الرئيسية',
    account: 'الحساب',
    admin: 'الإدارة'
  },
  fr: {
    welcome: 'Bienvenue sur',
    intro: 'Découvrez un univers de films, séries, chaînes et sport dans une expérience unique.',
    movies: 'Découvrir les films',
    live: 'Chaînes en direct',
    discover: 'Découvrez votre contenu',
    search: 'Rechercher un film, une série ou une chaîne...',
    searchBtn: 'Rechercher',
    browse: 'Parcourir par catégorie',
    world: 'Votre univers divertissement',
    liveTitle: 'TV en direct',
    liveDesc: 'Vos chaînes préférées',
    moviesTitle: 'Films',
    moviesDesc: 'Le monde du cinéma',
    seriesTitle: 'Séries',
    seriesDesc: 'Des histoires sans fin',
    sportsTitle: 'Sport',
    sportsDesc: 'Matchs et résultats',
    editorial: 'Bien plus que regarder.',
    editorialDesc: 'Votre espace pour profiter de vos contenus préférés.',
    home: 'Accueil',
    account: 'Compte',
    admin: 'Admin'
  },
  en: {
    welcome: 'Welcome to',
    intro: 'Discover a world of movies, series, live channels and sports in one unique experience.',
    movies: 'Explore movies',
    live: 'Live channels',
    discover: 'Discover your content',
    search: 'Search for a movie, series or channel...',
    searchBtn: 'Search',
    browse: 'Browse by category',
    world: 'Your entertainment world',
    liveTitle: 'Live TV',
    liveDesc: 'Your favorite channels',
    moviesTitle: 'Movies',
    moviesDesc: 'The world of cinema',
    seriesTitle: 'Series',
    seriesDesc: 'Stories without end',
    sportsTitle: 'Sports',
    sportsDesc: 'Matches and results',
    editorial: 'More than just watching.',
    editorialDesc: 'Your space to enjoy the content you love, all in one place.',
    home: 'Home',
    account: 'Account',
    admin: 'Admin'
  }
};

function applyHomeLanguage(lang) {
  const t = homeTranslations[lang] || homeTranslations.ar;

  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  const setText = (selector, value) => {
    const el = document.querySelector(selector);
    if (el) el.textContent = value;
  };

  setText('.home-intro h1', t.welcome + ' HOUSSNI ONE');
  setText('.home-intro-content > p', t.intro);
  setText('.home-main-btn', t.movies);
  setText('.home-secondary-btn', t.live);
  setText('.home-search-area .home-section-label > span', t.discover);
  setText('#searchBtn', t.searchBtn);
  setText('.home-heading .home-overline', t.browse);
  setText('.home-heading h2', t.world);
  setText('.home-live .home-category-title', t.liveTitle);
  setText('.home-live small', t.liveDesc);
  setText('.home-movies .home-category-title', t.moviesTitle);
  setText('.home-movies small', t.moviesDesc);
  setText('.home-series .home-category-title', t.seriesTitle);
  setText('.home-series small', t.seriesDesc);
  setText('.home-sports .home-category-title', t.sportsTitle);
  setText('.home-sports small', t.sportsDesc);
  setText('.home-editorial h2', t.editorial);
  setText('.home-editorial p', t.editorialDesc);

  const search = document.getElementById('globalSearch');
  if (search) search.placeholder = t.search;

  const nav = document.querySelectorAll('.bottom-nav .nav-item small');
  if (nav[0]) nav[0].textContent = t.home;
  if (nav[1]) nav[1].textContent = t.account;
  if (nav[2]) nav[2].textContent = t.admin;
}

if (languageSelect) {
  const savedLanguage = localStorage.getItem('houssniLanguage') || 'ar';
  languageSelect.value = savedLanguage;
  applyHomeLanguage(savedLanguage);

  languageSelect.addEventListener('change', () => {
    localStorage.setItem('houssniLanguage', languageSelect.value);
    applyHomeLanguage(languageSelect.value);
  });
}
