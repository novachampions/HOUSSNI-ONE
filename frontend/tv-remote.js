
(function () {
  'use strict';

  const SELECTOR = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[role="button"]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  const REGION_SELECTORS = [
    '#freeIptvNav',
    '#freeIptvGrid',
    '#freeIptvPlayer',
    '#liveCategories',
    '#liveChannels',
    '#movieCategories',
    '#filmsList',
    '#seriesHome',
    '#seriesDetails',
    '#seriesList',
    '#seriesEpisodes',
    '.sport-navigation',
    '.sport-view'
  ];

  let focusTimer = null;
  let lastMoveAt = 0;

  function activeScreen() {
    return document.querySelector('.screen.active');
  }

  function visible(el) {
    if (!el || !el.isConnected) return false;
    if (el.disabled || el.hidden) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;

    const style = getComputedStyle(el);

    return (
      el.getClientRects().length > 0 &&
      style.display !== 'none' &&
      style.visibility !== 'hidden'
    );
  }

  function items(root) {
    if (!root) return [];

    return Array.from(root.querySelectorAll(SELECTOR))
      .filter(visible);
  }

  function firstVisible(root, selectors) {
    if (!root) return null;

    for (const selector of selectors) {
      const found = root.querySelector(selector);

      if (visible(found)) return found;
    }

    return null;
  }

  function preferredItem(screen) {
    const priorities = {
      homeScreen: [
        '.home-category-card',
        '.home-intro-actions button'
      ],

      freeIptvScreen: [
        '.iptv-nav-item',
        '.free-iptv-channel',
        '#freeIptvSearch',
        '#freeIptvVideoContainer button'
      ],

      liveScreen: [
        '#liveCategories button',
        '#liveChannels button'
      ],

      filmsScreen: [
        '#movieCategories button',
        '#filmsList button',
        '#filmsList a'
      ],

      seriesScreen: [
        '#backToSeries',
        '#seriesList button',
        '#seriesList a',
        '#seriesEpisodes button'
      ],

      sportsScreen: [
        '.sport-navigation button',
        '.sport-view button',
        '.sport-view input',
        '.sport-view select'
      ],

      accountScreen: [
        'button',
        'input',
        'a[href]'
      ],

      authScreen: [
        'input',
        'button'
      ]
    };

    return firstVisible(
      screen,
      priorities[screen.id] || [SELECTOR]
    );
  }

  function focusFirst() {
    const screen = activeScreen();

    if (screen) {
      const target =
        preferredItem(screen) ||
        items(screen)[0];

      if (target) {
        target.focus();
        return;
      }
    }

    const topbar = document.querySelector('.topbar');
    const bottom = document.querySelector('.bottom-nav');

    const target =
      items(topbar)[0] ||
      items(bottom)[0];

    if (target) target.focus();
  }

  function scheduleFocus() {
    clearTimeout(focusTimer);

    focusTimer = setTimeout(function () {
      requestAnimationFrame(function () {
        const screen = activeScreen();
        const current = document.activeElement;

        if (
          !screen ||
          !screen.contains(current) ||
          !visible(current)
        ) {
          focusFirst();
        }
      });
    }, 180);
  }

  function getRegion(el, screen) {
    if (!el || !screen) return null;

    for (const selector of REGION_SELECTORS) {
      const region = el.closest(selector);

      if (region && screen.contains(region) && visible(region)) {
        return region;
      }
    }

    return null;
  }

  function center(el) {
    const rect = el.getBoundingClientRect();

    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
  }

  function findCandidate(current, candidates, direction) {
    const a = center(current);
    let best = null;
    let bestScore = Infinity;

    for (const el of candidates) {
      if (el === current) continue;

      const b = center(el);
      const dx = b.x - a.x;
      const dy = b.y - a.y;

      let primary;
      let secondary;

      if (direction === 'left') {
        primary = -dx;
        secondary = Math.abs(dy);
      } else if (direction === 'right') {
        primary = dx;
        secondary = Math.abs(dy);
      } else if (direction === 'up') {
        primary = -dy;
        secondary = Math.abs(dx);
      } else {
        primary = dy;
        secondary = Math.abs(dx);
      }

      if (primary <= 3) continue;

      const score = primary + secondary * 1.65;

      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    return best;
  }

  function move(direction) {
    const screen = activeScreen();
    const current = document.activeElement;

    if (!screen) return;

    if (
      !current ||
      current === document.body ||
      !screen.contains(current) ||
      !visible(current)
    ) {
      focusFirst();
      return;
    }

    const tag = current.tagName;

    // Let text fields and dropdowns handle their own arrow keys.
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT'
    ) {
      return;
    }

    const all = items(screen);

    if (!all.length) return;

    const region = getRegion(current, screen);

    // First search inside the current region.
    let candidates = region
      ? all.filter(function (el) {
          return region.contains(el);
        })
      : all;

    let best = findCandidate(current, candidates, direction);

    // If there is no valid move in this region,
    // allow movement to another visible region.
    if (!best && region) {
      candidates = all.filter(function (el) {
        return !region.contains(el);
      });

      best = findCandidate(current, candidates, direction);
    }

    if (!best) return;

    best.focus();

    try {
      best.scrollIntoView({
        behavior: 'auto',
        block: 'nearest',
        inline: 'nearest'
      });
    } catch (error) {
      best.scrollIntoView(false);
    }
  }

  function activate() {
    const el = document.activeElement;

    if (!visible(el)) {
      focusFirst();
      return;
    }

    if (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA'
    ) {
      el.focus();
      return;
    }

    if (el.tagName === 'SELECT') {
      el.focus();
      el.click();
      return;
    }

    if (typeof el.click === 'function') {
      el.click();
    }
  }

  function goBack() {
      const categoryBackButtons = [
    'liveCategoriesBack',
    'movieCategoriesBack',
    'seriesCategoriesBack'
  ];

  for (const id of categoryBackButtons) {
    const button = document.getElementById(id);

    if (button && visible(button)) {
      button.click();
      scheduleFocus();
      return true;
    }
  }
    const details = document.getElementById('seriesDetails');

    if (details && visible(details)) {
      const back = document.getElementById('backToSeries');

      if (back && visible(back)) {
        back.click();
        scheduleFocus();
        return true;
      }
    }

    const home = document.getElementById('homeScreen');

    if (home && !home.classList.contains('active')) {
      const link = document.getElementById('homeLink');

      if (link) {
        link.click();
        scheduleFocus();
        return true;
      }
    }

    return false;
  }

  document.addEventListener('keydown', function (e) {
    const key = e.key;
    const code = e.keyCode;
    const current = document.activeElement;
    const tag = current?.tagName;

    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (
        key === 'Escape' ||
        key === 'BrowserBack' ||
        code === 4
      ) {
        current.blur();
        e.preventDefault();
      }

      return;
    }

    // Native dropdown navigation must remain available.
    if (tag === 'SELECT') {
      if (
        key === 'Escape' ||
        key === 'BrowserBack' ||
        code === 4
      ) {
        current.blur();
        e.preventDefault();
      }

      return;
    }

    const directions = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down'
    };

    const direction = directions[key];

    if (direction) {
  e.preventDefault();

  const now = Date.now();

  if (e.repeat && now - lastMoveAt < 140) {
    return;
  }

  lastMoveAt = now;
  move(direction);
  return;
}

    if (
      key === 'Enter' ||
      key === 'NumpadEnter' ||
      key === ' ' ||
      key === 'Select' ||
      key === 'DPAD_CENTER' ||
      code === 23 ||
      code === 66
    ) {
      e.preventDefault();
      activate();
      return;
    }

    if (
      key === 'Escape' ||
      key === 'Backspace' ||
      key === 'BrowserBack' ||
      key === 'GoBack' ||
      code === 4
    ) {
      if (goBack()) {
        e.preventDefault();
      }
    }
  }, true);

  document.addEventListener('click', function (e) {
    const target = e.target;

    if (target && target.nodeType === 1) {
      const el = target.closest(SELECTOR);

      if (
        el &&
        visible(el) &&
        activeScreen()?.contains(el)
      ) {
        el.focus();
      }
    }

    scheduleFocus();
  });

  const observer = new MutationObserver(function () {
    const screen = activeScreen();
    const current = document.activeElement;

    if (
      screen &&
      (
        !screen.contains(current) ||
        !visible(current)
      )
    ) {
      scheduleFocus();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      'class',
      'style',
      'hidden',
      'disabled',
      'aria-hidden'
    ]
  });

  window.addEventListener('load', scheduleFocus);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) scheduleFocus();
  });

  scheduleFocus();
})();
