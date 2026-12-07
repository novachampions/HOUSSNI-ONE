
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
      team.score ??
      match[side + '_score'] ??
      '-'
    );
  };

  const grouped = {};

  matches.forEach(match => {
    const league =
      match.league_name ||
      match.league?.name ||
      match.competition?.name ||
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

    document.getElementById('sportRefreshBtn')?.addEventListener('click', () => {
      loadSportFixtures(
        dateInput.value || getSportToday(),
        'sportFixturesList'
      );
    });
  }

  await loadSportLive();
      }
  
async function loadXtreamCategories(targetId, type) {
  const container = document.getElementById(targetId);
  if (!container) return;

  container.innerHTML = '<p>Chargement des catégories...</p>';

  const data = await xtreamRequest(type + '_categories');

  if (!Array.isArray(data) || data.length === 0) {
    container.innerHTML = '<p>Aucune catégorie disponible.</p>';
    return;
  }

  container.innerHTML = data.map(category => `
    <button class="cat" data-category-id="${escapeHTML(category.category_id)}">
      ${escapeHTML(category.category_name)}
    </button>
  `).join('');

  container.querySelectorAll('[data-category-id]').forEach(button => {
    button.addEventListener('click', () => {
      const action = type === 'movie' ? 'movies' : type;
      const target = type === 'live' ? 'liveChannels' :
                     type === 'movie' ? 'filmsList' : 'seriesList';

      loadXtreamList(action, target, button.dataset.categoryId);
    });
  });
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

  container.innerHTML = data.map(item => {
    const name = escapeHTML(
      item.name || item.stream_name || item.title || 'Sans titre'
    );

    const image = item.stream_icon ||
      item.stream_icon_url ||
      item.logo ||
      item.icon ||
      item.cover ||
      item.movie_image ||
      item.backdrop_path ||
      '';

    const isLive = action === 'live';
    const isMovie = action === 'movies';
    const streamId = item.stream_id;
    const extension = item.container_extension ||
      (isLive ? 'ts' : 'mp4');

    return `
      <div class="admin-section">
        ${image ? `
          <img
            src="${escapeHTML(image)}"
            alt="${name}"
            style="width:100%;height:110px;object-fit:contain;background:#171717;padding:8px;border-radius:12px"
            loading="lazy"
            referrerpolicy="no-referrer"
            onerror="this.onerror=null;this.style.display='none';this.parentElement.classList.add('no-image');"
          >
        ` : ''}
        <b>${name}</b>
        ${(isLive || isMovie) && streamId ? `
          <button
            type="button"
            class="vlc-play-btn"
            data-stream-id="${escapeHTML(String(streamId))}"
            data-extension="${escapeHTML(String(extension))}"
            data-content-type="${isLive ? 'live' : 'movie'}"
          >▶ مشاهدة على VLC</button>
        ` : ''}
      </div>
    `;
  }).join('');

  container.querySelectorAll('.vlc-play-btn').forEach(button => {
    button.addEventListener('click', async () => {
      const streamId = button.dataset.streamId;
      const extension = button.dataset.extension;
      const contentType = button.dataset.contentType;

      button.disabled = true;
      button.textContent = 'جاري فتح VLC...';

      try {
        const result = await xtreamRequest('play', null, {
          streamId,
          contentType,
          extension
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
        note('وقع خطأ أثناء فتح VLC.');
      } finally {
        button.disabled = false;
        button.textContent = '▶ مشاهدة على VLC';
      }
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

    currentUser = data.session?.user || null;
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

    currentRole = String(profile?.role || 'user').toLowerCase();

    if (noteEl) {
      noteEl.textContent =
        'Connecté : ' + currentUser.email +
        ' | Rôle : ' + currentRole;
    }

    if (adminNav) {
      adminNav.style.display = currentRole === 'admin' ? '' : 'none';
    }

  } catch (error) {
    console.error('Admin error:', error);
    note('Erreur de lecture du profil : ' + error.message);
  }
}

document.getElementById('openLogin').onclick = () => show('authScreen');

document.getElementById('homeLink').onclick = event => {
  event.preventDefault();
  show('homeScreen');
};

document.querySelectorAll('.nav-item[data-screen]').forEach(button => {
  button.onclick = () => show(button.dataset.screen);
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

    if (section === 'filmsScreen') {
  await loadXtreamCategories('movieCategories', 'movie');
    }

    if (section === 'seriesScreen') {
      await loadXtreamList('series', 'seriesList');
    }

    if (section === 'sportsScreen') {
  await loadSportCenter();
    }
  });
});


document.getElementById('adminNav').onclick = async () => {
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
  show('homeScreen');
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
    show('homeScreen');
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
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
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
