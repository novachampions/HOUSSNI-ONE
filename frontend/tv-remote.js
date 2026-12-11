
(function () {
  'use strict';

  const FOCUSABLE = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[role="button"]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  const REGIONS = [
    '#freeIptvNav',
    '.iptv-channel-area',
    '#freeIptvPlayer',
    '#liveCategories',
    '#liveChannels',
    '#movieCategories',
    '#filmsList',
    '#seriesDetails',
    '#seriesHome',
    '.sport-navigation',
    '.sport-view'
  ];

  let focusTimer = null;
  let lastMoveAt = 0;

  function activeScreen() {
    return document.querySelector('.screen.active');
  }

  function visible(el) {
    if (!el || !el.isConnected || el.disabled || el.hidden) {
      return false;
    }

    let node = el;

    while (node && node !== document.body) {
      if (node.hidden || node.getAttribute('aria-hidden') === 'true') {
        return false;
      }

      const style = getComputedStyle(node);

      if (
        style.display === 'none' ||
        style.visibility === 'hidden'
      ) {
        return false;
      }

      node = node.parentElement;
    }

    return el.getClientRects().length > 0;
  }

  function items(root) {
    if (!root) return [];

    return Array.from(root.querySelectorAll(FOCUSABLE))
      .filter(visible);
  }

  function first(root, selectors) {
    if (!root) return null;

    for (const selector of selectors) {
      const found = root.querySelector(selector);

      if (visible(found)) return found;
    }

    return items(root)[0] || null;
  }

  function focusFirst() {
    const screen = activeScreen();
    if (!screen) return;

    const priorities = {
      homeScreen: [
        '.home-category-card',
        '.home-intro-actions button',
        '#globalSearch'
      ],

      freeIptvScreen: [
        '.free-iptv-channel',
        '.iptv-nav-item',
        '#freeIptvSearch'
      ],

      liveScreen: [
        '#liveCategoriesBack',
        '#liveCategories button',
        '#liveChannels button'
      ],

      filmsScreen: [
        '#movieCategoriesBack',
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

    const selectors = priorities[screen.id] || [FOCUSABLE];
    const target = first(screen, selectors);

    if (target) {
      target.focus();
      scrollToElement(target);
    }
  }

  function scrollToElement(el) {
    if (!el || typeof el.scrollIntoView !== 'function') return;

    try {
      el.scrollIntoView({
        behavior: 'auto',
        block: 'nearest',
        inline: 'nearest'
      });
    } catch (error) {
      el.scrollIntoView(false);
    }
  }

  function scheduleFocus() {
    clearTimeout(focusTimer);

    focusTimer = setTimeout(function () {
      const screen = activeScreen();
      const current = document.activeElement;

      if (
        screen &&
        (
          !screen.contains(current) ||
          !visible(current)
        )
      ) {
        focusFirst();
      }
    }, 180);
  }

  function getRegion(el, screen) {
    if (!el || !screen) return null;

    const backIds = [
      'liveCategoriesBack',
      'movieCategoriesBack',
      'seriesCategoriesBack'
    ];

    if (backIds.includes(el.id)) {
      return { id: 'categoryBack', element: el };
    }

    for (const selector of REGIONS) {
      const region = el.closest(selector);

      if (
        region &&
        screen.contains(region) &&
        visible(region)
      ) {
        return {
          id: selector,
          element: region
        };
      }
    }

    return null;
  }

  function center(el) {
    const r = el.getBoundingClientRect();

    return {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2
    };
  }

  function findCandidate(current, candidates, direction) {
    const a = center(current);
    let best = null;
    let bestScore = Infinity;

    for (const el of candidates) {
      if (el === current || !visible(el)) continue;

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

      const score = primary + secondary * 1.5;

      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    return best;
  }

  function freeIptvTransition(region, direction, screen) {
    const nav = screen.querySelector('#freeIptvNav');
    const channels = screen.querySelector('.iptv-channel-area');
    const player = screen.querySelector('#freeIptvPlayer');

    if (!region) return null;

    if (region.id === '#freeIptvNav' && direction === 'right') {
      return first(channels, [
        '.free-iptv-channel',
        '#freeIptvSearch'
      ]);
    }

    if (region.id === '.iptv-channel-area') {
      if (direction === 'left') {
        return first(nav, ['.iptv-nav-item']);
      }

      if (direction === 'right') {
        return first(player, ['button', 'video']);
      }
    }

    if (region.id === '#freeIptvPlayer' && direction === 'left') {
      return first(channels, [
        '.free-iptv-channel',
        '#freeIptvSearch'
      ]);
    }

    return null;
  }

  function categoryTransition(current, region, direction, screen) {
    const backIds = {
      liveScreen: ['liveCategoriesBack', 'liveChannels'],
      filmsScreen: ['movieCategoriesBack', 'filmsList']
    };

    const config = backIds[screen.id];

    if (!config) return null;

    const back = document.getElementById(config[0]);
    const list = document.getElementById(config[1]);

    if (
      current.id === config[0] &&
      direction === 'down'
    ) {
      return first(list, ['button', 'a[href]']);
    }

    if (
      region &&
      region.element === list &&
      direction === 'up' &&
      back &&
      visible(back)
    ) {
      const candidates = items(list);
      const next = findCandidate(current, candidates, direction);

      if (!next) return back;
    }

    return null;
  }

  function sportTransition(region, direction, screen) {
    const nav = screen.querySelector('.sport-navigation');
    const views = Array.from(
      screen.querySelectorAll('.sport-view')
    ).filter(visible);

    if (!region) return null;

    if (
      region.id === '.sport-navigation' &&
      direction === 'down'
    ) {
      for (const view of views) {
        const target = first(view, [
          'button',
          'input',
          'select',
          'a[href]'
        ]);

        if (target) return target;
      }
    }

    if (
      region.id === '.sport-view' &&
      direction === 'up'
    ) {
      return first(nav, ['button']);
    }

    return null;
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

    // Keep native text and dropdown navigation.
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT'
    ) {
      return;
    }

    const region = getRegion(current, screen);

    // Search only inside the current region first.
    let candidates = region
      ? items(region.element)
      : items(screen);

    let target = findCandidate(
      current,
      candidates,
      direction
    );

    // Explicit transitions only.
    if (!target && screen.id === 'freeIptvScreen') {
      target = freeIptvTransition(
        region,
        direction,
        screen
      );
    }

    if (!target) {
      target = categoryTransition(
        current,
        region,
        direction,
        screen
      );
    }

    if (!target && screen.id === 'sportsScreen') {
      target = sportTransition(
        region,
        direction,
        screen
      );
    }

    // Never jump randomly to another section.
    if (!target || !visible(target)) return;

    target.focus();
    scrollToElement(target);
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
    const current = document.activeElement;
    const tag = current?.tagName;
    const key = e.key;
    const code = e.keyCode;

    // Back from an input closes its focus first.
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT'
    ) {
      if (
        key === 'Escape' ||
        key === 'BrowserBack' ||
        key === 'GoBack' ||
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

    const direction =
      directions[key] ||
      ({
        21: 'left',
        22: 'right',
        19: 'up',
        20: 'down'
      })[code];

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

    // OK is handled by app-phone.js.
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
      const control = target.closest(FOCUSABLE);

      if (
        control &&
        visible(control) &&
        activeScreen()?.contains(control)
      ) {
        control.focus();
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
