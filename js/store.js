/* Stockage local (favoris, préférences). try/catch : certains navigateurs bloquent le stockage. */
(function () {
  'use strict';
  const D = (window.Discover = window.Discover || {});
  const mem = {};

  function read(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) {
      return key in mem ? mem[key] : fallback;
    }
  }
  function write(key, value) {
    mem[key] = value;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* stockage indisponible : on garde la valeur en mémoire */
    }
  }

  let favs = read('discover:favs', []);
  D.favs = {
    has: (id) => favs.includes(id),
    all: () => favs.slice(),
    toggle(id) {
      favs = favs.includes(id) ? favs.filter((x) => x !== id) : favs.concat(id);
      write('discover:favs', favs);
      return favs.includes(id);
    }
  };

  let prefs = read('discover:prefs', { budget: null, commune: null });
  D.prefs = {
    get: () => prefs,
    set(patch) {
      prefs = Object.assign({}, prefs, patch);
      write('discover:prefs', prefs);
    }
  };
})();
