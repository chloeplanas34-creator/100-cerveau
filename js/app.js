/* 100 % Cerveau — application */
(function () {
'use strict';
const CC = window.CC, CATS = CC.CATS, CM = {}; CATS.forEach(c => CM[c.id] = c);
const $ = s => document.querySelector(s), $$ = s => Array.prototype.slice.call(document.querySelectorAll(s));
const P = new URLSearchParams(location.search);
const CHRONO_SEC = 90, CHRONO_PENALTY = 5;
const LEVELS = [
  { id: 'decouverte', name: 'Découverte', tag: 'Pour s\'échauffer les neurones', plan: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3], base: 1, stars: 1 },
  { id: 'normal', name: 'Normal', tag: 'Le vrai plateau, difficulté progressive', plan: [1, 1, 2, 2, 2, 3, 3, 4, 4, 5], base: 2, stars: 2, need: { lvl: 'decouverte', min: 5 } },
  { id: 'expert', name: 'Expert', tag: 'Pour les cerveaux bien rodés', plan: [2, 3, 3, 4, 4, 4, 5, 5, 5, 5], base: 3, stars: 3, need: { lvl: 'normal', min: 6 } },
  { id: 'genie', name: 'Génie', tag: 'Le défi ultime', plan: [3, 4, 4, 5, 5, 5, 5, 5, 5, 5], base: 4, stars: 4, need: { lvl: 'expert', min: 7 } }
];
const LV = {}; LEVELS.forEach(l => LV[l.id] = l);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dstr(new Date());
const yesterdayOf = s => { const [y, m, d] = s.split('-').map(Number); return dstr(new Date(y, m - 1, d - 1)); };
const frDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };

/* ---------- Sauvegarde ---------- */
const KEY = 'cent-cerveau-v1';
function fresh() { return { v: 1, muted: false, games: 0, answered: 0, correct: 0, ms: 0, bestStreak: 0, cat: {}, best: { classic: {}, chrono: {} }, unlocked: { decouverte: true }, daily: {}, dailyStreak: 0, lastDaily: '', ach: {}, hard5: 0, chronoBest: 0, fast: false, perfect: false, last: {} }; }
function load() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) return Object.assign(fresh(), o); } catch (e) { } return fresh(); }
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }

/* ---------- Son ---------- */
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, t0, dur, type, vol) { if (S.muted) return; const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.value = f; const t = a.currentTime + t0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || .14, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .05); }
const SFX = {
  ok(s) { [523, 659, 784, 1047].slice(0, clamp(2 + Math.floor(s / 2), 2, 4)).forEach((f, i) => tone(f, i * .07, .28, 'triangle')); },
  ko() { tone(220, 0, .28, 'sawtooth', .1); tone(150, .13, .5, 'sawtooth', .1); },
  click() { tone(700, 0, .05, 'square', .04); },
  tick() { tone(900, 0, .05, 'square', .035); },
  fan() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .12, .45, 'triangle', .13)); },
  unlock() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .09, .35, 'sine', .13)); }
};
function paintSound() { $('#btnSound').textContent = S.muted ? '🔇' : '🔊'; }

/* ---------- Confettis ---------- */
const cv = $('#fx'), cx = cv.getContext('2d'); let parts = [], raf = 0, DPR = 1;
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; }
window.addEventListener('resize', resize); resize();
const CONF = ['#2de2e6', '#ff3ea5', '#ffcf4a', '#35d07f', '#a66bff', '#ffffff'];
function burst(x, y, n, pow, colors) {
  for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * pow * 2, vy: -Math.random() * pow - 2, g: .2, w: 4 + Math.random() * 6, h: 3 + Math.random() * 5, c: (colors || CONF)[Math.floor(Math.random() * (colors || CONF).length)], r: Math.random() * 6, vr: (Math.random() - .5) * .5, life: 70 + Math.random() * 60 });
  if (!raf) raf = requestAnimationFrame(loop);
}
function loop() {
  cx.clearRect(0, 0, cv.width, cv.height);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
  parts.forEach(p => { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; p.life--; cx.save(); cx.globalAlpha = clamp(p.life / 30, 0, 1); cx.translate(p.x * DPR, p.y * DPR); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w * DPR / 2, -p.h * DPR / 2, p.w * DPR, p.h * DPR); cx.restore(); });
  raf = parts.length ? requestAnimationFrame(loop) : 0;
}
function fireworks() { let k = 0; const iv = setInterval(() => { burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.2 + Math.random() * .3), 60, 7); if (++k > 6) clearInterval(iv); }, 280); }

/* ---------- Utilitaires UI ---------- */
function show(id) { $$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); window.scrollTo(0, 0); if (id !== 'game') stopTimers(); }
function toast(title, text) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `<small>${title}</small>${text}`; $('#toasts').appendChild(d); setTimeout(() => { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, 4200); }
let modalCb = null;
function ask(text, yes, cb, no) { $('#mtext').textContent = text; $('#myes').textContent = yes || 'Confirmer'; $('#mno').textContent = no || 'Annuler'; $('#modal').hidden = false; modalCb = cb; }
$('#myes').onclick = () => { $('#modal').hidden = true; const f = modalCb; modalCb = null; if (f) f(); };
$('#mno').onclick = () => { $('#modal').hidden = true; modalCb = null; };
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const LET = ['A', 'B', 'C', 'D'];
function optsHTML(q, st) { // st : {chosen, reveal}
  return `<div class="opts ${q.optClass || ''}">` + q.options.map((o, i) => {
    let cls = 'ans'; if (st && st.reveal) { if (i === q.answer) cls += ' good'; else if (i === st.chosen) cls += ' bad'; else cls += ' dim'; }
    return `<button class="${cls}" data-i="${i}" ${st && st.reveal ? 'disabled' : ''}>${st && st.reveal && i === st.chosen ? '<span class="pickedtag">Votre choix</span>' : ''}<span class="ltr">${LET[i]}</span><span class="otxt">${o}</span></button>`;
  }).join('') + '</div>';
}

/* ---------- Accueil ---------- */
function renderHome() {
  const date = today(), dd = S.daily[date];
  const bestC = Math.max(0, ...Object.values(S.best.classic).map(b => b.score));
  const modes = [
    { id: 'classic', ico: '🎬', name: 'Mode classique', desc: 'Dix épreuves, une par catégorie, de plus en plus difficiles. Un bilan détaillé à la fin.', c: '#2de2e6', best: bestC ? `Record : ${bestC} pts` : 'À vous de jouer !' },
    { id: 'chrono', ico: '⏱️', name: 'Mode chronométré', desc: `${CHRONO_SEC} secondes pour résoudre un maximum d'épreuves. Une erreur coûte ${CHRONO_PENALTY} secondes.`, c: '#ff3ea5', best: S.chronoBest ? `Record : ${S.chronoBest} bonnes réponses` : 'Sauras-tu battre la montre ?' },
    { id: 'training', ico: '🏋️', name: 'Mode entraînement', desc: 'Choisissez une catégorie et une difficulté, et progressez sans pression, explications à l\'appui.', c: '#35d07f', best: `${S.correct} bonne${S.correct > 1 ? 's' : ''} réponse${S.correct > 1 ? 's' : ''} au total` },
    { id: 'daily', ico: '📅', name: 'Défi quotidien', desc: 'Huit nouvelles énigmes chaque jour, les mêmes pour tous. Gardez votre série !', c: '#ffcf4a', best: dd ? `Aujourd'hui : ${dd.score} pts (${dd.correct}/${dd.total})` : `Série : ${S.dailyStreak || 0} jour${S.dailyStreak > 1 ? 's' : ''}`, badge: dd ? 'FAIT ✔' : 'NOUVEAU', done: !!dd }
  ];
  $('#modes').innerHTML = modes.map(m => `<button class="mode" data-mode="${m.id}" style="--mc:${m.c}">${m.badge ? `<span class="badge ${m.done ? 'done' : ''}">${m.badge}</span>` : ''}<span class="mi">${m.ico}</span><h3>${m.name}</h3><p>${m.desc}</p><span class="mbest">${m.best}</span></button>`).join('');
  $$('#modes .mode').forEach(b => b.onclick = () => { SFX.click(); openSetup(b.dataset.mode); });
  $('#catsStrip').innerHTML = CATS.map(c => `<span>${c.icon} ${c.name}</span>`).join('');
  $('#homeFoot').innerHTML = S.games ? `${S.games} partie${S.games > 1 ? 's' : ''} jouée${S.games > 1 ? 's' : ''} · précision ${pct(S.correct, S.answered)} % · meilleure série ${S.bestStreak}` : 'Toutes les questions sont générées et vérifiées : chaque partie est unique.';
}

/* ---------- Configuration ---------- */
let setup = null;
function lockText(l) { return `🔒 Terminez le niveau ${LV[l.need.lvl].name} (mode classique) avec au moins ${l.need.min}/10`; }
function openSetup(mode) {
  const last = S.last[mode];
  setup = { mode, level: last && S.unlocked[last] ? last : 'decouverte', cat: null, diff: 0 };
  if (mode === 'daily') { renderSetup(); show('setup'); return; }
  renderSetup(); show('setup');
}
function renderSetup() {
  const m = setup.mode, el = $('#setup'); let html = '<button class="back" id="sBack">← Retour</button>';
  if (m === 'classic' || m === 'chrono') {
    html += `<h2 class="stitle">${m === 'classic' ? '🎬 Mode classique' : '⏱️ Mode chronométré'}</h2><p class="ssub">${m === 'classic' ? 'Dix épreuves, une par catégorie, dont la difficulté grimpe peu à peu. Un joker 50:50 est à votre disposition.' : `${CHRONO_SEC} secondes. Chaque bonne réponse rapporte des points, chaque erreur retire ${CHRONO_PENALTY} secondes. La difficulté monte avec vos séries.`}</p><div class="levels">`;
    LEVELS.forEach(l => { const un = S.unlocked[l.id], b = (S.best[m] || {})[l.id]; html += `<button class="lvl ${un ? '' : 'lock'} ${setup.level === l.id ? 'sel' : ''}" data-l="${l.id}"><h3>${l.name}</h3><p>${l.tag}</p><div class="dots">${'★'.repeat(l.stars)}${'☆'.repeat(4 - l.stars)}</div>${un ? (b ? `<div class="need" style="color:var(--cy)">Record : ${b.score} pts · ${b.correct} ✔</div>` : '') : `<div class="need">${lockText(l)}</div>`}</button>`; });
    html += `</div><button class="btn primary" id="sGo">Lancer la partie →</button>`;
  } else if (m === 'training') {
    html += `<h2 class="stitle">🏋️ Mode entraînement</h2><p class="ssub">Pas de chrono, pas de pression : choisissez votre terrain de jeu. Chaque réponse est expliquée.</p><div class="catgrid">`;
    html += `<button class="cat ${setup.cat === 'all' ? 'sel' : ''}" data-c="all"><div class="ci">🎲</div><h3>Toutes les catégories</h3><p>Un mélange surprise.</p></button>`;
    CATS.forEach(c => { const st = S.cat[c.id]; html += `<button class="cat ${setup.cat === c.id ? 'sel' : ''}" data-c="${c.id}"><div class="ci">${c.icon}</div><h3>${c.name}</h3><p>${c.desc}</p>${st && st.a ? `<div class="cs">${pct(st.c, st.a)} % de réussite (${st.a})</div>` : ''}</button>`; });
    html += `</div><h3 style="margin:0 0 10px">Difficulté</h3><div class="diffrow">` + [0, 1, 2, 3, 4, 5].map(d => `<button class="chipb ${setup.diff === d ? 'sel' : ''}" data-d="${d}">${d === 0 ? '📈 Progressive' : '★'.repeat(d)}</button>`).join('') + `</div><button class="btn primary" id="sGo" ${setup.cat ? '' : 'disabled'}>Commencer l'entraînement →</button>`;
  } else {
    const date = today(), dd = S.daily[date];
    html += `<h2 class="stitle">📅 Défi quotidien</h2><p class="ssub">${frDate(date).replace(/^./, c => c.toUpperCase())}</p><div class="infobox">Huit énigmes, <b>les mêmes pour tous les joueurs</b> aujourd'hui, de difficulté croissante. Un joker 50:50. Revenez demain pour de nouvelles énigmes !<br>Série en cours : <b>${S.dailyStreak || 0} jour${S.dailyStreak > 1 ? 's' : ''}</b>${S.lastDaily && S.lastDaily !== date && S.lastDaily !== yesterdayOf(date) ? ' (série interrompue)' : ''}.</div>`;
    if (dd) html += `<div class="infobox" style="border-color:var(--ok)">✔ Défi du jour terminé : <b>${dd.score} points</b>, ${dd.correct}/${dd.total} bonnes réponses.<br>Vous pouvez rejouer ces mêmes énigmes pour vous entraîner : seul votre premier essai du jour est enregistré.</div><button class="btn primary" id="sGo">Rejouer (non comptabilisé) →</button>`;
    else html += `<button class="btn primary" id="sGo">Relever le défi →</button>`;
  }
  el.innerHTML = html;
  $('#sBack').onclick = () => { renderHome(); show('home'); };
  $$('#setup .lvl').forEach(b => b.onclick = () => { if (!S.unlocked[b.dataset.l]) { toast('Niveau verrouillé', lockText(LV[b.dataset.l]).replace('🔒 ', '')); return; } setup.level = b.dataset.l; SFX.click(); renderSetup(); });
  $$('#setup .cat').forEach(b => b.onclick = () => { setup.cat = b.dataset.c; SFX.click(); renderSetup(); });
  $$('#setup .chipb').forEach(b => b.onclick = () => { setup.diff = +b.dataset.d; SFX.click(); renderSetup(); });
  $('#sGo').onclick = () => {
    ac();
    if (m === 'classic' || m === 'chrono') { S.last[m] = setup.level; save(); startGame({ mode: m, level: setup.level }); }
    else if (m === 'training') startGame({ mode: 'training', cat: setup.cat, diff: setup.diff });
    else startGame({ mode: 'daily', date: today(), official: !S.daily[today()] });
  };
}

/* ---------- Partie ---------- */
let g = null, tickIv = 0, flashTO = 0, nextTO = 0, lastTick = 0;
function stopTimers() { clearInterval(tickIv); tickIv = 0; clearTimeout(flashTO); clearTimeout(nextTO); }
function seedNow() { return (Date.now() ^ (Math.random() * 4294967296)) >>> 0; }
function startGame(cfg) {
  stopTimers();
  g = Object.assign({ idx: -1, score: 0, streak: 0, bestStreak: 0, res: [], q: null, locked: false, ended: false, jokers: 0, usedJoker: false, tLeft: CHRONO_SEC, qStart: 0, prog: 0, lastCat: '', official: true }, cfg);
  const seed = cfg.mode === 'daily' ? CC.H.hashStr('100cerveau:' + cfg.date) : seedNow();
  g.rng = CC.H.makeRng(seed);
  if (cfg.mode === 'classic') { const cats = g.rng.shuffle(CATS.map(c => c.id)); g.qs = CC.questionSet(g.rng, LV[cfg.level].plan.map((d, i) => ({ cat: cats[i], diff: d }))); g.jokers = 1; }
  else if (cfg.mode === 'daily') { const cats = g.rng.shuffle(CATS.map(c => c.id)).slice(0, 8); g.qs = CC.questionSet(g.rng, [1, 2, 2, 3, 3, 4, 4, 5].map((d, i) => ({ cat: cats[i], diff: d }))); g.jokers = 1; }
  else if (cfg.mode === 'chrono') { g.rng = CC.H.makeRng(seed); }
  else if (cfg.mode === 'training') { g.jokers = 99; g.prog = cfg.diff === 0 ? 1 : cfg.diff; }
  g.total = g.qs ? g.qs.length : 0;
  $('#hudMode').textContent = cfg.mode === 'classic' ? 'Classique · ' + LV[cfg.level].name : cfg.mode === 'chrono' ? 'Chrono · ' + LV[cfg.level].name : cfg.mode === 'daily' ? 'Défi du jour' + (g.official ? '' : ' (entraînement)') : 'Entraînement · ' + (cfg.cat === 'all' ? 'Mélange' : CM[cfg.cat].name);
  paintHud(); show('game');
  g.t0 = performance.now(); lastTick = g.t0; tickIv = setInterval(tick, 100);
  nextQuestion();
}
function chronoDiff() { return clamp(LV[g.level].base + Math.floor(g.streak / 3), 1, 5); }
function nextQuestion() {
  clearTimeout(nextTO); clearTimeout(flashTO);
  if (g.ended) return;
  g.idx++; g.locked = false; g.usedJoker = false; let q = null;
  if (g.qs) { if (g.idx >= g.qs.length) return finish(); q = g.qs[g.idx]; }
  else if (g.mode === 'chrono') { const pool = CATS.map(c => c.id).filter(c => c !== g.lastCat); q = CC.generate(g.rng, g.rng.pick(pool), chronoDiff()); }
  else { const cat = g.cat === 'all' ? g.rng.pick(CATS.map(c => c.id).filter(c => c !== g.lastCat)) : g.cat; q = CC.generate(g.rng, cat, clamp(g.prog, 1, 5)); }
  if (P.has('flashtest')) { let k = 0; while (q && !q.flash && k++ < 200) q = CC.generate(g.rng, 'images', 4); }
  if (!q) { toast('Oups', 'Impossible de générer une question, on passe à la suivante.'); return nextQuestion(); }
  g.q = q; g.lastCat = q.cat; renderQuestion();
}
function renderQuestion() {
  const q = g.q, card = $('#qcard'); card.classList.remove('shake', 'win'); void card.offsetWidth;
  $('#qcat').textContent = CM[q.cat].icon + ' ' + CM[q.cat].name;
  $('#qdiff').innerHTML = '★'.repeat(q.diff) + '<span class="dim">' + '★'.repeat(5 - q.diff) + '</span>';
  $('#qprompt').innerHTML = q.prompt; $('#qvisual').innerHTML = q.visual;
  $('#qopts').outerHTML = optsHTML(q).replace('<div class="opts', '<div id="qopts" class="opts');
  $$('#qopts .ans').forEach(b => b.onclick = () => answer(+b.dataset.i));
  $('#fb').hidden = true; $('#fb').className = 'feedback'; $('#btnNext').hidden = true;
  const jb = $('#btnJoker'); jb.hidden = g.mode === 'chrono'; jb.disabled = g.jokers <= 0; jb.textContent = g.mode === 'training' ? '✂️ 50:50' : `✂️ 50:50 (${g.jokers})`;
  const fb = $('#flashbar'); fb.classList.remove('on');
  if (q.flash) { fb.style.setProperty('--fd', q.flash + 's'); fb.classList.remove('on'); void fb.offsetWidth; fb.classList.add('on'); flashTO = setTimeout(() => { if (g && g.q === q && !g.locked) { $('#qvisual').innerHTML = '<div class="gone">🙈 L\'image a disparu…<br>Répondez de mémoire !</div>'; fb.classList.remove('on'); } }, q.flash * 1000); }
  g.qStart = performance.now(); paintHud();
}
function paintHud() {
  $('#hudScore').textContent = g.score; $('#hudStreak').textContent = g.streak >= 2 ? '🔥 ×' + g.streak : '';
  const c = $('#hudC');
  if (g.mode === 'chrono') { const t = Math.max(0, Math.ceil(g.tLeft)); c.innerHTML = `<div class="clock ${g.tLeft <= 10 ? 'low' : ''}"><span>${t}s</span><div class="bar"><i style="width:${clamp(100 * g.tLeft / CHRONO_SEC, 0, 100)}%"></i></div></div>`; }
  else if (g.qs) c.innerHTML = g.qs.map((_, i) => { const r = g.res[i]; return `<i class="pip ${r ? (r.ok ? 'ok' : 'ko') : (i === g.idx ? 'cur' : '')}"></i>`; }).join('');
  else c.innerHTML = `<span style="color:var(--mut);font-weight:800">Question ${g.idx + 1}</span>`;
}
function tick() {
  if (!g || g.ended) return; const now = performance.now(), dt = (now - lastTick) / 1000; lastTick = now;
  if (g.mode === 'chrono') { const before = Math.ceil(g.tLeft); g.tLeft -= dt; if (g.tLeft <= 10 && Math.ceil(g.tLeft) !== before && g.tLeft > 0) SFX.tick(); paintHud(); if (g.tLeft <= 0) { g.tLeft = 0; paintHud(); return finish(); } }
  if (!g.locked && g.q) $('#qtimer').textContent = '⏱ ' + Math.floor((now - g.qStart) / 1000) + ' s';
}
function pts(q, t, streak, joker) {
  const base = 100 * q.diff, speed = .5 * clamp(1 - (t - 8) / 30, 0, 1), sb = Math.min(.5, .05 * streak);
  return Math.round(base * (1 + speed + sb) * (joker ? .5 : 1) / 10) * 10;
}
function answer(i) {
  if (!g || g.locked || g.ended) return; g.locked = true; const q = g.q, t = (performance.now() - g.qStart) / 1000, ok = i === q.answer;
  const gain = ok ? pts(q, t, g.streak, g.usedJoker) : 0;
  if (ok) { g.score += gain; g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak); } else g.streak = 0;
  g.res[g.idx] = { q, chosen: i, ok, t, pts: gain, joker: g.usedJoker };
  // statistiques
  const cs = S.cat[q.cat] || (S.cat[q.cat] = { a: 0, c: 0 }); cs.a++; S.answered++; S.ms += t * 1000; if (ok) { cs.c++; S.correct++; if (q.diff === 5) S.hard5++; if (q.diff >= 4 && t < 4) S.fast = true; }
  S.bestStreak = Math.max(S.bestStreak, g.bestStreak);
  // affichage
  const opts = $('#qopts'); opts.outerHTML = optsHTML(q, { chosen: i, reveal: true }).replace('<div class="opts', '<div id="qopts" class="opts');
  clearTimeout(flashTO); $('#flashbar').classList.remove('on');
  if (q.flash) $('#qvisual').innerHTML = q.visual;
  const card = $('#qcard'), fb = $('#fb'); fb.hidden = false;
  const msgs = ['Bravo !', 'Excellent !', 'Bien vu !', 'Exact !', 'Brillant !'];
  if (ok) { card.classList.add('win'); SFX.ok(g.streak); const r = $('#qcard').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 80, 40 + g.streak * 8, 8 + Math.min(g.streak, 5)); popScore('+' + gain); if (g.streak === 5 || g.streak === 10) { toast('SÉRIE !', g.streak + ' bonnes réponses d\'affilée 🔥'); burst(innerWidth / 2, innerHeight / 3, 120, 11); } fb.className = 'feedback ok'; fb.innerHTML = `<h4>✔ ${msgs[Math.floor(Math.random() * msgs.length)]} +${gain} pts</h4><p>${q.explain}</p>`; }
  else { card.classList.add('shake'); SFX.ko(); if (g.mode === 'chrono') { g.tLeft -= CHRONO_PENALTY; popScore('−' + CHRONO_PENALTY + ' s', true); } fb.className = 'feedback ko'; fb.innerHTML = `<h4>✘ Pas tout à fait…</h4><p>${q.explain}</p>`; }
  $('#btnJoker').disabled = true; paintHud(); save();
  if (g.mode === 'chrono') { if (g.tLeft <= 0) return finish(); nextTO = setTimeout(nextQuestion, ok ? 700 : 2600); const b = $('#btnNext'); b.hidden = !ok ? false : true; b.textContent = 'Continuer →'; }
  else { const b = $('#btnNext'); b.hidden = false; b.textContent = (g.qs && g.idx >= g.qs.length - 1) ? 'Voir le bilan →' : 'Question suivante →'; b.focus({ preventScroll: true }); }
  if (g.mode !== 'chrono') fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function popScore(t, neg) { const p = $('#popscore'); p.textContent = t; p.className = 'popscore' + (neg ? ' neg' : ''); void p.offsetWidth; p.classList.add('go'); }
$('#btnNext').onclick = () => { SFX.click(); if (g && g.locked) nextQuestion(); };
$('#btnJoker').onclick = () => {
  if (!g || g.locked || g.jokers <= 0) return; const q = g.q; const wrong = [0, 1, 2, 3].filter(i => i !== q.answer); const rm = g.rng.shuffle(wrong).slice(0, 2);
  rm.forEach(i => { const b = $('#qopts .ans[data-i="' + i + '"]'); if (b) { b.classList.add('off'); b.disabled = true; } });
  g.usedJoker = true; if (g.mode !== 'training') g.jokers--; $('#btnJoker').disabled = true; SFX.click();
  $('#btnJoker').textContent = g.mode === 'training' ? '✂️ 50:50' : `✂️ 50:50 (${g.jokers})`;
};
$('#btnQuit').onclick = () => ask(g && g.res.length ? 'Quitter la partie ? Votre progression sera conservée dans les statistiques, mais pas le score.' : 'Quitter la partie ?', 'Quitter', () => { if (g && g.res.length && g.mode === 'training') return finish(); stopTimers(); g.ended = true; renderHome(); show('home'); });
document.addEventListener('keydown', e => {
  if (!$('#game').classList.contains('on') || !$('#modal').hidden || !g) return;
  const k = e.key.toLowerCase(); const idx = '1234'.indexOf(k) >= 0 && k.length === 1 ? +k - 1 : 'abcd'.indexOf(k) >= 0 && k.length === 1 ? 'abcd'.indexOf(k) : -1;
  if (idx >= 0 && !g.locked) { const b = $('#qopts .ans[data-i="' + idx + '"]'); if (b && !b.disabled) answer(idx); }
  else if ((k === 'enter' || k === ' ') && g.locked && !$('#btnNext').hidden) { e.preventDefault(); nextQuestion(); }
});

/* ---------- Fin de partie ---------- */
const ACH = [
  { id: 'first', n: 'Première émission', d: 'Terminer une partie.', i: '🎬', ck: s => s.games >= 1 },
  { id: 'perfect', n: 'Sans faute', d: 'Tout réussir dans une partie classique ou un défi quotidien.', i: '💎', ck: s => s.perfect },
  { id: 's5', n: 'En feu !', d: '5 bonnes réponses d\'affilée.', i: '🔥', ck: s => s.bestStreak >= 5, pr: s => [s.bestStreak, 5] },
  { id: 's10', n: 'Inarrêtable', d: '10 bonnes réponses d\'affilée.', i: '⚡', ck: s => s.bestStreak >= 10, pr: s => [s.bestStreak, 10] },
  { id: 'c12', n: 'Sprinteur', d: '12 bonnes réponses en mode chronométré.', i: '⏱️', ck: s => s.chronoBest >= 12, pr: s => [s.chronoBest, 12] },
  { id: 'c25', n: 'Éclair de génie', d: '25 bonnes réponses en mode chronométré.', i: '🌩️', ck: s => s.chronoBest >= 25, pr: s => [s.chronoBest, 25] },
  { id: 'expert', n: 'Cap sur l\'expert', d: 'Débloquer le niveau Expert.', i: '🎓', ck: s => !!s.unlocked.expert },
  { id: 'genie', n: 'Génie reconnu', d: 'Débloquer le niveau Génie.', i: '🧠', ck: s => !!s.unlocked.genie },
  { id: 'd3', n: 'Rendez-vous quotidien', d: '3 jours de défi quotidien d\'affilée.', i: '📅', ck: s => s.dailyStreak >= 3, pr: s => [s.dailyStreak, 3] },
  { id: 'd7', n: 'Habitué du plateau', d: '7 jours de défi quotidien d\'affilée.', i: '🗓️', ck: s => s.dailyStreak >= 7, pr: s => [s.dailyStreak, 7] },
  { id: 'poly', n: 'Touche-à-tout', d: 'Au moins 5 bonnes réponses dans chacune des 10 catégories.', i: '🎨', ck: s => CATS.every(c => (s.cat[c.id] || { c: 0 }).c >= 5), pr: s => [CATS.filter(c => (s.cat[c.id] || { c: 0 }).c >= 5).length, 10] },
  { id: 'spec', n: 'Spécialiste', d: '25 bonnes réponses dans une même catégorie.', i: '🏅', ck: s => CATS.some(c => (s.cat[c.id] || { c: 0 }).c >= 25), pr: s => [Math.max(0, ...CATS.map(c => (s.cat[c.id] || { c: 0 }).c)), 25] },
  { id: 'c100', n: 'Centenaire', d: '100 bonnes réponses au total.', i: '💯', ck: s => s.correct >= 100, pr: s => [s.correct, 100] },
  { id: 'fast', n: 'Réflexes de félin', d: 'Une bonne réponse en moins de 4 s à une question de difficulté 4 ou 5.', i: '🚀', ck: s => s.fast },
  { id: 'hard', n: 'Tête dure', d: '20 bonnes réponses à des questions de difficulté maximale.', i: '🪨', ck: s => s.hard5 >= 20, pr: s => [s.hard5, 20] }
];
function checkAch() { const out = []; ACH.forEach(a => { if (!S.ach[a.id] && a.ck(S)) { S.ach[a.id] = Date.now(); out.push(a); } }); return out; }
function rankOf(acc) { return acc >= 90 ? ['Cerveau en fusion', '🧠🔥'] : acc >= 75 ? ['Esprit brillant', '✨'] : acc >= 55 ? ['Bon raisonneur', '👍'] : acc >= 35 ? ['Apprenti logicien', '🔍'] : ['On s\'échauffe !', '💪']; }
function finish() {
  if (!g || g.ended) return; g.ended = true; stopTimers(); clearTimeout(nextTO);
  const res = g.res.filter(Boolean), n = res.length, ok = res.filter(r => r.ok).length;
  const done = { mode: g.mode, level: g.level, score: g.score, ok, n, acc: pct(ok, n), avg: n ? res.reduce((s, r) => s + r.t, 0) / n : 0, bestStreak: g.bestStreak, res, records: [], unlocks: [] };
  if (n > 0) {
    S.games++;
    if (g.mode === 'classic') {
      const b = S.best.classic[g.level]; if (!b || g.score > b.score) { if (b || true) done.records.push(b ? 'Nouveau record personnel !' : 'Premier score enregistré !'); S.best.classic[g.level] = { score: g.score, correct: ok }; }
      LEVELS.forEach(nl => { if (nl.need && nl.need.lvl === g.level && ok >= nl.need.min && !S.unlocked[nl.id]) { S.unlocked[nl.id] = true; done.unlocks.push(nl); } });
      if (n >= 8 && ok === n) S.perfect = true;
    } else if (g.mode === 'chrono') {
      const b = S.best.chrono[g.level]; if (!b || g.score > b.score) { done.records.push(b ? 'Nouveau record personnel !' : 'Premier score enregistré !'); S.best.chrono[g.level] = { score: g.score, correct: ok }; }
      if (ok > S.chronoBest) { S.chronoBest = ok; if (ok > 0) done.records.push('Record de bonnes réponses : ' + ok); }
    } else if (g.mode === 'daily' && g.official) {
      S.daily[g.date] = { score: g.score, correct: ok, total: g.total || n };
      S.dailyStreak = S.lastDaily === yesterdayOf(g.date) ? S.dailyStreak + 1 : 1; S.lastDaily = g.date;
      done.records.push(`Série quotidienne : ${S.dailyStreak} jour${S.dailyStreak > 1 ? 's' : ''}`);
      if (ok === g.total) S.perfect = true;
    }
    S.bestStreak = Math.max(S.bestStreak, g.bestStreak);
  }
  const newAch = checkAch(); save(); renderBilan(done, newAch);
  if (n > 0 && done.acc >= 60) { SFX.fan(); fireworks(); } else SFX.click();
  newAch.forEach((a, i) => setTimeout(() => { toast('DÉFI DÉBLOQUÉ', `${a.i} <b>${a.n}</b><br><span style="font-weight:400;color:#cfd6ff">${a.d}</span>`); SFX.unlock(); }, 900 + i * 1300));
  g.done = done;
}
function renderBilan(d, newAch) {
  const [rk, em] = rankOf(d.acc), el = $('#bilan'); const byCat = {};
  d.res.forEach(r => { const c = byCat[r.q.cat] || (byCat[r.q.cat] = { a: 0, c: 0 }); c.a++; if (r.ok) c.c++; });
  const title = d.mode === 'chrono' ? 'Temps écoulé !' : d.mode === 'training' ? 'Fin de l\'entraînement' : 'Bilan de la partie';
  let h = `<div class="bhero"><div class="kicker">${title}</div><div class="rank" style="margin-top:12px">${em} ${rk}</div><div class="bscore"><small>SCORE</small><span id="bsc">0</span></div>${d.records.map(r => `<span class="rec">🏆 ${r}</span>`).join('')}</div>`;
  d.unlocks.forEach(u => h += `<div class="unl">🔓 Niveau <b>${u.name}</b> débloqué ! Il est maintenant disponible en mode classique et chronométré.</div>`);
  h += `<div class="kpis"><div class="kpi"><b>${d.ok}/${d.n}</b><span>bonnes réponses</span></div><div class="kpi"><b>${d.acc} %</b><span>de réussite</span></div><div class="kpi"><b>${d.avg.toFixed(1)} s</b><span>par question</span></div><div class="kpi"><b>${d.bestStreak}</b><span>meilleure série</span></div></div>`;
  h += `<div class="panel"><h3>Résultats par catégorie</h3><div class="bars">` + CATS.filter(c => byCat[c.id]).map(c => { const b = byCat[c.id], p = pct(b.c, b.a); return `<div class="brow"><span>${c.icon} ${c.name}</span><div class="bt"><i class="${p < 40 ? 'low' : p < 75 ? 'mid' : ''}" data-w="${p}"></i></div><em>${b.c}/${b.a}</em></div>`; }).join('') + `</div></div>`;
  const weak = CATS.filter(c => byCat[c.id] && byCat[c.id].c < byCat[c.id].a).map(c => c.name);
  if (weak.length) h += `<div class="infobox">💡 <b>À travailler :</b> ${weak.slice(0, 4).join(', ')}. Le mode entraînement permet de s'exercer catégorie par catégorie, avec explications.</div>`;
  h += `<div class="panel"><h3>Revue détaillée des épreuves</h3>` + d.res.map((r, i) => `<details class="rev ${r.ok ? 'ok' : 'ko'}" ${!r.ok && i < 40 ? '' : ''}><summary><span class="rs">${r.ok ? '✔' : '✘'}</span><span class="rp">${CM[r.q.cat].icon} ${r.q.prompt.length > 90 ? r.q.prompt.slice(0, 88) + '…' : r.q.prompt}</span><span class="rm">${r.ok ? '+' + r.pts + ' pts · ' : ''}${r.t.toFixed(1)} s</span></summary><div class="rb"><div class="qprompt">${r.q.prompt}</div><div class="visual">${r.q.visual}</div>${optsHTML(r.q, { chosen: r.chosen, reveal: true })}<div class="feedback ${r.ok ? 'ok' : 'ko'}"><p>${r.q.explain}</p></div></div></details>`).join('') + `</div>`;
  h += `<div class="brow-actions"><button class="btn primary" id="bAgain">↻ Rejouer</button><button class="btn cyan" id="bShare">📋 Copier mon résultat</button><button class="btn ghost" id="bHome">Accueil</button></div>`;
  el.innerHTML = h; show('bilan');
  const sc = $('#bsc'), t0 = performance.now(), dur = 1200; (function f(t) { const k = clamp((t - t0) / dur, 0, 1); sc.textContent = Math.round(d.score * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
  setTimeout(() => $$('#bilan .bt i').forEach(i => i.style.width = i.dataset.w + '%'), 80);
  $('#bAgain').onclick = () => { if (d.mode === 'daily') startGame({ mode: 'daily', date: g.date, official: false }); else startGame(d.mode === 'training' ? { mode: 'training', cat: g.cat, diff: g.diff } : { mode: d.mode, level: d.level }); };
  $('#bHome').onclick = () => { renderHome(); show('home'); };
  $('#bShare').onclick = () => { const txt = `100 % Cerveau — ${d.mode === 'daily' ? 'Défi du ' + g.date : d.mode === 'chrono' ? 'Chrono' : 'Partie'} : ${d.score} pts, ${d.ok}/${d.n} 🧠\n` + d.res.map(r => r.ok ? '🟩' : '🟥').join('') + '\n' + location.href.split('?')[0]; try { navigator.clipboard.writeText(txt).then(() => toast('Copié !', 'Votre résultat est dans le presse-papiers.')); } catch (e) { toast('Résultat', txt.replace(/\n/g, '<br>')); } };
}

/* ---------- Statistiques & défis ---------- */
function renderStats() {
  const el = $('#stats'); const got = ACH.filter(a => S.ach[a.id]).length;
  let h = `<button class="back" id="stBack">← Retour</button><h2 class="stitle">🏆 Statistiques & défis</h2><p class="ssub">${got}/${ACH.length} défis débloqués</p>`;
  h += `<div class="kpis"><div class="kpi"><b>${S.games}</b><span>parties jouées</span></div><div class="kpi"><b>${S.correct}/${S.answered}</b><span>bonnes réponses</span></div><div class="kpi"><b>${pct(S.correct, S.answered)} %</b><span>de réussite</span></div><div class="kpi"><b>${S.answered ? (S.ms / S.answered / 1000).toFixed(1) : '–'} s</b><span>temps moyen</span></div><div class="kpi"><b>${S.bestStreak}</b><span>meilleure série</span></div><div class="kpi"><b>${S.dailyStreak || 0}</b><span>jours de défi d'affilée</span></div></div>`;
  h += `<div class="panel"><h3>Records personnels</h3><div class="recgrid">` + LEVELS.map(l => { const b = S.best.classic[l.id], c = S.best.chrono[l.id]; return `<div class="rg"><small>Classique · ${l.name} ${S.unlocked[l.id] ? '' : '🔒'}</small><b>${b ? b.score + ' pts' : '—'}</b>${b ? `<small>${b.correct}/10 bonnes réponses</small>` : ''}</div><div class="rg"><small>Chrono · ${l.name} ${S.unlocked[l.id] ? '' : '🔒'}</small><b>${c ? c.score + ' pts' : '—'}</b>${c ? `<small>${c.correct} bonnes réponses</small>` : ''}</div>`; }).join('') + `</div></div>`;
  h += `<div class="panel"><h3>Réussite par catégorie</h3><div class="bars">` + CATS.map(c => { const s = S.cat[c.id] || { a: 0, c: 0 }, p = pct(s.c, s.a); return `<div class="brow"><span>${c.icon} ${c.name}</span><div class="bt"><i class="${s.a && p < 40 ? 'low' : p < 75 ? 'mid' : ''}" data-w="${p}"></i></div><em>${s.a ? s.c + '/' + s.a : '—'}</em></div>`; }).join('') + `</div></div>`;
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(dstr(d)); }
  h += `<div class="panel"><h3>Défi quotidien — 7 derniers jours</h3><div class="days">` + days.map(d => { const r = S.daily[d]; return `<div class="day ${r ? 'f' : ''}"><b>${d.slice(8)}/${d.slice(5, 7)}</b>${r ? r.score + ' pts' : '—'}</div>`; }).join('') + `</div></div>`;
  h += `<div class="panel"><h3>Défis à débloquer</h3><div class="ach">` + ACH.map(a => { const o = !!S.ach[a.id], p = a.pr ? a.pr(S) : null; return `<div class="a ${o ? 'got' : ''}"><div class="ai">${a.i}</div><div style="flex:1"><h4>${a.n}</h4><p>${a.d}</p>${p && !o ? `<div class="pg"><i style="width:${clamp(100 * p[0] / p[1], 0, 100)}%"></i></div><p>${Math.min(p[0], p[1])} / ${p[1]}</p>` : ''}</div></div>`; }).join('') + `</div></div>`;
  h += `<div class="brow-actions"><button class="btn ghost" id="stReset">Réinitialiser ma progression</button></div>`;
  el.innerHTML = h; show('stats'); setTimeout(() => $$('#stats .bt i').forEach(i => i.style.width = i.dataset.w + '%'), 80);
  $('#stBack').onclick = () => { renderHome(); show('home'); };
  $('#stReset').onclick = () => ask('Effacer toutes vos statistiques, records et défis débloqués ? Cette action est définitive.', 'Tout effacer', () => { S = fresh(); save(); renderStats(); toast('Progression', 'Tout a été réinitialisé.'); });
}

/* ---------- Démarrage ---------- */
$('#btnHome').onclick = () => { if (g && !g.ended && $('#game').classList.contains('on')) { $('#btnQuit').click(); return; } renderHome(); show('home'); };
$('#btnStats').onclick = () => { if (g && !g.ended && $('#game').classList.contains('on')) return; renderStats(); };
$('#btnSound').onclick = () => { S.muted = !S.muted; save(); paintSound(); if (!S.muted) SFX.click(); };
paintSound(); renderHome(); show('home');
window.addEventListener('error', e => { const l = $('#errlog'); l.hidden = !P.has('debug') && !P.has('auto'); l.textContent += (e.message || 'erreur') + ' @' + (e.lineno || '') + '\n'; });

/* ---------- Outils de test (paramètres d'URL) ---------- */
if (P.get('view') === 'stats') { S.games = 12; S.correct = 61; S.answered = 90; S.ms = 90 * 14000; S.bestStreak = 7; S.cat = { suites: { a: 9, c: 8 }, spatial: { a: 9, c: 3 }, maths: { a: 9, c: 6 } }; S.ach = { first: 1, s5: 1 }; S.daily[today()] = { score: 1800, correct: 6, total: 8 }; S.best.classic.decouverte = { score: 2100, correct: 8 }; renderStats(); }
if (P.get('view') === 'setup') openSetup(P.get('m') || 'classic');
if (P.has('train')) { const [c, d] = P.get('train').split(':'); setTimeout(() => startGame({ mode: 'training', cat: c, diff: +d || 0 }), 30); }
if (P.has('auto')) {
  const acc = parseFloat(P.get('auto')) || .8, mode = P.get('mode') || 'classic', level = P.get('level') || 'decouverte';
  S.muted = true; S.unlocked = { decouverte: true, normal: true, expert: true, genie: true };
  setTimeout(() => { if (mode === 'daily') startGame({ mode, date: today(), official: false }); else startGame({ mode, level, cat: P.get('cat') || 'all', diff: 0 }); const iv = setInterval(() => {
    if ($('#bilan').classList.contains('on')) { clearInterval(iv); const l = $('#errlog'); l.hidden = false; l.id = 'errlog'; l.textContent += 'AUTO DONE mode=' + mode + ' score=' + g.done.score + ' ok=' + g.done.ok + '/' + g.done.n + ' reviewItems=' + $$('#bilan .rev').length + '\n'; return; }
    if (mode === 'training' && g && g.idx >= 12 && g.locked) { finish(); return; }
    if (g && !g.locked && g.q && !g.ended) { const ok = Math.random() < acc; answer(ok ? g.q.answer : [0, 1, 2, 3].find(x => x !== g.q.answer)); }
    else if (g && g.locked && !$('#btnNext').hidden && mode !== 'chrono') $('#btnNext').click();
    else if (mode === 'training' && g && g.idx >= 12) finish();
  }, 15); }, 60);
}
})();
