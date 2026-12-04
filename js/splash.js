/* Animation d'ouverture : ~3 s, on peut la passer d'un tap ou d'une touche. */
(function () {
  'use strict';
  const splash = document.getElementById('splash');
  if (!splash) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let done = false;

  function end() {
    if (done) return;
    done = true;
    splash.classList.add('leave');
    setTimeout(() => splash.remove(), 700);
  }

  splash.addEventListener('click', end);
  document.addEventListener('keydown', end, { once: true });
  setTimeout(end, reduce ? 900 : 3300);
})();
