/* Icônes en traits, logo et vignettes illustrées (en attendant les vraies photos). */
(function () {
  'use strict';
  const D = (window.Discover = window.Discover || {});

  const P = {
    bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.2 4.5 4.5 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    heartFill: '<path fill="currentColor" d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.2 4.5 4.5 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chat: '<path d="M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7z"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    nav: '<path d="M3 11l18-8-8 18-2-8z"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    wave: '<path d="M3 9c3-4 6-4 9 0s6 4 9 0"/><path d="M3 15c3-4 6-4 9 0s6 4 9 0"/>',
    diamond: '<path d="M12 3l7 9-7 9-7-9z"/>',
    family: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c2.5 0 4 1.5 4 4"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    locate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'
  };

  D.icon = (name, size, sw) =>
    `<svg width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  /* Logo : un pin (le lieu) et une étoile à quatre branches (la découverte). */
  D.logoMark = (size) => {
    const s = size || 28;
    return `<svg width="${s}" height="${Math.round(s * 1.08)}" viewBox="0 0 120 130" aria-hidden="true"><path d="M60 112C60 112 22 76 22 48a38 38 0 0 1 76 0c0 28-38 64-38 64z" fill="#6B3FA0"/><path d="M60 27Q61.6 46.4 81 48Q61.6 49.6 60 69Q58.4 49.6 39 48Q58.4 46.4 60 27Z" fill="#E3A93B"/></svg>`;
  };

  const SCHEMES = [
    { bg: '#E3D8F2', sun: '#F2C66D', far: '#B9A2DB', near: '#7F5FB5' },
    { bg: '#F1E4D2', sun: '#FBF4E6', far: '#D9BE97', near: '#B08F5E' },
    { bg: '#DCE8E0', sun: '#F2C66D', far: '#9FC2AE', near: '#5E9A80' },
    { bg: '#F2DCE3', sun: '#FBF4E6', far: '#DDA5B8', near: '#B8627F' }
  ];
  D.scene = (i) => {
    const c = SCHEMES[(i || 0) % SCHEMES.length];
    const sunX = i % 2 ? 64 : 180;
    return `<svg class="scene" viewBox="0 0 240 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="240" height="140" fill="${c.bg}"/><circle cx="${sunX}" cy="40" r="19" fill="${c.sun}"/><path d="M0 140V92c40-30 80-30 120-8s80 22 120-6v62z" fill="${c.far}"/><path d="M0 140v-22c50-20 100-18 150-2s60 6 90-4v28z" fill="${c.near}"/></svg>`;
  };
})();
