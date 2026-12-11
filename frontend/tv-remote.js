
(function () {
  'use strict';

  const SELECTOR = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    '[role="button"]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  let focusTimer = null;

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

  function getItems(root) {
    if (!root) return [];

    return [...root.querySelectorAll(SELECTOR)]
      .filter(visible);
  }

  function firstMatching(root, selectors) {
    for (const selector of selectors) {
      const found = root.querySelector(selector);
      if (visible(found)) return found;
    }
    return null;
  }

  function preferredItem(screen) {
    const id = screen.id;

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
        '#seriesDetails #backToSeries',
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

    return firstMatching(
      screen,
      priorities[id] || [SELECTOR]
    );
  }

  function focusFirst() {
    const screen = activeScreen();

    if (screen) {
      const target = preferredItem(screen);
      const fallback = getItems(screen)[0];

      if (target || fallback) {
        (target || fallback).focus();
        return;
      }
    }

    const topbar = document.querySelector('.topbar');
    const bottom = document.querySelector('.bottom-nav');

    const target =
      getItems(topbar)[0] ||
      getItems(bottom)[0];

    if (target) target.focus();
  }

  function scheduleFocus() {
    clearTimeout(focusTimer);

    focusTimer = setTimeout(() => {
      const screen = activeScreen();
      const current = document.activeElement;

      if (
        !screen ||
        !screen.contains(current) ||
        !visible(current)
      ) {
        focusFirst();
      }
    }, 150);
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

    if (
      current.tagName === 'INPUT' ||
      current.tagName === 'SELECT' ||
      current.tagName === 'TEXTAREA'
    ) {
      return;
    }

    const candidates = getItems(screen)
      .filter(el => el !== current);

    const a = current.getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;

    let best = null;
    let bestScore = Infinity;

    for (const el of candidates) {
      const b = el.getBoundingClientRect();

      const bx = b.left + b.width / 2;
      const by = b.top + b.height / 2;

      const dx = bx - ax;
      const dy = by - ay;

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

      if (primary <= 2) continue;

      const ratio = secondary / primary;

      if (ratio > 2) continue;

      const score = primary + secondary * 1.8;

      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (best) {
      best.focus();

      best.scrollIntoView({
        behavior: 'instant',
        block: 'nearest',
        inline: 'nearest'
      });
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

    el.click();
  }

  function goBack() {
    const details = document.getElementById('seriesDetails');

    if (
      details &&
      getComputedStyle(details).display !== 'none'
    ) {
      document.getElementById('backToSeries')?.click();
      scheduleFocus();
      return true;
    }

    const home = document.getElementById('homeScreen');

    if (home && !home.classList.contains('active')) {
      document.getElementById('homeLink')?.click();
      scheduleFocus();
      return true;
    }

    return false;
  }

  document.addEventListener('keydown', function (e) {
    const key = e.key;
    const code = e.keyCode;
    const tag = document.activeElement?.tagName;

    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (
        key === 'Escape' ||
        key === 'BrowserBack' ||
        code === 4
      ) {
        document.activeElement.blur();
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
    const el = e.target.closest(SELECTOR);

    if (
      el &&
      visible(el) &&
      activeScreen()?.contains(el)
    ) {
      el.focus();
    }

    scheduleFocus();
  });

  const observer = new MutationObserver(() => {
    const screen = activeScreen();
    const current = document.activeElement;

    if (
      screen &&
      (!screen.contains(current) || !visible(current))
    ) {
      scheduleFocus();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  window.addEventListener('load', scheduleFocus);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) scheduleFocus();
  });

  scheduleFocus();
})();
        
