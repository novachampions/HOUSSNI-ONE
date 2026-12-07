(function () {
  'use strict';

  const selector = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function visible(el) {
    return !!(
      el &&
      el.getClientRects().length &&
      getComputedStyle(el).visibility !== 'hidden' &&
      el.offsetParent !== null
    );
  }

  function items() {
    return Array.from(document.querySelectorAll(selector)).filter(visible);
  }

  function focusFirst() {
    const screen = document.querySelector('.screen.active');
    const list = items().filter(el =>
      !screen || screen.contains(el) || el.closest('.topbar,.bottom-nav')
    );

    const target =
      list.find(el => el.closest('.bottom-nav')) ||
      list.find(el => el.closest('.topbar')) ||
      list[0];

    if (target) target.focus();
  }

  function move(direction) {
    const current = document.activeElement;

    if (!current || current === document.body || !visible(current)) {
      focusFirst();
      return;
    }

    const candidates = items().filter(el => el !== current);
    const a = current.getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;

    let best = null;
    let bestScore = Infinity;

    candidates.forEach(el => {
      const b = el.getBoundingClientRect();
      const dx = b.left + b.width / 2 - ax;
      const dy = b.top + b.height / 2 - ay;

      const primary =
        direction === 'left' ? -dx :
        direction === 'right' ? dx :
        direction === 'up' ? -dy : dy;

      const secondary =
        direction === 'left' || direction === 'right'
          ? Math.abs(dy)
          : Math.abs(dx);

      if (primary <= 4) return;

      const score = primary + secondary * 2.2;

      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    });

    if (best) {
      best.focus();
      best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  document.addEventListener('keydown', function (e) {
    const key = e.key;

    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)
    ) {
      if (document.activeElement &&
          /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;

      e.preventDefault();
      move(key.replace('Arrow', '').toLowerCase());
      return;
    }

    if (key === 'Escape' || key === 'Backspace' || key === 'BrowserBack') {
      const details = document.getElementById('seriesDetails');

      if (details && details.style.display !== 'none') {
        document.getElementById('backToSeries')?.click();
        e.preventDefault();
        return;
      }

      const home = document.getElementById('homeScreen');

      if (home && !home.classList.contains('active')) {
        document.getElementById('homeLink')?.click();
        e.preventDefault();
      }
    }
  });

  window.addEventListener('load', function () {
    setTimeout(focusFirst, 900);
  });

  document.addEventListener('click', function (e) {
    const el = e.target.closest('button,a,input,select,[tabindex]');
    if (el && visible(el)) el.focus();
  });
})();
