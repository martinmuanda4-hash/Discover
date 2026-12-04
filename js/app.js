/* Discover – application (routeur par hash, rendu en HTML, aucune dépendance). */
(function () {
  'use strict';
  const D = window.Discover;
  const ic = D.icon;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const PRESETS = [[0, 10, '≤ 10 $'], [10, 25, '10–25 $'], [25, 50, '25–50 $'], [50, 60, '50 $ +']];
  const PREF_BUDGET = [10, 20, 40, 50];
  const TABS = [
    ['home', '#/', 'compass', 'Découvrir'],
    ['map', '#/map', 'map', 'Carte'],
    ['guide', '#/guide', 'sparkle', 'Guide IA'],
    ['favorites', '#/favorites', 'heart', 'Favoris'],
    ['profile', '#/profile', 'user', 'Profil']
  ];

  const emptyFilters = () => ({ q: '', type: null, bmin: 0, bmax: 60, communes: [], vibes: [], access: null, noResa: false });
  const S = { f: emptyFilters(), sheet: false, sheetAnim: false, chat: [], ctx: null, mapSel: null, typing: false, curKey: null, prevKey: null, routeChanged: true };

  /* ---------- Filtres ---------- */
  function matches(p, f) {
    if (f.q) {
      const hay = D.norm([p.name, p.commune, p.type, p.vibes.join(' '), p.desc].join(' '));
      if (!D.norm(f.q).split(/\s+/).every((t) => hay.includes(t))) return false;
    }
    if (f.type && p.type !== f.type) return false;
    if (p.priceMax < f.bmin) return false;
    if (f.bmax < 60 && p.priceMin > f.bmax) return false;
    if (f.communes.length && !f.communes.includes(p.commune)) return false;
    if (f.vibes.length && !p.vibes.some((v) => f.vibes.includes(v))) return false;
    if (f.access && p.access !== f.access) return false;
    if (f.noResa && p.reservation !== 'libre') return false;
    return true;
  }
  const budgetOn = (f) => f.bmin > 0 || f.bmax < 60;
  const activeCount = (f) =>
    (f.q ? 1 : 0) + (f.type ? 1 : 0) + (budgetOn(f) ? 1 : 0) + f.communes.length + f.vibes.length + (f.access ? 1 : 0) + (f.noResa ? 1 : 0);
  const budgetLabel = (f) =>
    !budgetOn(f) ? 'Tous budgets' : f.bmax >= 60 ? `${f.bmin} $ et plus` : f.bmin === 0 ? `Jusqu’à ${f.bmax} $` : `${f.bmin} – ${f.bmax} $`;
  const plural = (n, a, b) => (n > 1 ? b : a);

  /* ---------- Briques d'interface ---------- */
  function statusBadge(p, inline) {
    const s = D.status(p);
    const cls = 'badge ' + (s.ok ? 'ok' : 'warn') + (inline ? ' inline' : '');
    return s.ok ? `<span class="${cls}">${ic('check', 12, 3)}Vérifié</span>` : `<span class="${cls}">À confirmer</span>`;
  }
  function favBtn(p, flat) {
    const on = D.favs.has(p.id);
    return `<button class="favbtn${on ? ' on' : ''}${flat ? ' flat' : ''}" data-act="fav" data-id="${p.id}" aria-pressed="${on}" aria-label="${on ? 'Retirer des favoris' : 'Ajouter aux favoris'}"><span>${ic(on ? 'heartFill' : 'heart', 18, 1.9)}</span></button>`;
  }
  const tag = (p) => `<span class="tag ${p.reservation}">${D.RESERVATION[p.reservation]}</span>`;

  function placeCard(p) {
    return `<article class="card">
      <div class="photo">${D.scene(p.scheme)}${statusBadge(p)}${favBtn(p)}</div>
      <div class="card-b">
        <h3><a class="stretch" href="#/place/${p.id}">${esc(p.name)}</a></h3>
        <p class="sub">${esc(p.commune)} · ${esc(p.type)}</p>
        <div class="card-f"><span class="price">${D.price(p)} <small>/ pers.</small></span>${tag(p)}</div>
      </div></article>`;
  }
  function placeRow(p) {
    return `<article class="row-card">
      <div class="thumb">${D.scene(p.scheme)}</div>
      <div class="info">
        <div class="line1"><h3><a class="stretch" href="#/place/${p.id}">${esc(p.name)}</a></h3>${favBtn(p, true)}</div>
        <p class="sub">${esc(p.commune)} · ${esc(p.type)} · ${D.price(p)}</p>
        <div class="mini">${statusBadge(p, true)}${tag(p)}</div>
      </div></article>`;
  }
  const emptyState = (extra) => `<div class="empty"><h3>Aucun lieu pour ces critères</h3><p>La base est en construction. Élargis ton budget ou retire un filtre.</p>${extra || '<button class="btn" data-act="reset">Réinitialiser les filtres</button>'}</div>`;
  const searchForm = (f) => `<form class="search" data-form="search" role="search">${ic('search')}<input type="search" name="q" value="${esc(f.q)}" placeholder="Restaurant, bar, commune…" aria-label="Rechercher un lieu" autocomplete="off"><button type="button" class="filterbtn" data-act="open-sheet" aria-label="Filtres${activeCount(f) ? ', ' + activeCount(f) + ' actifs' : ''}">${ic('sliders')}${activeCount(f) ? `<span class="dot">${activeCount(f)}</span>` : ''}</button></form>`;

  /* ---------- Vues ---------- */
  function viewHome() {
    const f = S.f;
    const list = D.PLACES.filter((p) => matches(p, f) && p.commune !== 'Gombe');
    const typeChip = (label, v) => `<button class="chip${(f.type || '') === v ? ' on' : ''}" data-act="type" data-v="${esc(v)}" aria-pressed="${(f.type || '') === v}">${esc(label)}</button>`;
    const tiles = [['Chill', 'wave', 'a', 'Chill'], ['Romantique', 'heart', 'b', 'Romantique'], ['Chic', 'diamond', 'c', 'Chic'], ['Familiale', 'family', 'd', 'Famille']];
    return `<section class="screen">
      <div class="topbar"><div class="brand">${D.logoMark(26)}<span>Discover</span></div><button class="iconbtn" data-act="bell" aria-label="Notifications">${ic('bell')}</button></div>
      <div><h1 class="h1">Où sortir ce soir ?</h1><p class="loc">${ic('pin', 16)}<span>Kinshasa · toutes les communes</span></p></div>
      ${searchForm(f)}
      <div class="chips" role="group" aria-label="Type de lieu">${typeChip('Tous', '')}${D.TYPES.map((t) => typeChip(t, t)).join('')}</div>
      <div class="group" role="group" aria-label="Budget par personne">
        <div class="group-h"><span>Budget par personne</span><small>en dollars US</small></div>
        <div class="pills">${PRESETS.map((p, i) => `<button class="pill${f.bmin === p[0] && f.bmax === p[1] ? ' on' : ''}" data-act="preset" data-v="${i}" aria-pressed="${f.bmin === p[0] && f.bmax === p[1]}">${p[2]}</button>`).join('')}</div>
      </div>
      <div>
        <div class="sect-h"><h2>Hors Gombe</h2><button class="link" data-act="seeall">Tout voir</button></div>
        ${list.length ? `<div class="carousel">${list.map(placeCard).join('')}</div>` : '<div style="margin-top:12px">' + emptyState() + '</div>'}
      </div>
      <div>
        <div class="sect-h"><h2>Par ambiance</h2></div>
        <div class="tiles">${tiles.map((t) => `<button class="tile ${t[2]}" data-act="vibe" data-v="${t[0]}">${ic(t[1], 20)}<span>${t[3]}</span></button>`).join('')}</div>
      </div>
    </section>`;
  }

  function activeChips(f) {
    const x = (label, k, v) => `<button class="chip x" data-act="rm" data-k="${k}" data-v="${esc(v || '')}" aria-label="Retirer le filtre ${esc(label)}">${esc(label)}${ic('close', 14, 2.4)}</button>`;
    const out = [];
    if (f.q) out.push(x('« ' + f.q + ' »', 'q'));
    if (f.type) out.push(x(f.type, 'type'));
    if (budgetOn(f)) out.push(x(budgetLabel(f), 'budget'));
    f.communes.forEach((c) => out.push(x(c, 'commune', c)));
    f.vibes.forEach((v) => out.push(x(v, 'vibe', v)));
    if (f.access) out.push(x('Accès ' + D.ACCESS[f.access].toLowerCase(), 'access'));
    if (f.noResa) out.push(x('Sans réservation', 'noResa'));
    return out.join('');
  }

  function viewResults() {
    const f = S.f;
    const list = D.PLACES.filter((p) => matches(p, f));
    const chips = activeChips(f);
    return `<section class="screen">
      <div class="res-head"><button class="iconbtn" data-act="back" aria-label="Retour">${ic('back')}</button><h1>Résultats</h1><span class="count">${list.length} ${plural(list.length, 'lieu', 'lieux')}</span></div>
      ${searchForm(f)}
      ${chips ? `<div class="chips" aria-label="Filtres actifs">${chips}</div>` : ''}
      ${list.length ? `<div class="list">${list.map(placeRow).join('')}</div>` : emptyState()}
    </section>`;
  }

  function viewPlace(p) {
    const st = D.status(p);
    const resLabel = { libre: 'Libre', conseillee: 'Conseillée', obligatoire: 'Obligatoire' }[p.reservation];
    const mapsUrl = 'https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(p.name + ' ' + p.commune + ' Kinshasa');
    const note = st.ok ? '' : `<p class="note">${p.verifiedAt ? `Dernier contrôle il y a ${Math.max(1, Math.round(st.days / 30))} mois : les prix peuvent avoir changé. Confirme avant de te déplacer.` : 'Ce lieu n’a pas encore été vérifié.'}</p>`;
    return `<article class="detail">
      <div class="hero">${D.scene(p.scheme)}
        <div class="float l"><button class="iconbtn" data-act="back" aria-label="Retour">${ic('back')}</button></div>
        <div class="float r">${favBtn(p, true)}</div>
        <div class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="sheetc">
        <div class="meta">${st.ok ? `<span class="badge ok inline">${ic('check', 12, 3)}Vérifié le ${D.fmtDate(p.verifiedAt)}</span>` : statusBadge(p, true)}<span>${esc(p.type)} · ${esc(p.commune)}</span></div>
        <h1 class="pname">${esc(p.name)}</h1>
        <div class="facts">
          <div class="fact"><span>Budget</span><b>${D.price(p)}</b><small>par personne</small></div>
          <div class="fact"><span>Ambiance</span><b>${esc(p.vibes[0])}</b><small>${esc(p.vibes.slice(1).join(' · ') || p.type)}</small></div>
          <div class="fact${p.reservation === 'libre' ? '' : ' hl'}"><span>Réservation</span><b>${resLabel}</b><small>${esc(p.reservationNote || (p.reservation === 'libre' ? 'sans réservation' : ''))}</small></div>
        </div>
        ${note}
        <p class="desc">${esc(p.desc)}</p>
        <div class="info-row"><span class="ico">${ic('clock', 18)}</span><span>${esc(p.hours)}</span></div>
        <div class="info-row"><span class="ico">${ic('pin', 18)}</span><span>${esc(p.commune)}, Kinshasa · accès ${D.ACCESS[p.access].toLowerCase()}</span></div>
        <div class="amen">${p.amenities.map((a) => `<span>${esc(a)}</span>`).join('')}</div>
        <div class="group"><div class="group-h"><span>Menu</span><small>photos à ajouter</small></div><div class="menu-ph" aria-hidden="true"><i></i><i></i><i></i></div></div>
      </div>
      <div class="actionbar">
        <button class="btn" data-act="wa" data-id="${p.id}" aria-label="${p.reservation === 'libre' ? 'Écrire sur WhatsApp' : 'Réserver sur WhatsApp'}">${ic('chat', 20, 1.9)}${p.reservation === 'libre' ? 'Contacter' : 'Réserver'}</button>
        <button class="sqbtn" data-act="call" data-id="${p.id}" aria-label="Appeler">${ic('phone', 22)}</button>
        <a class="sqbtn" href="${mapsUrl}" target="_blank" rel="noopener" aria-label="Itinéraire">${ic('nav', 22)}</a>
      </div>
    </article>`;
  }

  function viewMissing() {
    return `<section class="screen"><div class="res-head"><button class="iconbtn" data-act="back" aria-label="Retour">${ic('back')}</button><h1>Lieu introuvable</h1></div>${emptyState('<a class="btn" href="#/">Retour à l’accueil</a>')}</section>`;
  }

  function pinSvg(p, sel) {
    const w = sel ? 80 : 54;
    const h = 28;
    const label = sel ? D.price(p) : `${p.priceMin} $`;
    const fill = sel ? '#E3A93B' : '#FFFFFF';
    const stroke = sel ? '#1D1528' : '#CDBEE3';
    return `<g class="pin" data-act="pin" data-id="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)}, ${D.price(p)}" transform="translate(${p.map.x} ${p.map.y})">
      <rect x="${-w / 2}" y="${-h - 9}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="${sel ? 2 : 1.2}"/>
      <path d="M-6 -9.5L0 0L6 -9.5z" fill="${sel ? '#1D1528' : fill}" stroke="${sel ? '#1D1528' : stroke}" stroke-width="1"/>
      <text x="0" y="${-h / 2 - 9 + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#1D1528" font-family="Manrope, system-ui, sans-serif">${label}</text></g>`;
  }
  function viewMap() {
    const sel = D.byId(S.mapSel) || D.PLACES[0];
    S.mapSel = sel.id;
    const mapsUrl = 'https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(sel.name + ' ' + sel.commune + ' Kinshasa');
    return `<section class="map-screen">
      <svg class="map-svg" viewBox="0 0 390 680" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Plan stylisé de Kinshasa avec les lieux d’exemple">
        <rect width="390" height="680" fill="#E7E0F0"/>
        <path d="M0 0h390v120c-60 24-120 10-190 30S60 170 0 150z" fill="#C7D6EA"/>
        <path d="M0 150c60 20 140 6 200 0s130-6 190-30v-6c-60 24-120 10-190 30S60 144 0 144z" fill="#B3C6E0"/>
        <rect x="30" y="300" width="110" height="90" rx="22" fill="#D3E4D8"/>
        <rect x="250" y="440" width="120" height="100" rx="24" fill="#D3E4D8"/>
        <g stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" fill="none"><path d="M-10 230L400 280"/><path d="M-10 420L400 470"/><path d="M90 170L130 700"/><path d="M250 160L220 700"/><path d="M330 200L390 560"/></g>
        <g stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none"><path d="M-10 330L400 360"/><path d="M-10 560L400 600"/><path d="M170 170L180 700"/><path d="M20 190L50 700"/></g>
        ${D.PLACES.filter((p) => p.id !== sel.id).map((p) => pinSvg(p, false)).join('')}
        ${pinSvg(sel, true)}
      </svg>
      <div class="map-top"><p class="note">Plan schématique d’exemple. La vraie carte arrive bientôt.</p></div>
      <div class="map-card">
        <div class="thumb">${D.scene(sel.scheme)}</div>
        <div class="info">
          <div class="mini">${statusBadge(sel, true)}</div>
          <h3>${esc(sel.name)}</h3>
          <p class="sub">${esc(sel.type)} · ${esc(sel.commune)} · ${D.price(sel)} / pers.</p>
          <div class="acts"><a class="btn" href="#/place/${sel.id}">Voir la fiche</a><a class="sqbtn" href="${mapsUrl}" target="_blank" rel="noopener" aria-label="Itinéraire">${ic('nav', 20)}</a></div>
        </div>
      </div>
    </section>`;
  }

  function viewFavorites() {
    const list = D.favs.all().map(D.byId).filter(Boolean);
    return `<section class="screen">
      <div class="res-head"><h1>Favoris</h1><span class="count">${list.length} ${plural(list.length, 'lieu', 'lieux')}</span></div>
      ${list.length ? `<div class="list">${list.map(placeRow).join('')}</div>` : `<div class="empty">${ic('heart', 28)}<h3>Pas encore de favori</h3><p>Touche le cœur d’un lieu pour le retrouver ici, même sans connexion.</p><a class="btn" href="#/">Découvrir des lieux</a></div>`}
    </section>`;
  }

  function viewProfile() {
    const pr = D.prefs.get();
    return `<section class="screen">
      <h1 class="h1" style="font-size:26px">Profil</h1>
      <div class="prof-card"><div class="avatar">${ic('user', 26)}</div><div><h2>Invité</h2><p>La connexion par téléphone ou Google arrive bientôt. Tes favoris sont gardés sur cet appareil.</p></div></div>
      <div class="field"><label for="pf-budget">Budget habituel par personne</label>
        <select id="pf-budget" data-pref="budget"><option value="">Pas de préférence</option>${PRESETS.map((p, i) => `<option value="${i}"${pr.budget === i ? ' selected' : ''}>${p[2]}</option>`).join('')}</select></div>
      <div class="field"><label for="pf-commune">Commune préférée</label>
        <select id="pf-commune" data-pref="commune"><option value="">Toutes les communes</option>${D.COMMUNES.map((c) => `<option${pr.commune === c ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
      ${D.installEvt ? `<button class="btn" data-act="install">${ic('download', 20)}Installer l’application</button>` : ''}
      <p class="about">Discover 0.1 · données d’exemple.<br>La base de lieux est en construction.</p>
    </section>`;
  }

  /* ---------- Discover Guide ---------- */
  function viewGuide() {
    return `<section class="guide">
      <header class="g-head"><button class="iconbtn" data-act="back" aria-label="Retour">${ic('back')}</button>
        <div><h1>${ic('sparkle', 18, 2)}Discover Guide</h1><p>Ne propose que des lieux de la base</p></div></header>
      <div class="chat" id="chat"></div>
      <form class="g-input" data-form="guide"><div class="box"><input id="gi" name="m" type="text" autocomplete="off" placeholder="Demande n’importe quoi sur les sorties…" aria-label="Ton message"><button class="send" type="submit" aria-label="Envoyer">${ic('send', 20, 2)}</button></div></form>
    </section>`;
  }
  function gcard(item) {
    const p = D.byId(item.id);
    if (!p) return '';
    const s = D.status(p);
    const mini = s.ok ? `<span class="mini-st">${ic('check', 11, 3)}Vérifié</span>` : '<span class="mini-st warn">Prix à confirmer</span>';
    return `<a class="gcard" href="#/place/${p.id}"><div class="thumb">${D.scene(p.scheme)}</div><div class="info"><div class="line1"><h3>${esc(p.name)}</h3>${mini}</div><p class="sub">${esc(p.commune)} · ${D.price(p)} / pers.</p><p class="why">${esc(item.reason)}</p></div></a>`;
  }
  function chatHTML() {
    const lastBot = S.chat.map((m) => m.role).lastIndexOf('bot');
    const html = S.chat.map((m, i) => {
      if (m.role === 'user') return `<div class="msg u">${esc(m.text)}</div>`;
      let out = `<div class="msg b">${esc(m.text)}</div>`;
      if (m.places && m.places.length) out += `<div class="gcards">${m.places.map(gcard).join('')}</div>`;
      if (i === lastBot && !S.typing && m.chips && m.chips.length) out += `<div class="qchips">${m.chips.map((c) => `<button class="chip" data-act="gchip" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
      return out;
    }).join('');
    return html + (S.typing ? '<div class="typing" aria-label="Le guide écrit"><i></i><i></i><i></i></div>' : '');
  }
  function updateChat() {
    const c = $('#chat');
    if (!c) return;
    c.innerHTML = chatHTML();
    c.scrollTop = c.scrollHeight;
  }
  function initGuide() {
    if (!S.ctx) {
      const pr = D.prefs.get();
      S.ctx = {};
      if (pr.budget != null) S.ctx.budget = PREF_BUDGET[pr.budget];
      if (pr.commune) S.ctx.commune = pr.commune;
    }
    if (!S.chat.length) S.chat.push(Object.assign({ role: 'bot' }, D.guide.greeting()));
    updateChat();
  }
  function sendToGuide(text) {
    text = String(text || '').trim();
    if (!text || S.typing) return;
    S.chat.push({ role: 'user', text });
    S.typing = true;
    updateChat();
    setTimeout(() => {
      const r = D.guide.ask(text, S.ctx);
      S.ctx = r.ctx;
      S.chat.push(Object.assign({ role: 'bot' }, r.reply));
      S.typing = false;
      updateChat();
    }, 700);
  }

  /* ---------- Feuille de filtres ---------- */
  function sheetHTML() {
    const f = S.f;
    const n = D.PLACES.filter((p) => matches(p, f)).length;
    const chip = (label, on, act, v) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
    const left = `calc(14px + (100% - 28px) * ${f.bmin / 60})`;
    const width = `calc((100% - 28px) * ${(f.bmax - f.bmin) / 60})`;
    const anim = S.sheetAnim ? '' : ' still';
    return `<div class="backdrop${anim}" data-act="close-sheet"></div>
      <div class="sheet${anim}" role="dialog" aria-modal="true" aria-label="Filtres">
        <div class="sheet-h"><button class="iconbtn" data-act="close-sheet" aria-label="Fermer">${ic('close')}</button><h2>Filtres</h2><button class="link" data-act="reset">Réinitialiser</button></div>
        <div class="sheet-b">
          <div class="group"><div class="group-h"><span>Budget par personne</span><span class="val" id="bval">${budgetLabel(f)}</span></div>
            <div class="dual"><div class="track"></div><div class="fill" id="bfill" style="left:${left};width:${width}"></div>
              <input type="range" id="bmin" min="0" max="60" step="5" value="${f.bmin}" aria-label="Budget minimum"><input type="range" id="bmax" min="0" max="60" step="5" value="${f.bmax}" aria-label="Budget maximum"></div>
            <div class="scale"><span>0 $</span><span>60 $ +</span></div></div>
          <div class="group"><div class="group-h"><span>Commune</span></div><div class="wrap">${D.COMMUNES.map((c) => chip(c, f.communes.includes(c), 'sh-commune', c)).join('')}</div></div>
          <div class="group"><div class="group-h"><span>Type de lieu</span></div><div class="wrap">${D.TYPES.map((t) => chip(t, f.type === t, 'sh-type', t)).join('')}</div></div>
          <div class="group"><div class="group-h"><span>Ambiance</span></div><div class="wrap">${D.VIBES.map((v) => chip(v, f.vibes.includes(v), 'sh-vibe', v)).join('')}</div></div>
          <div class="group"><div class="group-h"><span>Accessibilité du lieu</span></div><div class="seg">${Object.keys(D.ACCESS).map((k) => `<button data-act="sh-access" data-v="${k}" aria-pressed="${f.access === k}">${D.ACCESS[k]}</button>`).join('')}</div></div>
          <button class="toggle" data-act="sh-noresa" aria-pressed="${f.noResa}"><span><b>Sans réservation</b><small>Masquer les lieux sur réservation</small></span><span class="sw"></span></button>
        </div>
        <div class="sheet-f"><button class="cta" id="sheet-cta" data-act="apply">${sheetCta(n)}</button></div>
      </div>`;
  }
  const sheetCta = (n) => `Voir ${n} ${plural(n, 'lieu', 'lieux')}`;
  function renderSheet() {
    const root = $('#sheet-root');
    if (!S.sheet) { root.innerHTML = ''; return; }
    const prev = $('.sheet-b', root);
    const top = prev ? prev.scrollTop : 0;
    root.innerHTML = sheetHTML();
    $('.sheet-b', root).scrollTop = top;
    S.sheetAnim = false;
  }
  function updateDual() {
    const f = S.f;
    const fill = $('#bfill');
    if (fill) {
      fill.style.left = `calc(14px + (100% - 28px) * ${f.bmin / 60})`;
      fill.style.width = `calc((100% - 28px) * ${(f.bmax - f.bmin) / 60})`;
    }
    const v = $('#bval');
    if (v) v.textContent = budgetLabel(f);
    const cta = $('#sheet-cta');
    if (cta) cta.textContent = sheetCta(D.PLACES.filter((p) => matches(p, f)).length);
  }

  /* ---------- Routeur ---------- */
  /* Navigation : l'adresse (#/…) est suivie en mémoire, au cas où le cadre d'affichage la bloque. */
  let memHash = /^#\//.test(location.hash) ? location.hash : '#/';
  function setHash(h) {
    memHash = h;
    try { history.pushState(null, '', h); } catch (err) { /* cadre restreint : on reste en mémoire */ }
    render();
  }
  function route() {
    const key = memHash.replace(/^#\/?/, '');
    const parts = key.split('?')[0].split('/');
    return { name: parts[0] || 'home', id: parts[1] || null, key };
  }
  function renderTabs(active, hidden) {
    const t = $('#tabs');
    t.hidden = hidden;
    t.innerHTML = TABS.map((x) => `<a class="tab" href="${x[1]}"${x[0] === active ? ' aria-current="page"' : ''}><span class="pillbg">${ic(x[2], 22)}</span>${x[3]}</a>`).join('');
  }
  function render() {
    const r = route();
    if (r.key !== S.curKey) { S.prevKey = S.curKey; S.curKey = r.key; S.routeChanged = true; } else { S.routeChanged = false; }
    const scr = $('#screen');
    const keepTop = scr.scrollTop;
    let html, tab = 'home', lock = false, hideTabs = false, title = 'Discover – Sortir à Kinshasa';
    switch (r.name) {
      case 'results': html = viewResults(); title = 'Résultats · Discover'; break;
      case 'place': {
        const p = D.byId(r.id);
        html = p ? viewPlace(p) : viewMissing();
        hideTabs = true;
        title = (p ? p.name : 'Lieu introuvable') + ' · Discover';
        break;
      }
      case 'map': html = viewMap(); tab = 'map'; lock = true; title = 'Carte · Discover'; break;
      case 'guide': html = viewGuide(); tab = 'guide'; lock = true; hideTabs = true; title = 'Discover Guide'; break;
      case 'favorites': html = viewFavorites(); tab = 'favorites'; title = 'Favoris · Discover'; break;
      case 'profile': html = viewProfile(); tab = 'profile'; title = 'Profil · Discover'; break;
      default: html = viewHome();
    }
    scr.className = (lock ? 'lock ' : '') + (S.routeChanged ? '' : 'still');
    scr.innerHTML = html;
    scr.scrollTop = S.routeChanged ? 0 : keepTop;
    document.title = title;
    renderTabs(tab, hideTabs);
    if (r.name === 'guide') initGuide();
  }
  function go(hash) {
    if (memHash === hash) render();
    else setHash(hash);
  }
  function goBack() {
    const r = route();
    if (r.name === 'place' && S.prevKey != null && !/^place\//.test(S.prevKey)) { go('#/' + S.prevKey); return; }
    go('#/');
  }

  let toastTimer;
  D.toast = (msg) => {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  };

  /* ---------- Événements ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act, id = el.dataset.id, v = el.dataset.v;
    const f = S.f;
    switch (a) {
      case 'bell': D.toast('Les notifications arrivent bientôt.'); break;
      case 'fav': e.preventDefault(); e.stopPropagation(); D.favs.toggle(id); render(); break;
      case 'type': f.type = v === '' || f.type === v ? null : v; render(); break;
      case 'preset': { const p = PRESETS[+v]; if (f.bmin === p[0] && f.bmax === p[1]) { f.bmin = 0; f.bmax = 60; } else { f.bmin = p[0]; f.bmax = p[1]; } render(); break; }
      case 'vibe': S.f = emptyFilters(); S.f.vibes = [v]; go('#/results'); break;
      case 'seeall': go('#/results'); break;
      case 'open-sheet': S.sheet = true; S.sheetAnim = true; renderSheet(); { const b = $('#sheet-root .iconbtn'); if (b) b.focus(); } break;
      case 'close-sheet': S.sheet = false; renderSheet(); render(); break;
      case 'apply': S.sheet = false; renderSheet(); go('#/results'); render(); break;
      case 'reset': S.f = emptyFilters(); render(); if (S.sheet) renderSheet(); break;
      case 'sh-commune': f.communes = f.communes.includes(v) ? f.communes.filter((x) => x !== v) : f.communes.concat(v); renderSheet(); break;
      case 'sh-type': f.type = f.type === v ? null : v; renderSheet(); break;
      case 'sh-vibe': f.vibes = f.vibes.includes(v) ? f.vibes.filter((x) => x !== v) : f.vibes.concat(v); renderSheet(); break;
      case 'sh-access': f.access = f.access === v ? null : v; renderSheet(); break;
      case 'sh-noresa': f.noResa = !f.noResa; renderSheet(); break;
      case 'rm': {
        const k = el.dataset.k;
        if (k === 'q') f.q = '';
        else if (k === 'type') f.type = null;
        else if (k === 'budget') { f.bmin = 0; f.bmax = 60; }
        else if (k === 'commune') f.communes = f.communes.filter((x) => x !== v);
        else if (k === 'vibe') f.vibes = f.vibes.filter((x) => x !== v);
        else if (k === 'access') f.access = null;
        else if (k === 'noResa') f.noResa = false;
        render();
        break;
      }
      case 'back': goBack(); break;
      case 'wa': {
        const p = D.byId(id);
        if (p && p.contact.whatsapp) window.open('https://wa.me/' + p.contact.whatsapp + '?text=' + encodeURIComponent('Bonjour, je souhaite réserver chez ' + p.name + '.'), '_blank', 'noopener');
        else D.toast('Numéro WhatsApp de ce lieu à renseigner dans la base.');
        break;
      }
      case 'call': {
        const p = D.byId(id);
        if (p && p.contact.phone) window.location.href = 'tel:' + p.contact.phone;
        else D.toast('Numéro de téléphone de ce lieu à renseigner dans la base.');
        break;
      }
      case 'pin': S.mapSel = id; render(); break;
      case 'gchip': sendToGuide(el.dataset.q); break;
      case 'install': if (D.installEvt) { D.installEvt.prompt(); D.installEvt = null; render(); } break;
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    if (form.dataset.form === 'search') {
      S.f.q = String(new FormData(form).get('q') || '').trim();
      go('#/results');
      if (route().name === 'results') render();
    } else if (form.dataset.form === 'guide') {
      const input = $('#gi');
      const text = input.value;
      input.value = '';
      sendToGuide(text);
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id !== 'bmin' && t.id !== 'bmax') return;
    let a = +$('#bmin').value, b = +$('#bmax').value;
    if (t.id === 'bmin' && a > b) { b = a; $('#bmax').value = b; }
    if (t.id === 'bmax' && b < a) { a = b; $('#bmin').value = a; }
    S.f.bmin = a;
    S.f.bmax = b;
    updateDual();
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.dataset || !t.dataset.pref) return;
    if (t.dataset.pref === 'budget') D.prefs.set({ budget: t.value === '' ? null : +t.value });
    if (t.dataset.pref === 'commune') D.prefs.set({ commune: t.value || null });
    S.ctx = null;
    D.toast('Préférence enregistrée.');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.sheet) { S.sheet = false; renderSheet(); render(); }
    const pin = e.target.closest && e.target.closest('.pin');
    if (pin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.mapSel = pin.dataset.id; render(); }
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(a.getAttribute('href'));
  });
  const syncFromLocation = () => { memHash = /^#\//.test(location.hash) ? location.hash : '#/'; render(); };
  window.addEventListener('popstate', syncFromLocation);
  window.addEventListener('hashchange', syncFromLocation);
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    D.installEvt = e;
    if (route().name === 'profile') render();
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (err) { /* ignoré */ }
    });
  }

  D.go = go;
  render();
})();
