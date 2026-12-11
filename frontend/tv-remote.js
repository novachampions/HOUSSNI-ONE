(function () {
  'use strict';

  const selector = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    '[role="button"]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  function visible(el) {
    if (!el || !el.isConnected) return false;
    const style = getComputedStyle(el);
    return el.getClientRects().length > 0 &&
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      el.getAttribute('aria-hidden') !== 'true';
  }

  function items() {
    return [...document.querySelectorAll(selector)]
      .filter(visible);
  }

  function activeScreen() {
    return document.querySelector('.screen.active') ||
      document.querySelector('main') ||
      document.body;
  }

  function focusFirst() {
    const screen = activeScreen();
    const list = items().filter(el =>
      screen.contains(el) ||
      el.closest('.topbar,.bottom-nav')
    );

    const target =
      list.find(el => el.closest('.topbar')) ||
      list.find(el => el.closest('.bottom-nav')) ||
      list[0];

    if (target) target.focus();
  }



function move(direction) {
  const current = document.activeElement;

  if (!current || current === document.body || !visible(current)) {
    focusFirst();
    return;
  }

  const screen = activeScreen();

  const candidates = items().filter(el =>
    el !== current &&
    (
      screen.contains(el) ||
      el.closest('.topbar') ||
      el.closest('.bottom-nav')
    )
  );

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

    if (primary <= 3) continue;

    const ratio = secondary / primary;

    if (ratio > 1.5) continue;

    const score = primary + secondary * 1.5;

    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  if (best) {
    best.focus();
    best.scrollIntoView({
      block: 'nearest',
      inline: 'nearest'
    });
  }
}

  function activate() {
    const el = document.activeElement;
    if (!el || !visible(el)) return;

    if (el.tagName === 'INPUT') {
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

    if (details && getComputedStyle(details).display !== 'none') {
      document.getElementById('backToSeries')?.click();
      return true;
    }

    const home = document.getElementById('homeScreen');

    if (home && !home.classList.contains('active')) {
      document.getElementById('homeLink')?.click();
      return true;
    }

    return false;
  }

  document.addEventListener('keydown', function (e) {
    const key = e.key;
    const tag = document.activeElement?.tagName;

    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (key === 'Escape' || key === 'BrowserBack') {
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

    if (directions[key]) {
      e.preventDefault();
      move(directions[key]);
      return;
    }

    if (
      key === 'Enter' ||
      key === 'NumpadEnter' ||
      key === ' '
    ) {
      e.preventDefault();
      activate();
      return;
    }

    if (
      key === 'Escape' ||
      key === 'Backspace' ||
      key === 'BrowserBack' ||
      key === 'GoBack'
    ) {
      if (goBack()) e.preventDefault();
    }
  });

  document.addEventListener('focusin', function (e) {
    if (visible(e.target)) {
      e.target.scrollIntoView({
        block: 'nearest',
        inline: 'nearest'
      });
    }
  });

  document.addEventListener('click', function (e) {
    const el = e.target.closest(selector);
    if (el && visible(el)) el.focus();
  });

  window.addEventListener('load', function () {
    setTimeout(focusFirst, 1200);
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      setTimeout(focusFirst, 300);
    }
  });
})();
