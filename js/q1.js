/* 100 % Cerveau — moteur de questions (partie 1) : outils, suites, intrus, images, figures, symboles */
(function (root) {
'use strict';
const CC = root.CC = root.CC || {};

/* ---------- Aléatoire déterministe ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function makeRng(seed) {
  const f = mulberry32(seed >>> 0);
  const r = {
    next: f,
    int: (a, b) => a + Math.floor(f() * (b - a + 1)),
    pick: a => a[Math.floor(f() * a.length)],
    chance: p => f() < p,
    shuffle(a) { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const t = x[i]; x[i] = x[j]; x[j] = t; } return x; },
    sample(a, n) { return r.shuffle(a).slice(0, n); }
  };
  return r;
}

/* ---------- Couleurs & formes ---------- */
const COLORS = [
  { m: 'rouge', f: 'rouge', h: '#ff4d5e' },
  { m: 'bleu', f: 'bleue', h: '#3da5ff' },
  { m: 'vert', f: 'verte', h: '#35d07f' },
  { m: 'jaune', f: 'jaune', h: '#ffc933' },
  { m: 'violet', f: 'violette', h: '#a66bff' },
  { m: 'orange', f: 'orange', h: '#ff8a3d' }
];
const SHAPES = {
  circle: { n: 'cercle', g: 'm', sides: 0 },
  square: { n: 'carré', g: 'm', sides: 4 },
  triangle: { n: 'triangle', g: 'm', sides: 3 },
  diamond: { n: 'losange', g: 'm', sides: 4 },
  star: { n: 'étoile', g: 'f', sides: 10 },
  hexagon: { n: 'hexagone', g: 'm', sides: 6 },
  cross: { n: 'croix', g: 'f', sides: 12 },
  pentagon: { n: 'pentagone', g: 'm', sides: 5 },
  arrow: { n: 'flèche', g: 'f', sides: 7 }
};
const ALLSH = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon', 'cross', 'pentagon'];
const plur = w => /[xs]$/.test(w) ? w : w + 's';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const de = w => /^[aeiouhéèêAEIOUH]/.test(w) ? "d'" : 'de ';
function shapeName(k, ci, pl) { const s = SHAPES[k], c = COLORS[ci]; let n = s.n, cn = s.g === 'f' ? c.f : c.m; if (pl) { n = plur(n); cn = plur(cn); } return n + ' ' + cn; }
function art(k) { return SHAPES[k].g === 'f' ? 'une' : 'un'; }

function poly(n, r, off) { const p = []; for (let i = 0; i < n; i++) { const a = off + i * 2 * Math.PI / n; p.push((r * Math.sin(a)).toFixed(1) + ',' + (-r * Math.cos(a)).toFixed(1)); } return p.join(' '); }
function shapeEl(k, r, attr) {
  switch (k) {
    case 'circle': return `<circle r="${r}" ${attr}/>`;
    case 'square': { const s = +(r * 0.86).toFixed(1); return `<rect x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="${(r * 0.12).toFixed(1)}" ${attr}/>`; }
    case 'triangle': return `<polygon points="${poly(3, r * 1.08, 0)}" ${attr}/>`;
    case 'diamond': return `<polygon points="0,${-r} ${(r * 0.72).toFixed(1)},0 0,${r} ${(-r * 0.72).toFixed(1)},0" ${attr}/>`;
    case 'star': { const p = []; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.46 : r * 1.05; const a = i * Math.PI / 5; p.push((rr * Math.sin(a)).toFixed(1) + ',' + (-rr * Math.cos(a)).toFixed(1)); } return `<polygon points="${p.join(' ')}" ${attr}/>`; }
    case 'hexagon': return `<polygon points="${poly(6, r, 0)}" ${attr}/>`;
    case 'pentagon': return `<polygon points="${poly(5, r * 1.04, 0)}" ${attr}/>`;
    case 'cross': { const w = +(r * 0.36).toFixed(1), q = +(r * 0.98).toFixed(1); const pts = [[-w, -q], [w, -q], [w, -w], [q, -w], [q, w], [w, w], [w, q], [-w, q], [-w, w], [-q, w], [-q, -w], [-w, -w]]; return `<polygon points="${pts.map(p => p.join(',')).join(' ')}" ${attr}/>`; }
    case 'arrow': { const a = +(r * 0.75).toFixed(1), b = +(r * 0.28).toFixed(1), c = +(r * 0.05).toFixed(1); const pts = [[0, -r], [a, c], [b, c], [b, r], [-b, r], [-b, c], [-a, c]]; return `<polygon points="${pts.map(p => p.join(',')).join(' ')}" ${attr}/>`; }
  }
  return '';
}
const LAY = { 1: [[50, 50]], 2: [[31, 50], [69, 50]], 3: [[50, 29], [29, 69], [71, 69]], 4: [[31, 31], [69, 31], [31, 69], [69, 69]], 5: [[24, 30], [50, 30], [76, 30], [37, 70], [63, 70]], 6: [[24, 30], [50, 30], [76, 30], [24, 70], [50, 70], [76, 70]] };
const LR = { 1: 31, 2: 21, 3: 18, 4: 17, 5: 13, 6: 13 };
function needle(r) { return `<polygon points="0,${(-r * 0.8).toFixed(1)} ${(r * 0.22).toFixed(1)},${(-r * 0.38).toFixed(1)} ${(-r * 0.22).toFixed(1)},${(-r * 0.38).toFixed(1)}" fill="#fff"/>`; }
function itemInner(it) {
  const n = it.count || 1, r = LR[n]; const col = COLORS[it.color].h; let o = '';
  LAY[n].forEach(p => { o += `<g transform="translate(${p[0]},${p[1]})${it.rot ? ` rotate(${it.rot})` : ''}">` + shapeEl(it.shape, r, `fill="${col}" stroke="rgba(255,255,255,.75)" stroke-width="2"`) + (it.needle ? needle(r) : '') + '</g>'; });
  return o;
}
const itemSVG = it => `<svg viewBox="0 0 100 100" class="fig" aria-hidden="true">${itemInner(it)}</svg>`;
const ico = (shape, color) => `<svg class="ico" viewBox="-14 -14 28 28" aria-hidden="true">${shapeEl(shape, 11, `fill="${COLORS[color].h}" stroke="rgba(255,255,255,.75)" stroke-width="1.5"`)}</svg>`;
const itemKey = it => [it.shape, it.color, it.count || 1, it.rot || 0].join('|');

/* ---------- Matrices (grilles) ---------- */
const mClone = m => m.map(r => r.slice());
const flipH = m => m.map(r => r.slice().reverse());
const flipV = m => m.slice().reverse().map(r => r.slice());
const transpose = m => m[0].map((_, c) => m.map(r => r[c]));
const rotCW = m => transpose(m).map(r => r.reverse());
const rotCCW = m => flipV(transpose(m));
const rot180 = m => flipV(flipH(m));
const mKey = m => m.map(r => r.join('')).join('/');
const mEq = (a, b) => mKey(a) === mKey(b);
const mCount = m => m.reduce((s, r) => s + r.reduce((a, b) => a + (b ? 1 : 0), 0), 0);
function randGrid(rng, R, C, dens) { const m = []; for (let r = 0; r < R; r++) { m.push([]); for (let c = 0; c < C; c++) m[r].push(rng.next() < dens ? 1 : 0); } return m; }
function gridSVG(m, o) {
  o = o || {}; const cs = o.cs || 22, R = m.length, C = m[0].length, W = C * cs, H = R * cs;
  let s = `<svg viewBox="-3 -3 ${W + 6} ${H + 6}" class="grid ${o.cls || ''}" aria-hidden="true">`;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const v = m[r][c]; const fill = v === 1 ? (o.color || '#2de2e6') : v === 2 ? (o.color2 || '#ff3ea5') : 'rgba(255,255,255,.07)';
    s += `<rect x="${c * cs + 1.5}" y="${r * cs + 1.5}" width="${cs - 3}" height="${cs - 3}" rx="3.5" fill="${fill}"${v ? ' stroke="rgba(255,255,255,.55)" stroke-width="1"' : ''}/>`;
  }
  if (o.maskCols) { const [a, b] = o.maskCols; s += `<rect x="${a * cs}" y="1" width="${(b - a) * cs}" height="${H - 2}" rx="6" fill="rgba(10,14,40,.92)" stroke="#ffcf4a" stroke-width="2" stroke-dasharray="6 4"/><text x="${(a + b) * cs / 2}" y="${H / 2 + 9}" text-anchor="middle" font-size="26" font-weight="800" fill="#ffcf4a">?</text>`; }
  if (o.maskRows) { const [a, b] = o.maskRows; s += `<rect x="1" y="${a * cs}" width="${W - 2}" height="${(b - a) * cs}" rx="6" fill="rgba(10,14,40,.92)" stroke="#ffcf4a" stroke-width="2" stroke-dasharray="6 4"/><text x="${W / 2}" y="${(a + b) * cs / 2 + 9}" text-anchor="middle" font-size="26" font-weight="800" fill="#ffcf4a">?</text>`; }
  if (o.axisV) s += `<line x1="${W / 2}" y1="-3" x2="${W / 2}" y2="${H + 3}" stroke="#ffcf4a" stroke-width="2" stroke-dasharray="5 4"/>`;
  if (o.axisH) s += `<line x1="-3" y1="${H / 2}" x2="${W + 3}" y2="${H / 2}" stroke="#ffcf4a" stroke-width="2" stroke-dasharray="5 4"/>`;
  return s + '</svg>';
}
const seqV = (terms, cls) => `<div class="seq ${cls || ''}">` + terms.map(t => `<span class="cell">${t}</span>`).join('<i class="arr">›</i>') + `<i class="arr">›</i><span class="cell q">?</span></div>`;

/* ---------- Construction d'une question ---------- */
const N = n => ({ key: 'n' + n, html: String(n), val: n });
const T = t => ({ key: 't' + t, html: t });
function numD(ans, extras, nonneg) {
  const out = []; const add = v => { if (!Number.isFinite(v) || v === ans) return; if (nonneg && v < 0) return; out.push(N(v)); };
  extras.forEach(add); [1, -1, 2, -2, 3, -3, 5, -5, 10, -10].forEach(k => add(ans + k)); return out;
}
function build(rng, o) {
  const seen = new Set([o.correct.key]); let ds = [];
  if (o.allowDup) ds = o.distractors.slice(0, 3);
  else {
    const pool = o.ordered ? o.distractors : rng.shuffle(o.distractors);
    for (const d of pool) { if (!seen.has(d.key)) { seen.add(d.key); ds.push(d); } if (ds.length === 3) break; }
  }
  if (ds.length < 3) return null;
  let all = [o.correct].concat(ds);
  all = o.sorted ? all.slice().sort((a, b) => a.val - b.val) : rng.shuffle(all);
  return { cat: o.cat, diff: o.diff, prompt: o.prompt, visual: o.visual || '', options: all.map(x => x.html), answer: all.indexOf(o.correct), explain: o.explain, flash: o.flash || 0, optClass: o.optClass || '' };
}
const G = {};
function reg(cat, id, dmin, dmax, fn) { (G[cat] = G[cat] || []).push({ id, dmin, dmax, fn }); }

CC.H = { makeRng, hashStr, COLORS, SHAPES, ALLSH, plur, cap, de, shapeName, art, shapeEl, itemSVG, itemInner, ico, itemKey, mClone, flipH, flipV, transpose, rotCW, rotCCW, rot180, mKey, mEq, mCount, randGrid, gridSVG, seqV, N, T, numD, build, reg, G, poly };
CC.G = G;

/* =========================================================
   1. SUITES LOGIQUES
   ========================================================= */
function numQ(rng, diff, terms, ans, explain, extras) {
  return build(rng, { cat: 'suites', diff, prompt: 'Quel nombre complète la suite ?', visual: seqV(terms), correct: N(ans), distractors: numD(ans, extras, terms.every(t => t >= 0)), ordered: true, sorted: true, explain });
}
reg('suites', 'arith', 1, 2, (rng, diff) => {
  const neg = diff >= 2 && rng.chance(.5), d = rng.int(2, diff >= 2 ? 12 : 6), a = neg ? rng.int(60, 99) : rng.int(1, 30), st = neg ? -d : d;
  const t = [0, 1, 2, 3, 4, 5].map(i => a + i * st), ans = t[5];
  return numQ(rng, diff, t.slice(0, 5), ans, `Chaque terme ${neg ? 'diminue' : 'augmente'} de ${d} : ${t[4]} ${neg ? '−' : '+'} ${d} = <b>${ans}</b>.`, [t[4] + st * 2, t[4] + st + (neg ? -1 : 1), t[4] + st - (neg ? -1 : 1)]);
});
reg('suites', 'geom', 1, 3, (rng, diff) => {
  const k = rng.pick(diff === 1 ? [2] : [2, 3]), a = rng.int(1, diff >= 3 ? 5 : 3); const t = []; let v = a; for (let i = 0; i < 6; i++) { t.push(v); v *= k; }
  return numQ(rng, diff, t.slice(0, 5), t[5], `Chaque terme est multiplié par ${k} : ${t[4]} × ${k} = <b>${t[5]}</b>.`, [t[4] + (t[4] - t[3]), t[4] + k, t[4] * (k + 1)]);
});
reg('suites', 'growdiff', 2, 4, (rng, diff) => {
  const a = rng.int(1, 10), d0 = rng.int(1, 3), k = rng.int(1, diff >= 3 ? 4 : 2), t = [a];
  for (let i = 0; i < 5; i++) t.push(t[i] + d0 + i * k);
  const ds = t.slice(1).map((v, i) => v - t[i]);
  return numQ(rng, diff, t.slice(0, 5), t[5], `Les écarts entre termes successifs valent ${ds.slice(0, 4).map(x => '+' + x).join(', ')} : ils augmentent de ${k} à chaque fois. L'écart suivant est +${ds[4]}, donc ${t[4]} + ${ds[4]} = <b>${t[5]}</b>.`, [t[4] + ds[3], t[4] + ds[4] + k, t[4] + ds[4] - 1]);
});
reg('suites', 'interleaved', 3, 4, (rng, diff) => {
  const p = rng.int(2, 6), q = rng.int(2, 8) * (diff >= 4 && rng.chance(.5) ? -1 : 1), a = rng.int(1, 25), b = rng.int(30, 70); const t = [];
  for (let i = 0; i < 4; i++) { t.push(a + i * p); t.push(b + i * q); }
  return numQ(rng, diff, t.slice(0, 7), t[7], `Deux suites s'entremêlent : les termes de rang impair (${t[0]}, ${t[2]}, ${t[4]}, ${t[6]}) ${p > 0 ? 'augmentent' : 'diminuent'} de ${p}, ceux de rang pair (${t[1]}, ${t[3]}, ${t[5]}) ${q > 0 ? 'augmentent' : 'diminuent'} de ${Math.abs(q)}. Suite : ${t[5]} ${q > 0 ? '+' : '−'} ${Math.abs(q)} = <b>${t[7]}</b>.`, [t[6] + (t[6] - t[5]), t[5] + p, t[6] + q]);
});
reg('suites', 'fibo', 3, 4, (rng, diff) => {
  const a = rng.int(1, 5), b = rng.int(1, 6), t = [a, b]; for (let i = 2; i < 7; i++) t.push(t[i - 1] + t[i - 2]);
  return numQ(rng, diff, t.slice(0, 6), t[6], `Chaque terme est la somme des deux précédents : ${t[4]} + ${t[5]} = <b>${t[6]}</b>.`, [t[5] + (t[5] - t[4]), t[5] * 2, t[5] + t[3]]);
});
reg('suites', 'altops', 4, 5, (rng, diff) => {
  const form = rng.int(0, 2), k = rng.int(2, 5), s = rng.int(2, 7);
  const ops = form === 0 ? [[v => v * 2, '× 2'], [v => v + k, '+ ' + k]] : form === 1 ? [[v => v + k, '+ ' + k], [v => v * 2, '× 2']] : [[v => v * 3, '× 3'], [v => v - k, '− ' + k]];
  const t = [s]; for (let i = 1; i < 7; i++) t.push(ops[(i - 1) % 2][0](t[i - 1]));
  return numQ(rng, diff, t.slice(0, 6), t[6], `Deux opérations alternent : « ${ops[0][1]} » puis « ${ops[1][1]} ». Après ${t[5]}, on applique « ${ops[5 % 2 === 1 ? 1 : 0][1]} » : <b>${t[6]}</b>.`, [t[5] + (t[5] - t[4]), ops[0][0](t[5]), ops[1][0](t[5]) + 1].filter(v => v !== t[6]));
});
reg('suites', 'formula', 3, 5, (rng, diff) => {
  const c = rng.int(0, 6), forms = [[n => n * n + c, `le carré du rang plus ${c}`, 'n² + ' + c], [n => n * (n + 1), 'n × (n + 1)', 'n × (n + 1)'], [n => n * n * n + c, `le cube du rang plus ${c}`, 'n³ + ' + c], [n => Math.pow(2, n) + c, `2 puissance le rang plus ${c}`, '2ⁿ + ' + c], [n => n * n - n + c, 'n × (n − 1) + ' + c, 'n × (n − 1) + ' + c]];
  const f = rng.pick(diff >= 4 ? forms : [forms[0], forms[1]]); const t = [1, 2, 3, 4, 5, 6].map(f[0]);
  const ds = t.slice(1).map((v, i) => v - t[i]);
  return numQ(rng, diff, t.slice(0, 5), t[5], `Le terme de rang n vaut ${f[2]} : ${t.slice(0, 5).join(', ')}… Les écarts (${ds.slice(0, 4).join(', ')}) ne sont pas constants. Au rang 6 : <b>${t[5]}</b>.`, [t[4] + ds[3], t[4] + ds[3] + 1, t[4] + ds[3] - 1, t[4] * 2]);
});
reg('suites', 'digitsum', 4, 5, (rng, diff) => {
  const ds = n => String(n).split('').reduce((a, c) => a + +c, 0); const t = [rng.int(3, 29)]; for (let i = 0; i < 5; i++) t.push(t[i] + ds(t[i]));
  return numQ(rng, diff, t.slice(0, 5), t[5], `On ajoute à chaque terme la somme de ses chiffres : ${t[4]} + (${String(t[4]).split('').join(' + ')}) = ${t[4]} + ${ds(t[4])} = <b>${t[5]}</b>.`, [t[4] + (t[4] - t[3]), t[4] + ds(t[3]), t[4] + ds(t[4]) + 1]);
});
reg('suites', 'multinc', 4, 5, (rng, diff) => {
  const s = rng.pick([1, 2]); const t = [s]; for (let i = 0; i < 5; i++) t.push(t[i] * (i + 2));
  return numQ(rng, diff, t.slice(0, 5), t[5], `On multiplie successivement par 2, 3, 4, 5… : ${t[4]} × 6 = <b>${t[5]}</b>.`, [t[4] * 5, t[4] * 2, t[4] + t[3]]);
});

/* =========================================================
   2. INTRUS
   ========================================================= */
const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const dsum = n => String(n).split('').reduce((a, c) => a + +c, 0);
const NP = [
  { id: 'pair', t: 'pairs', u: 'pair', f: n => n % 2 === 0, lvl: 1 }, { id: 'impair', t: 'impairs', u: 'impair', f: n => n % 2 === 1, lvl: 1 },
  { id: 'm5', t: 'des multiples de 5', u: 'un multiple de 5', f: n => n % 5 === 0, lvl: 1 }, { id: 'm3', t: 'des multiples de 3', u: 'un multiple de 3', f: n => n % 3 === 0, lvl: 2 },
  { id: 'm4', t: 'des multiples de 4', u: 'un multiple de 4', f: n => n % 4 === 0, lvl: 2 }, { id: 'm7', t: 'des multiples de 7', u: 'un multiple de 7', f: n => n % 7 === 0, lvl: 3 },
  { id: 'sq', t: 'des carrés parfaits (1, 4, 9, 16…)', u: 'un carré parfait (1, 4, 9, 16…)', f: n => Number.isInteger(Math.sqrt(n)), lvl: 3 },
  { id: 'prime', t: 'des nombres premiers', u: 'un nombre premier (divisible seulement par 1 et par lui-même)', f: isPrime, lvl: 4 },
  { id: 'pal', t: 'des palindromes (même lecture dans les deux sens)', u: 'un palindrome (même lecture dans les deux sens)', f: n => String(n) === String(n).split('').reverse().join('') && n > 10, lvl: 4 },
  { id: 'dsp', t: 'des nombres à somme de chiffres paire', u: 'un nombre à somme de chiffres paire', f: n => dsum(n) % 2 === 0, lvl: 4 },
  { id: 'm11', t: 'des multiples de 11', u: 'un multiple de 11', f: n => n % 11 === 0, lvl: 5 }
];
const NX = [{ f: n => n > 50 }, { f: n => n % 10 === 5 }, { f: n => n % 6 === 0 }, { f: n => n % 8 === 0 }, { f: n => n % 9 === 0 }, { f: n => n % 10 === 0 }, { f: n => n < 20 }, { f: n => n % 2 === 0 && n % 3 === 0 }];
function singleOut(vals, pred) { // renvoie l'indice isolé (1 contre 3) ou -1
  const t = vals.filter(pred).length; if (t === 1) return vals.findIndex(pred); if (t === 3) return vals.findIndex(v => !pred(v)); return -1;
}
reg('intrus', 'numbers', 1, 5, (rng, diff) => {
  for (let a = 0; a < 600; a++) { const q = numbersOnce(rng, diff); if (q) return q; }
  return null;
});
function numbersOnce(rng, diff) {
  const cands = NP.filter(p => p.lvl <= diff && p.lvl >= Math.max(1, diff - 1)); const P = rng.pick(cands);
  const lo = diff === 1 ? 2 : 10, hi = diff === 1 ? 40 : diff <= 3 ? 99 : 150;
  const sat = [], uns = []; for (let n = lo; n <= hi; n++) (P.f(n) ? sat : uns).push(n);
  const one = ['sq', 'prime', 'pal', 'm7', 'm11'].includes(P.id) && rng.chance(.6);
  const grp = one ? rng.sample(uns, 3).concat(rng.sample(sat, 1)) : rng.sample(sat, 3).concat(rng.sample(uns, 1));
  if (grp.some(x => x === undefined) || grp.length < 4) return null;
  const order = rng.shuffle([0, 1, 2, 3]); const nums = order.map(i => grp[i]); const ansIdx = order.indexOf(3);
  const odd = nums[ansIdx];
  for (const p of NP.concat(NX)) { const s = singleOut(nums, p.f); if (s !== -1 && s !== ansIdx) return null; }
  const opts = nums.map(x => T(String(x)));
  const others = nums.filter((_, i) => i !== ansIdx);
  const expl = one ? `Un seul de ces nombres est ${P.u} : <b>${odd}</b>. Les autres (${others.join(', ')}) ne le sont pas.` : `Trois nombres sont ${P.t} : ${others.join(', ')}. <b>${odd}</b> n'est pas ${P.u}.`;
  return { cat: 'intrus', diff, prompt: 'Quel nombre est l\'intrus ?', visual: '', options: nums.map(String), answer: ansIdx, explain: expl, flash: 0, optClass: 'big' };
}
const ROTN = ['vers le haut', 'vers la droite', 'vers le bas', 'vers la gauche'];
reg('intrus', 'shapes', 1, 5, (rng, diff) => {
  const polys = ['triangle', 'square', 'diamond', 'pentagon', 'hexagon'];
  const rules = diff === 1 ? ['color', 'shape'] : diff === 2 ? ['color', 'shape', 'count'] : diff === 3 ? ['color', 'shape', 'count', 'parity'] : ['shape', 'count', 'parity', 'color', 'rot'];
  const rule = rng.pick(rules);
  const useCount = rule === 'count' || (diff >= 3 && rng.chance(.5)), useRot = rule === 'rot' || (diff >= 5 && rng.chance(.4));
  const pool = rule === 'parity' ? polys : (diff >= 3 ? ALLSH : ALLSH.slice(0, 6));
  const varied = diff >= 2; const ans = rng.int(0, 3);
  const base = { shape: rng.pick(pool), color: rng.int(0, 5), count: rng.int(1, 3), rot: 0 };
  const items = []; let v1, v2;
  if (rule === 'color') { v1 = rng.int(0, 5); do { v2 = rng.int(0, 5); } while (v2 === v1); }
  if (rule === 'shape') { v1 = rng.pick(pool); do { v2 = rng.pick(pool); } while (v2 === v1); }
  if (rule === 'count') { v1 = rng.int(1, 4); do { v2 = rng.int(1, 4); } while (v2 === v1); }
  if (rule === 'rot') { v1 = rng.int(0, 3) * 90; do { v2 = rng.int(0, 3) * 90; } while (v2 === v1); }
  let par; if (rule === 'parity') par = rng.int(0, 1);
  const parShapes = p => polys.filter(s => SHAPES[s].sides % 2 === p);
  for (let i = 0; i < 4; i++) {
    const odd = i === ans; const it = { shape: base.shape, color: base.color, count: useCount ? base.count : 1, rot: 0, needle: useRot };
    if (varied) { if (rule !== 'shape' && rule !== 'parity') it.shape = rng.pick(pool); if (rule !== 'color') it.color = rng.int(0, 5); if (useCount && rule !== 'count') it.count = rng.int(1, 4); if (useRot && rule !== 'rot') it.rot = rng.int(0, 3) * 90; }
    if (rule === 'color') it.color = odd ? v2 : v1;
    if (rule === 'shape') it.shape = odd ? v2 : v1;
    if (rule === 'count') it.count = odd ? v2 : v1;
    if (rule === 'rot') it.rot = odd ? v2 : v1;
    if (rule === 'parity') it.shape = rng.pick(parShapes(odd ? 1 - par : par));
    items.push(it);
  }
  const attrs = [x => x.shape, x => x.color]; if (useCount) attrs.push(x => x.count); if (useRot) attrs.push(x => x.rot);
  if (items.every(x => SHAPES[x.shape].sides >= 3 && SHAPES[x.shape].sides <= 6)) attrs.push(x => SHAPES[x.shape].sides % 2);
  for (const a of attrs) { const vals = items.map(a); const cnt = {}; vals.forEach(v => cnt[v] = (cnt[v] || 0) + 1); const ks = Object.keys(cnt); if (ks.length === 2 && (cnt[ks[0]] === 1 || cnt[ks[1]] === 1)) { const sv = cnt[ks[0]] === 1 ? ks[0] : ks[1]; if (String(vals[ans]) !== sv) return null; } }
  const odd = items[ans], maj = items[(ans + 1) % 4];
  let ex = '';
  if (rule === 'color') ex = `Trois figures sont ${COLORS[v1].f === COLORS[v1].m ? COLORS[v1].m : COLORS[v1].f}s… `.replace(/s… $/, 's, ') + `une seule est ${COLORS[v2].m}${/e$/.test(COLORS[v2].m) ? '' : ''}.`;
  if (rule === 'color') ex = `Trois figures sont de couleur ${COLORS[v1].m}, une seule est de couleur ${COLORS[v2].m}.`;
  if (rule === 'shape') ex = `Trois figures sont des ${plur(SHAPES[v1].n)}, une seule est ${art(v2)} ${SHAPES[v2].n}.`;
  if (rule === 'count') ex = `Trois figures contiennent ${v1} élément${v1 > 1 ? 's' : ''}, une seule en contient ${v2}.`;
  if (rule === 'rot') ex = `Le repère blanc pointe ${ROTN[v1 / 90]} pour trois figures, mais ${ROTN[v2 / 90]} pour l'intrus.`;
  if (rule === 'parity') ex = `Trois figures ont un nombre ${par ? 'impair' : 'pair'} de côtés, l'intrus en a un nombre ${par ? 'pair' : 'impair'} (${SHAPES[odd.shape].n} : ${SHAPES[odd.shape].sides} côtés).`;
  return build(rng, { cat: 'intrus', diff, prompt: 'Quelle figure est l\'intrus ?', correct: { key: 'a', html: itemSVG(odd) }, distractors: items.filter((_, i) => i !== ans).map((x, i) => ({ key: 'd' + i, html: itemSVG(x) })), allowDup: true, optClass: 'vis', explain: ex, _ans: ans, _order: items });
});
// build() range les options dans un ordre aléatoire : on veut garder la place de l'intrus ; les doublons sont normaux ici
reg('intrus', 'grids', 2, 5, (rng, diff) => {
  const n = 4, symF = { vsym: m => mEq(m, flipH(m)), hsym: m => mEq(m, flipV(m)), r180: m => mEq(m, rot180(m)), diag: m => mEq(m, transpose(m)) };
  const rules = diff === 2 ? ['count', 'vsym'] : diff === 3 ? ['count', 'vsym', 'hsym'] : ['vsym', 'hsym', 'r180', 'diag'];
  const rule = rng.pick(rules);
  const mkSym = kind => { const m = randGrid(rng, n, n, .45); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (kind === 'vsym' && c >= n / 2) m[r][c] = m[r][n - 1 - c]; if (kind === 'hsym' && r >= n / 2) m[r][c] = m[n - 1 - r][c]; if (kind === 'r180' && (r * n + c) >= n * n / 2) m[r][c] = m[n - 1 - r][n - 1 - c]; if (kind === 'diag' && c < r) m[r][c] = m[c][r]; } return m; };
  const grids = []; const ans = rng.int(0, 3);
  if (rule === 'count') {
    const k = rng.int(5, 8); const k2 = k + rng.pick([-2, -1, 1, 2]);
    for (let i = 0; i < 4; i++) { const kk = i === ans ? k2 : k; const cells = rng.sample([...Array(16).keys()], kk); const m = Array.from({ length: n }, () => Array(n).fill(0)); cells.forEach(x => m[Math.floor(x / 4)][x % 4] = 1); grids.push(m); }
  } else {
    for (let i = 0; i < 4; i++) { let m, tries = 0; do { m = i === ans ? randGrid(rng, n, n, .45) : mkSym(rule); tries++; } while (i === ans && symF[rule](m) && tries < 50); if (mCount(m) < 4 || mCount(m) > 11) return null; grids.push(m); }
  }
  const preds = Object.values(symF).concat([m => mCount(m) % 2 === 0, m => mCount(m) > 7]);
  for (const p of preds) { const s = singleOut(grids, p); if (s !== -1 && s !== ans) return null; }
  if (rule !== 'count' && symF[rule](grids[ans])) return null;
  if (rule !== 'count') for (let i = 0; i < 4; i++) if (i !== ans && !symF[rule](grids[i])) return null;
  const ex = { count: `Trois grilles ont ${mCount(grids[(ans + 1) % 4])} cases colorées ; l'intrus en a ${mCount(grids[ans])}.`, vsym: 'Trois grilles sont symétriques par rapport à un axe vertical (gauche = reflet de droite) ; l\'intrus ne l\'est pas.', hsym: 'Trois grilles sont symétriques par rapport à un axe horizontal (haut = reflet du bas) ; l\'intrus ne l\'est pas.', r180: 'Trois grilles sont identiques après un demi-tour (rotation de 180°) ; l\'intrus change.', diag: 'Trois grilles sont symétriques par rapport à une diagonale (haut-gauche → bas-droite) ; l\'intrus ne l\'est pas.' }[rule];
  return build(rng, { cat: 'intrus', diff, prompt: 'Quelle grille est l\'intrus ?', correct: { key: 'a', html: gridSVG(grids[ans], { cs: 22 }) }, distractors: grids.filter((_, i) => i !== ans).map((g, i) => ({ key: 'd' + i, html: gridSVG(g, { cs: 22 }) })), allowDup: true, optClass: 'vis', explain: ex });
});

/* =========================================================
   3. IMAGES À OBSERVER
   ========================================================= */
const sceneSVG = items => `<svg viewBox="0 0 360 220" class="scene" aria-hidden="true">` + items.map(it => `<g transform="translate(${it.x.toFixed(1)},${it.y.toFixed(1)})">${shapeEl(it.shape, it.r || 17, `fill="${COLORS[it.color].h}" stroke="rgba(255,255,255,.75)" stroke-width="1.5"`)}</g>`).join('') + '</svg>';
function scatter(rng, n) { const cells = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) cells.push([r, c]); return rng.sample(cells, n).map(p => ({ x: p[1] * 60 + 30 + rng.int(-7, 7), y: p[0] * 55 + 27 + rng.int(-6, 6) })); }
reg('images', 'count', 1, 5, (rng, diff) => {
  const flash = diff >= 3 && rng.chance(.4);
  const Nn = flash ? [0, 0, 0, 9, 10, 11][diff] : [0, 8, 11, 14, 17, 20][diff];
  const shapes = rng.sample(ALLSH, [0, 3, 4, 5, 5, 5][diff]), cols = rng.sample([0, 1, 2, 3, 4, 5], [0, 3, 4, 4, 5, 5][diff]);
  const items = scatter(rng, Nn).map(p => Object.assign(p, { shape: rng.pick(shapes), color: rng.pick(cols), r: rng.int(16, 19) }));
  const kind = rng.pick(diff === 1 ? ['shape', 'color'] : ['shape', 'color', 'both', 'both']);
  const S = rng.pick(shapes), C = rng.pick(cols);
  const f = kind === 'shape' ? (i => i.shape === S) : kind === 'color' ? (i => i.color === C) : (i => i.shape === S && i.color === C);
  const c = items.filter(f).length; if (c < 2 || c > (flash ? 6 : 8) || (diff >= 3 && c < 3)) return null;
  const sn = SHAPES[S].n;
  const prompt = kind === 'shape' ? `Combien y a-t-il ${de(sn)}${plur(sn)} ?` : kind === 'color' ? `Combien de figures ${plur(COLORS[C].f)} y a-t-il ?` : `Combien y a-t-il ${de(sn)}${shapeName(S, C, true)} ?`;
  return build(rng, { cat: 'images', diff, prompt, visual: sceneSVG(items), flash: flash ? 3 + Math.ceil(Nn / 3) : 0, correct: N(c), distractors: numD(c, [c + 1, c - 1, c + 2, c - 2], true), ordered: true, sorted: true, explain: `En comptant méthodiquement, on en trouve <b>${c}</b>.${kind === 'both' ? ' (Attention : il faut la bonne forme <i>et</i> la bonne couleur.)' : ''}` });
});
reg('images', 'majority', 1, 3, (rng, diff) => {
  const types = rng.sample(ALLSH, 4), m = rng.int(4, 6); const counts = types.map((_, i) => i === 0 ? m : rng.int(1, m - 1));
  const items = []; types.forEach((t, i) => { for (let k = 0; k < counts[i]; k++) items.push({ shape: t }); });
  const pos = scatter(rng, items.length); const cols = rng.sample([0, 1, 2, 3, 4, 5], diff === 1 ? 2 : 4);
  const sc = rng.shuffle(items).map((it, i) => Object.assign({}, pos[i], { shape: it.shape, color: rng.pick(cols), r: rng.int(16, 19) }));
  const names = types.map((t, i) => `${plur(SHAPES[t].n)} : ${counts[i]}`).join(', ');
  return build(rng, { cat: 'images', diff, prompt: 'Quelle forme apparaît le plus souvent ?', visual: sceneSVG(sc), correct: T(cap(plur(SHAPES[types[0]].n))), distractors: types.slice(1).map(t => T(cap(plur(SHAPES[t].n)))), explain: `Décompte : ${names}. Les <b>${plur(SHAPES[types[0]].n)}</b> sont les plus nombreu${SHAPES[types[0]].g === 'f' ? 'ses' : 'x'}.`, optClass: '' });
});
reg('images', 'missing', 1, 5, (rng, diff) => {
  const n = [0, 4, 5, 5, 6, 7][diff]; const shapes = rng.sample(ALLSH, diff >= 3 ? 3 : 8), cols = rng.sample([0, 1, 2, 3, 4, 5], diff >= 3 ? 3 : 5);
  const combos = []; shapes.forEach(s => cols.forEach(c => combos.push({ shape: s, color: c, count: 1 })));
  const A = rng.sample(combos, n), mi = rng.int(0, n - 1), miss = A[mi]; let B = A.filter((_, i) => i !== mi); if (diff >= 2) B = rng.shuffle(B);
  const row = a => `<div class="row">${a.map(itemSVG).join('')}</div>`;
  const vis = `<div class="two"><div class="lab">Avant</div>${row(A)}<div class="lab">Après</div>${row(B)}</div>`;
  const dist = B.map(x => ({ key: itemKey(x), html: itemSVG(x) }));
  return build(rng, { cat: 'images', diff, prompt: 'Quelle figure a disparu entre « Avant » et « Après » ?', visual: vis, correct: { key: itemKey(miss), html: itemSVG(miss) }, distractors: dist, optClass: 'vis', explain: `La figure qui n'apparaît plus est le <b>${shapeName(miss.shape, miss.color)}</b>.` });
});

/* =========================================================
   4. FIGURES À COMPLÉTER
   ========================================================= */
reg('figures', 'matrix', 1, 5, (rng, diff) => {
  const act = { shape: true, color: diff >= 2, count: diff >= 3, rot: diff >= 4 };
  if (diff === 3 && rng.chance(.5)) { act.count = false; act.rot = true; }
  if (diff === 5) { act.count = true; act.rot = true; }
  const shapes = rng.sample(ALLSH, 3), cols = rng.sample([0, 1, 2, 3, 4, 5], 3);
  const clsA = [[1, 1], [2, 2]], clsB = [[1, 2], [2, 1]]; const flip = rng.chance(.5);
  const ps = rng.pick(flip ? clsA : clsB), pc = rng.pick(flip ? clsB : clsA);
  const cntByCol = rng.chance(.5), rotByCol = !cntByCol;
  const cell = (r, c) => ({ shape: act.shape ? shapes[(ps[0] * r + ps[1] * c) % 3] : shapes[0], color: act.color ? cols[(pc[0] * r + pc[1] * c) % 3] : cols[0], count: act.count ? (cntByCol ? c : r) + 1 : 1, rot: act.rot ? 90 * (rotByCol ? c : r) : 0, needle: act.rot });
  const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!(r === 2 && c === 2)) cells.push(itemSVG(cell(r, c)));
  const ans = cell(2, 2); const alt = { shape: shapes.filter(s => s !== ans.shape), color: (act.color ? cols : [0, 1, 2, 3, 4, 5]).filter(s => s !== ans.color), count: [1, 2, 3].filter(s => s !== ans.count), rot: [0, 90, 180, 270].filter(s => s !== ans.rot) };
  const keys = Object.keys(act).filter(k => act[k]); const dist = [];
  keys.forEach(k => alt[k].forEach(v => dist.push(Object.assign({}, ans, { [k]: v }))));
  const singles = rng.shuffle(dist.slice()); const doubles = [];
  const mk2 = keys.concat(keys.includes('color') ? [] : ['color']).concat(keys.includes('count') ? [] : ['count']);
  for (let i = 0; i < 8; i++) { const m = Object.assign({}, ans); const ks = rng.sample(mk2, Math.min(2, mk2.length)); ks.forEach(k => m[k] = rng.pick(alt[k])); doubles.push(m); }
  const all = singles.concat(doubles).map(x => ({ key: itemKey(x), html: itemSVG(x) }));
  const lines = []; if (act.shape) lines.push('chaque ligne et chaque colonne contiennent les trois formes, une seule fois'); if (act.color) lines.push('de même pour les trois couleurs'); if (act.count) lines.push(`le nombre d'éléments ${cntByCol ? 'augmente de gauche à droite (1, 2, 3)' : 'augmente de haut en bas (1, 2, 3)'}`); if (act.rot) lines.push(`le repère blanc tourne d'un quart de tour ${rotByCol ? 'de colonne en colonne' : 'de ligne en ligne'}`);
  return build(rng, { cat: 'figures', diff, prompt: 'Quelle figure complète la grille ?', visual: `<div class="mtx">${cells.map(c => `<div class="mc">${c}</div>`).join('')}<div class="mc q">?</div></div>`, correct: { key: itemKey(ans), html: itemSVG(ans) }, distractors: all, ordered: true, optClass: 'vis', explain: `Règles : ${lines.join(' ; ')}. La case manquante est donc un <b>${shapeName(ans.shape, ans.color)}</b>${act.count ? ' (×' + ans.count + ')' : ''}.` });
});
let LAT = null;
function lat4() { if (LAT) return LAT; LAT = []; const g = Array(16).fill(-1); (function rec(i) { if (i === 16) { LAT.push(g.slice()); return; } const r = i >> 2, c = i & 3; for (let v = 0; v < 4; v++) { let ok = true; for (let k = 0; k < c; k++) if (g[r * 4 + k] === v) ok = false; for (let k = 0; k < r; k++) if (g[k * 4 + c] === v) ok = false; if (ok) { g[i] = v; rec(i + 1); g[i] = -1; } } })(0); return LAT; }
reg('figures', 'sudoku', 2, 5, (rng, diff) => {
  const L = lat4(), sol = rng.pick(L), t = rng.int(0, 15); const g = [0, 0, 11, 10, 9, 8][diff];
  const syms = rng.shuffle(ALLSH).slice(0, 4).map((s, i) => ({ shape: s, color: [0, 1, 2, 3][i], count: 1 })); const sh = rng.shuffle([0, 1, 2, 3]); syms.forEach((s, i) => s.color = sh[i]);
  for (let a = 0; a < 40; a++) {
    const given = rng.sample([...Array(16).keys()].filter(i => i !== t), g); const cons = L.filter(s => given.every(i => s[i] === sol[i]));
    if (cons.every(s => s[t] === sol[t])) {
      const cells = []; for (let i = 0; i < 16; i++) cells.push(i === t ? '<div class="mc q">?</div>' : given.includes(i) ? `<div class="mc">${itemSVG(syms[sol[i]])}</div>` : '<div class="mc e"></div>');
      const r = t >> 2, c = t & 3; const inRow = [0, 1, 2, 3].filter(k => k !== c && given.includes(r * 4 + k)).map(k => sol[r * 4 + k]), inCol = [0, 1, 2, 3].filter(k => k !== r && given.includes(k * 4 + c)).map(k => sol[k * 4 + c]);
      const left = [0, 1, 2, 3].filter(v => !inRow.includes(v) && !inCol.includes(v));
      const ex = `Chaque ligne et chaque colonne contiennent les 4 figures exactement une fois. ${left.length === 1 ? `Pour la case « ? », la ligne contient déjà ${inRow.length} figure(s) et la colonne ${inCol.length} : il ne reste que le <b>${shapeName(syms[sol[t]].shape, syms[sol[t]].color)}</b>.` : `En enchaînant les déductions case par case, on trouve que « ? » est un <b>${shapeName(syms[sol[t]].shape, syms[sol[t]].color)}</b>.`}`;
      return build(rng, { cat: 'figures', diff, prompt: 'Chaque ligne et chaque colonne contiennent une fois chaque figure. Que cache le « ? » ?', visual: `<div class="mtx m4">${cells.join('')}</div>`, correct: { key: 's' + sol[t], html: itemSVG(syms[sol[t]]) }, distractors: [0, 1, 2, 3].filter(v => v !== sol[t]).map(v => ({ key: 's' + v, html: itemSVG(syms[v]) })), optClass: 'vis', explain: ex });
    }
  }
  return null;
});

/* =========================================================
   5. SUITES DE SYMBOLES
   ========================================================= */
reg('symboles', 'periodic', 1, 5, (rng, diff) => {
  const P = [0, [2, 1, 1], [3, 1, 1], [2, 3, 1], [3, 2, 2], [2, 3, 3]][diff]; const [ps, pc, pn] = P;
  const shapes = rng.sample(ALLSH, ps), cols = rng.sample([0, 1, 2, 3, 4, 5], Math.max(pc, 1)); const cnt = diff >= 4 ? [1, 2, 3].slice(0, pn) : [1];
  const it = i => ({ shape: shapes[i % ps], color: cols[(diff === 2 ? i : i) % cols.length], count: cnt[(i + (diff === 5 ? 1 : 0)) % cnt.length] });
  if (diff === 2) { /* forme + couleur varient ensemble */ }
  const per = ps === pc || diff === 2 ? ps : ps * pc / (function g(a, b) { return b ? g(b, a % b) : a; })(ps, pc);
  const n = diff === 1 ? 5 : diff === 2 ? 7 : 8; const seq = []; for (let i = 0; i < n; i++) seq.push(it(i));
  const ans = it(n);
  const dist = []; const keys = ['shape', 'color'].concat(diff >= 4 ? ['count'] : []);
  const pools = { shape: diff <= 2 ? ALLSH.slice(0, 5) : shapes, color: diff <= 2 || cols.length < 2 ? [0, 1, 2, 3, 4, 5] : cols, count: [1, 2, 3] };
  for (let i = 1; i < 6; i++) { const x = it(n + i); dist.push(x); }
  keys.forEach(k => pools[k].forEach(v => { if (v !== ans[k]) dist.push(Object.assign({}, ans, { [k]: v })); }));
  const periodTxt = diff === 1 ? 'Deux formes alternent.' : diff === 2 ? `Les ${ps} figures se répètent toujours dans le même ordre.` : `La forme revient tous les ${ps} termes${pc > 1 ? ', la couleur tous les ' + pc : ''}${diff >= 4 ? ', le nombre d\'éléments suit lui aussi son propre rythme' : ''} : on les suit séparément.`;
  return build(rng, { cat: 'symboles', diff, prompt: 'Quel symbole vient ensuite ?', visual: seqV(seq.map(itemSVG)), correct: { key: itemKey(ans), html: itemSVG(ans) }, distractors: dist.map(x => ({ key: itemKey(x), html: itemSVG(x) })), ordered: false, optClass: 'vis', explain: `${periodTxt} Le terme n°${n + 1} est le <b>${shapeName(ans.shape, ans.color)}${ans.count > 1 ? ' (×' + ans.count + ')' : ''}</b>.` });
});
reg('symboles', 'growth', 2, 3, (rng, diff) => {
  const a = rng.pick([1, 2]), cols = rng.sample([0, 1, 2, 3, 4, 5], 2), shapes = rng.sample(ALLSH, 2); const seq = [];
  for (let i = 0; i < 4; i++) seq.push({ shape: diff === 3 ? shapes[i % 2] : shapes[0], color: cols[i % 2], count: a + i });
  const ans = { shape: diff === 3 ? shapes[0] : shapes[0], color: cols[0], count: a + 4 };
  const dist = [{ shape: ans.shape, color: ans.color, count: ans.count - 1 }, { shape: ans.shape, color: ans.color, count: ans.count + (ans.count < 6 ? 1 : -2) }, { shape: ans.shape, color: cols[1], count: ans.count }, { shape: shapes[1], color: ans.color, count: ans.count }, { shape: shapes[1], color: cols[1], count: ans.count }, { shape: ans.shape, color: cols[1], count: ans.count - 1 }];
  return build(rng, { cat: 'symboles', diff, prompt: 'Quelle figure vient ensuite ?', visual: seqV(seq.map(itemSVG)), correct: { key: itemKey(ans), html: itemSVG(ans) }, distractors: dist.map(x => ({ key: itemKey(x), html: itemSVG(x) })), optClass: 'vis', explain: `Le nombre d'éléments augmente de 1 à chaque étape${diff === 3 ? ' et la forme alterne' : ''}, et la couleur alterne. Ensuite : <b>${ans.count} ${SHAPES[ans.shape].n}${ans.count > 1 ? 's' : ''} ${ans.count > 1 ? plur(COLORS[ans.color][SHAPES[ans.shape].g === 'f' ? 'f' : 'm']) : COLORS[ans.color][SHAPES[ans.shape].g === 'f' ? 'f' : 'm']}</b>.` });
});
reg('symboles', 'arrowrot', 2, 5, (rng, diff) => {
  const col = rng.int(0, 5), a0 = rng.int(0, 7) * 45; let steps;
  if (diff === 2) steps = Array(5).fill(rng.pick([90, -90])); else if (diff === 3) steps = Array(5).fill(rng.pick([45, -45, 90])); else if (diff === 4) steps = Array(5).fill(rng.pick([135, -135, 45, -45])); else steps = [45, 90, 135, 180, 225];
  const ang = [a0]; for (let i = 0; i < 5; i++) ang.push(((ang[i] + steps[i]) % 360 + 360) % 360);
  const mk = a => ({ shape: 'arrow', color: col, count: 1, rot: a }); const ans = ang[5], md = a => ((a % 360) + 360) % 360;
  const dist = [md(ans + 45), md(ans - 45), md(ans + 90), md(ans - 90), md(ans + 180), md(ang[4] + steps[3])].map(a => ({ key: 'r' + a, html: itemSVG(mk(a)) }));
  const unit = Math.abs(steps[0]), dirTxt = steps[0] > 0 ? 'dans le sens des aiguilles d\'une montre' : 'dans le sens inverse des aiguilles d\'une montre';
  const ex = diff === 5 ? `La flèche tourne de 45°, puis 90°, 135°, 180°… (la rotation augmente de 45° à chaque fois). La prochaine rotation est de 225°.` : `La flèche tourne de ${unit}° ${dirTxt} à chaque étape.`;
  return build(rng, { cat: 'symboles', diff, prompt: 'Dans quelle direction pointe la flèche suivante ?', visual: seqV(ang.slice(0, 5).map(a => itemSVG(mk(a)))), correct: { key: 'r' + ans, html: itemSVG(mk(ans)) }, distractors: dist, optClass: 'vis', explain: ex });
});
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
reg('symboles', 'letters', 2, 5, (rng, diff) => {
  let idx = []; let ex;
  if (diff === 2) { const s = rng.int(2, 3), a = rng.int(0, 10); idx = [0, 1, 2, 3, 4, 5].map(i => a + i * s); ex = `On avance de ${s} lettres à chaque fois dans l'alphabet.`; }
  else if (diff === 3) { const [x, y] = rng.pick([[1, 3], [2, 3], [1, 2], [2, 4]]), a = rng.int(0, 5); idx = [a]; for (let i = 0; i < 6; i++) idx.push(idx[i] + (i % 2 ? y : x)); ex = `Les sauts alternent : +${x}, +${y}, +${x}, +${y}…`; }
  else if (diff === 4) { const a = rng.int(0, 6); idx = [a]; for (let i = 0; i < 5; i++) idx.push(idx[i] + i + 1); ex = `Les sauts grandissent : +1, +2, +3, +4, +5…`; }
  else { const a = rng.int(0, 25); idx = [a]; for (let i = 0; i < 5; i++) idx.push(idx[i] + 2 * (i + 1)); idx = idx.map(v => v % 26); ex = `Les sauts valent +2, +4, +6, +8, +10 (après Z, on reprend à A).`; }
  const L = idx.map(v => ABC[v % 26]); const shown = L.slice(0, L.length - 1), ans = L[L.length - 1]; const ai = idx[idx.length - 1] % 26;
  const dist = [1, -1, 2, -2, 3].map(k => ABC[((ai + k) % 26 + 26) % 26]).map(x => T(x));
  return build(rng, { cat: 'symboles', diff, prompt: 'Quelle lettre complète la suite ?', visual: seqV(shown, 'letters'), correct: T(ans), distractors: dist, optClass: 'big', explain: `${ex} La lettre suivante est <b>${ans}</b>.` });
});
const RING = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0]];
function dotGrid(p) { let s = '<svg viewBox="0 0 66 66" class="dot3" aria-hidden="true">'; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const on = RING[p][0] === r && RING[p][1] === c; s += `<rect x="${c * 22 + 2}" y="${r * 22 + 2}" width="18" height="18" rx="4" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.35)"/>`; if (on) s += `<circle cx="${c * 22 + 11}" cy="${r * 22 + 11}" r="7" fill="#ffcf4a" stroke="#fff" stroke-width="1.5"/>`; } return s + '</svg>'; }
reg('symboles', 'dotmove', 3, 5, (rng, diff) => {
  const p = [rng.int(0, 7)]; let steps;
  if (diff === 5) steps = [1, 2, 3, 4, 5]; else { const s = rng.pick([1, 2, 3]) * (rng.chance(.5) ? 1 : -1); steps = Array(5).fill(s); }
  for (let i = 0; i < 5; i++) p.push(((p[i] + steps[i]) % 8 + 8) % 8);
  const ans = p[5]; const dist = [1, -1, 2, -2, 3, 4].map(k => ((ans + k) % 8 + 8) % 8);
  const ex = diff === 5 ? 'Le point avance sur le contour d\'1 case, puis 2, puis 3, puis 4 : la suivante est un saut de 5 cases (dans le sens des aiguilles d\'une montre).' : `Le point fait le tour du contour de ${Math.abs(steps[0])} case${Math.abs(steps[0]) > 1 ? 's' : ''} à chaque étape, ${steps[0] > 0 ? 'dans le sens des aiguilles d\'une montre' : 'dans le sens inverse'}.`;
  return build(rng, { cat: 'symboles', diff, prompt: 'Où se trouve le point à l\'étape suivante ?', visual: seqV(p.slice(0, 5).map(dotGrid)), correct: { key: 'p' + ans, html: dotGrid(ans) }, distractors: dist.map(x => ({ key: 'p' + x, html: dotGrid(x) })), optClass: 'vis', explain: ex });
});

})(typeof window !== 'undefined' ? window : globalThis);
