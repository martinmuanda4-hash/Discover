/* Discover Guide : agent de conseil.
   v0 = moteur local à règles, qui ne recommande QUE des lieux de la base.
   Plus tard : remplacer ask() par un appel à une route serveur (/api/guide) branchée sur une API IA
   avec les mêmes « outils » (search_places, get_place, estimate_budget). */
(function () {
  'use strict';
  const D = (window.Discover = window.Discover || {});
  const norm = D.norm;

  const VIBE_KEYS = {
    Chill: ['chill', 'detendu', 'tranquille', 'relax'],
    Calme: ['calme', 'paisible', 'silencieux'],
    Romantique: ['romantique', 'amoureux', 'en couple', 'rencard'],
    Chic: ['chic', 'classe', 'elegant'],
    Festive: ['festive', 'fete', 'danser', 'musique', 'anime'],
    Familiale: ['famille', 'familiale', 'enfants'],
    Business: ['business', 'travail', 'reunion', 'professionnel']
  };
  const TYPE_KEYS = {
    Restaurant: ['restaurant', 'manger', 'diner', 'dejeuner', 'resto'],
    Bar: [' bar', 'boire', 'verre'],
    Lounge: ['lounge'],
    'Café': ['cafe'],
    'Boîte': ['boite', 'club']
  };

  D.guide = {};

  D.guide.greeting = () => ({
    text: 'Bonjour ! Je suis ton guide Discover. Dis-moi ton budget par personne, la commune et l’ambiance que tu veux, je te propose des lieux de la base.',
    places: [],
    chips: ['On est 4, Limete, 15 $ chacun, ambiance chill', 'Un endroit calme pas cher', 'Prépare ma soirée']
  });

  function parse(t) {
    const q = { vibes: [] };
    let m = t.match(/(\d+)\s*(?:\$|usd|dollars?)/);
    if (m) q.budget = +m[1];
    m = t.match(/on est (\d+)/) || t.match(/nous sommes (\d+)/) || t.match(/(\d+)\s*(?:personnes?|pers\b|amis|ami\b|copains)/);
    if (m) q.people = +m[1];
    q.commune = D.COMMUNES.find((c) => t.includes(norm(c)));
    Object.keys(VIBE_KEYS).forEach((v) => {
      if (VIBE_KEYS[v].some((k) => t.includes(k))) q.vibes.push(v);
    });
    const padded = ' ' + t;
    Object.keys(TYPE_KEYS).forEach((ty) => {
      if (!q.type && TYPE_KEYS[ty].some((k) => padded.includes(k))) q.type = ty;
    });
    q.plan = /soiree|programme|apero|prepare/.test(t);
    q.cheaper = /moins cher|pas cher|petit budget|economique|bon marche/.test(t);
    q.other = /autre commune|ailleurs|autre quartier/.test(t);
    q.hello = /^(bonjour|salut|hello|bonsoir|coucou)\b/.test(t);
    return q;
  }

  function scoreOf(p, ctx) {
    let s = 0;
    if (ctx.commune && p.commune === ctx.commune) s += 3;
    (ctx.vibes || []).forEach((v) => { if (p.vibes.includes(v)) s += 2; });
    if (ctx.type && p.type === ctx.type) s += 1.5;
    if (D.status(p).ok) s += 1;
    if (ctx.budget != null) s += p.priceMax <= ctx.budget ? 1 : 0.5;
    return s;
  }

  function reasonOf(p, ctx, prefix) {
    const bits = [];
    if (ctx.commune) bits.push(p.commune === ctx.commune ? `à ${p.commune}` : p.commune);
    const matched = (ctx.vibes || []).filter((v) => p.vibes.includes(v));
    if (matched.length) bits.push('ambiance ' + matched.join(' / ').toLowerCase());
    else bits.push(p.vibes.join(' / ').toLowerCase());
    if (ctx.budget != null) bits.push(`à partir de ${p.priceMin} $`);
    if (ctx.people) bits.push(`groupe de ${ctx.people} : ${p.priceMin * ctx.people}–${p.priceMax * ctx.people} $`);
    bits.push(p.reservation === 'libre' ? 'sans réservation' : p.reservation === 'obligatoire' ? 'réservation obligatoire' : 'réservation conseillée');
    const line = bits.join(' · ');
    return (prefix ? prefix + ' · ' : '') + line.charAt(0).toUpperCase() + line.slice(1);
  }

  const CHIPS = ['Prépare ma soirée', 'Moins cher', 'Autre commune'];

  function search(ctx) {
    const pool = D.PLACES.filter((p) => !(ctx.exclude || []).includes(p.commune));
    let list = pool.filter((p) => ctx.budget == null || p.priceMin <= ctx.budget);
    const notes = [];
    if (!list.length) {
      list = pool.slice().sort((a, b) => a.priceMin - b.priceMin).slice(0, 2);
      notes.push(`Rien à ${ctx.budget} $ ou moins dans la base pour l’instant. Voici les lieux les moins chers.`);
    }
    if (ctx.commune && !D.PLACES.some((p) => p.commune === ctx.commune)) {
      notes.push(`Je n’ai pas encore de lieu à ${ctx.commune} dans la base. Voici ce qui s’en rapproche par budget et ambiance.`);
    }
    list = list.map((p) => ({ p, s: scoreOf(p, ctx) })).sort((a, b) => b.s - a.s).slice(0, 3);
    if (!list.length) {
      return { text: 'Je ne trouve rien avec ces critères. Essaie un autre budget ou une autre commune.', places: [], chips: CHIPS };
    }
    const n = list.length;
    let text = `Voici ${n} idée${n > 1 ? 's' : ''}`;
    if (ctx.budget != null) text += ` autour de ${ctx.budget} $ par personne`;
    if (ctx.commune) text += `, en priorité à ${ctx.commune}`;
    text += ' :';
    const stale = list.filter((x) => !D.status(x.p).ok).map((x) => x.p.name);
    if (stale.length) text = `Attention : le prix de ${stale.join(' et ')} est à confirmer (dernier contrôle trop ancien). ` + text;
    if (notes.length) text = notes.join(' ') + ' ' + text;
    return {
      text,
      places: list.map((x) => ({ id: x.p.id, reason: reasonOf(x.p, ctx) })),
      chips: CHIPS
    };
  }

  function plan(ctx) {
    const pool = D.PLACES.filter((p) => !(ctx.exclude || []).includes(p.commune));
    const best = (fn) => pool.filter(fn).map((p) => ({ p, s: scoreOf(p, ctx) })).sort((a, b) => b.s - a.s)[0];
    const apero = best((p) => ['Bar', 'Lounge', 'Café', 'Boîte'].includes(p.type));
    const diner = best((p) => p.type === 'Restaurant');
    if (!apero || !diner) {
      return { text: 'Il me manque un restaurant ou un bar dans la base pour composer une soirée complète.', places: [], chips: CHIPS };
    }
    const min = apero.p.priceMin + diner.p.priceMin;
    const max = apero.p.priceMax + diner.p.priceMax;
    let text = `Programme proposé. Apéro : ${apero.p.name}. Dîner : ${diner.p.name}. Budget estimé : ${min}–${max} $ par personne`;
    if (ctx.people) text += ` (${min * ctx.people}–${max * ctx.people} $ pour ${ctx.people})`;
    text += '.';
    if (ctx.budget != null && min > ctx.budget) text += ` Cela dépasse un peu ton budget de ${ctx.budget} $ : tu peux ne garder qu’une étape.`;
    return {
      text,
      places: [
        { id: apero.p.id, reason: reasonOf(apero.p, ctx, 'Apéro') },
        { id: diner.p.id, reason: reasonOf(diner.p, ctx, 'Dîner') }
      ],
      chips: ['Moins cher', 'Autre commune']
    };
  }

  /* ask(texte, contexteprécédent) -> { ctx, reply } */
  D.guide.ask = (text, prev) => {
    const t = norm(text);
    const q = parse(t);
    const ctx = Object.assign({}, prev);
    if (q.budget != null) ctx.budget = q.budget;
    if (q.people) ctx.people = q.people;
    if (q.commune) { ctx.commune = q.commune; ctx.exclude = []; }
    if (q.vibes.length) ctx.vibes = q.vibes;
    if (q.type) ctx.type = q.type;
    if (q.cheaper) ctx.budget = Math.max(5, (ctx.budget != null ? ctx.budget : 20) - 5);
    if (q.other && ctx.commune) { ctx.exclude = (ctx.exclude || []).concat(ctx.commune); ctx.commune = null; }

    const hasInfo = q.budget != null || q.commune || q.vibes.length || q.type || q.cheaper || q.other || q.plan;
    if (!hasInfo) {
      return {
        ctx,
        reply: {
          text: q.hello
            ? 'Bonjour ! Dis-moi ton budget par personne, la commune et l’ambiance.'
            : 'Dis-m’en un peu plus : ton budget par personne, la commune et l’ambiance (chill, romantique, famille…) ?',
          places: [],
          chips: ['On est 4, Limete, 15 $ chacun, ambiance chill', 'Un endroit calme pas cher']
        }
      };
    }
    return { ctx, reply: q.plan ? plan(ctx) : search(ctx) };
  };
})();
