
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
    class="internal-play-btn"
    data-stream-id="${escapeHTML(String(streamId))}"
    data-extension="${escapeHTML(String(extension))}"
    data-content-type="${isLive ? 'live' : 'movie'}"
    data-title="${name}"
  >▶ مشاهدة الآن</button>
` : ''}
      </div>
    `;
  }).join('');

  container.querySelectorAll('.internal-play-btn').forEach(button => {
  button.addEventListener('click', async () => {
    const streamId = button.dataset.streamId;
    const extension = button.dataset.extension;
    const contentType = button.dataset.contentType;
    const title = button.dataset.title;

    button.disabled = true;
    button.textContent = 'جاري التحضير...';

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

      const video = document.getElementById('internalVideo');
      const playerTitle = document.getElementById('playerTitle');

      if (!video || !playerTitle) {
        note('المشغل غير موجود.');
        return;
      }

      playerTitle.textContent = title;

video.pause();

if (video.hlsInstance) {
  video.hlsInstance.destroy();
  video.hlsInstance = null;
}
      if (video.mpegtsPlayer) {
  video.mpegtsPlayer.destroy();
  video.mpegtsPlayer = null;
      }

show('playerScreen');
if (
  (extension === 'ts' || result.url.includes('.ts')) &&
  window.mpegts &&
  mpegts.isSupported()
) {
  console.log('MPEGTS supported:', mpegts.isSupported());
console.log('Stream URL:', result.url);
  const player = mpegts.createPlayer({
    type: 'mpegts',
    url: result.url,
    isLive: contentType === 'live'
  });

  video.mpegtsPlayer = player;
  player.attachMediaElement(video);
  player.load();
player.on(mpegts.Events.ERROR, (type, detail, info) => {
  console.error('MPEGTS ERROR:', type, detail, info);
  note('خطأ في تشغيل القناة: ' + detail);
});
  
  player.play().catch(() => {
    note('اضغط على زر التشغيل داخل المشغل.');
  });

} else
      
if (result.url.includes('.m3u8') && window.Hls && Hls.isSupported()) {
  const hls = new Hls();
  video.hlsInstance = hls;

  hls.loadSource(result.url);
  hls.attachMedia(video);

  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    video.play().catch(() => {
      note('اضغط على زر التشغيل داخل المشغل.');
    });
  });

  hls.on(Hls.Events.ERROR, (event, data) => {
    if (data.fatal) {
      note('تعذر تشغيل البث. تحقق من صيغة الرابط.');
    }
  });

} else {
  video.src = result.url;
  video.load();

  video.play().catch(() => {
    note('اضغط على زر التشغيل داخل المشغل.');
  });
}

    } catch (error) {
      note('وقع خطأ أثناء التشغيل.');
    } finally {
      button.disabled = false;
      button.textContent = '▶ مشاهدة الآن';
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
      await loadXtreamList('live', 'sportsChannels');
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
