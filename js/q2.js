/* 100 % Cerveau — moteur de questions (partie 2) : déduction, maths, rotations, spatial, règles + API */
(function (root) {
'use strict';
const CC = root.CC, H = CC.H, G = CC.G;
const { COLORS, SHAPES, ALLSH, plur, cap, shapeName, shapeEl, itemSVG, ico, itemKey, mClone, flipH, flipV, transpose, rotCW, rotCCW, rot180, mKey, mCount, randGrid, gridSVG, N, T, numD, build, reg, poly } = H;
const range = n => [...Array(n).keys()];
const permCache = {};
function permsOf(n) { if (permCache[n]) return permCache[n]; const out = []; (function rec(a, rest) { if (!rest.length) { out.push(a); return; } rest.forEach((x, i) => rec(a.concat(x), rest.slice(0, i).concat(rest.slice(i + 1)))); })([], range(n)); return permCache[n] = out; }
const NAMES = ['Ana', 'Ben', 'Cléo', 'Dan', 'Eva', 'Félix', 'Gaël', 'Hugo', 'Inès', 'Jade', 'Karim', 'Lola', 'Maya', 'Noé', 'Rose', 'Sacha'];
const clueList = arr => `<ul class="clues">${arr.map(x => `<li>${x}</li>`).join('')}</ul>`;

/* =========================================================
   6. ÉNIGMES DE DÉDUCTION
   ========================================================= */
const THEMES = [
  { hi: (a, b) => `${a} a terminé la course avant ${b}.`, lo: (a, b) => `${a} a terminé la course après ${b}.`, first: 'Qui a terminé la course en premier ?', last: 'Qui a terminé la course en dernier ?', kth: k => `Qui a terminé la course à la ${k}ᵉ place ?`, intro: 'Une course de quelques amis.' },
  { hi: (a, b) => `${a} est devant ${b} dans la file.`, lo: (a, b) => `${a} est derrière ${b} dans la file.`, first: 'Qui est en tête de la file ?', last: 'Qui est en dernière position dans la file ?', kth: k => `Qui est en ${k}ᵉ position dans la file (en partant de la tête) ?`, intro: 'Une file d\'attente.' },
  { hi: (a, b) => `${a} a plus de billes que ${b}.`, lo: (a, b) => `${a} a moins de billes que ${b}.`, first: 'Qui a le plus de billes ?', last: 'Qui a le moins de billes ?', kth: k => `Qui a le ${k}ᵉ plus grand nombre de billes ?`, intro: 'Une partie de billes.' },
  { hi: (a, b) => `${a} habite plus haut que ${b}.`, lo: (a, b) => `${a} habite plus bas que ${b}.`, first: 'Qui habite le plus haut ?', last: 'Qui habite le plus bas ?', kth: k => `Qui habite au ${k}ᵉ étage en partant du haut ?`, intro: 'Des voisins d\'un même immeuble, chacun à un étage différent.' }
];
reg('deduction', 'order', 1, 5, (rng, diff) => {
  const n = diff <= 3 ? 4 : 5, names = rng.sample(NAMES, n), th = rng.pick(THEMES), PM = permsOf(n);
  const r = diff === 1 ? rng.pick([0, n - 1]) : diff === 2 ? rng.pick([0, n - 1, 1]) : rng.int(0, n - 1);
  const det = stm => { const cons = PM.filter(p => stm.every(s => p[s[0]] < p[s[1]])); const who = new Set(cons.map(p => p.indexOf(r))); return { ok: who.size === 1, cons }; };
  let stm = [];
  if (diff === 1) for (let i = 0; i < n - 1; i++) stm.push([i, i + 1]);
  else {
    const pairs = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
    for (const p of rng.shuffle(pairs)) { stm.push(p); if (det(stm).ok) break; if (stm.length > n + 1) return null; }
    if (!det(stm).ok) return null; if (diff >= 3 && stm.length < n - 1) return null;
  }
  const d = det(stm); const lines = rng.shuffle(stm).map(([i, j]) => rng.chance(.5) ? th.hi(names[i], names[j]) : th.lo(names[j], names[i]));
  const q = r === 0 ? th.first : r === n - 1 ? th.last : th.kth(r + 1);
  const dist = names.filter((_, i) => i !== r).map(x => T(x));
  const full = d.cons.length === 1 ? ` Classement complet : ${names.join(' → ')}.` : '';
  return build(rng, { cat: 'deduction', diff, prompt: q, visual: `<div class="intro">${th.intro}</div>` + clueList(lines), correct: T(names[r]), distractors: dist, explain: `En assemblant les indications, la réponse est <b>${names[r]}</b>.${full}` });
});
reg('deduction', 'culprit', 3, 5, (rng, diff) => {
  const names = rng.sample(NAMES, 4), deed = rng.pick(['a cassé le vase', 'a mangé le dernier gâteau', 'a éteint la lumière', 'a caché les clés', 'a dessiné sur le mur', 'a ouvert la fenêtre']);
  const kinds = diff >= 4 ? ['is', 'not', 'or'] : ['is', 'not'];
  const st = names.map((_, s) => { const k = rng.pick(kinds); if (k === 'or') { const x = rng.int(0, 3); let y; do { y = rng.int(0, 3); } while (y === x); return { k, x, y, s }; } return { k, x: rng.int(0, 3), s }; });
  const tr = (s, c) => s.k === 'is' ? c === s.x : s.k === 'not' ? c !== s.x : (c === s.x || c === s.y);
  const nm = (x, s) => x === s ? 'moi' : names[x];
  const txt = s => s.k === 'is' ? (s.x === s.s ? "C'est moi." : `C'est ${names[s.x]}.`) : s.k === 'not' ? (s.x === s.s ? "Ce n'est pas moi." : `Ce n'est pas ${names[s.x]}.`) : `C'est ${nm(s.x, s.s)} ou ${nm(s.y, s.s)}.`;
  const conds = [{ t: 'Un seul des quatre dit faux.', ok: t => t === 3 }, { t: 'Un seul des quatre dit vrai.', ok: t => t === 1 }, { t: 'Exactement deux des quatre disent vrai.', ok: t => t === 2 }];
  const cond = rng.pick(conds.slice(0, diff === 3 ? 1 : diff === 4 ? 2 : 3));
  const T4 = c => st.filter(s => tr(s, c)).length; const valid = range(4).filter(c => cond.ok(T4(c)));
  if (valid.length !== 1) return null; const c = valid[0];
  const lines = st.map(s => `<b>${names[s.s]}</b> : « ${txt(s)} »`);
  const ex = range(4).map(k => `Si c'est ${names[k]} : ${T4(k)} déclaration${T4(k) > 1 ? 's' : ''} vraie${T4(k) > 1 ? 's' : ''}`).join(' ; ') + `. Seul <b>${names[c]}</b> respecte la condition « ${cond.t.toLowerCase()} ».`;
  return build(rng, { cat: 'deduction', diff, prompt: `Un seul des quatre amis ${deed}. Chacun fait une déclaration. ${cond.t} Qui est le coupable ?`, visual: clueList(lines), correct: T(names[c]), distractors: names.filter((_, i) => i !== c).map(x => T(x)), explain: ex });
});
const SETS = [
  { items: ['le chat', 'le chien', 'le poisson', 'le lapin'], pos: 'possède', neg: 'ne possède pas', q: i => `Qui possède ${i} ?`, intro: 'Chacun possède un animal différent.' },
  { items: ['le judo', 'le tennis', 'la danse', 'la natation'], pos: 'pratique', neg: 'ne pratique pas', q: i => `Qui pratique ${i} ?`, intro: 'Chacun pratique un sport différent.' },
  { items: ['la pomme', 'la poire', 'la banane', 'la fraise'], pos: 'a choisi', neg: "n'a pas choisi", q: i => `Qui a choisi ${i} ?`, intro: 'Chacun a choisi un fruit différent.' },
  { items: ['le thé', 'le café', 'le jus', 'le lait'], pos: 'boit', neg: 'ne boit pas', q: i => `Qui boit ${i} ?`, intro: 'Chacun boit une boisson différente.' }
];
reg('deduction', 'assign', 1, 5, (rng, diff) => {
  const np = diff === 1 ? 3 : 4, S = rng.pick(SETS), names = rng.sample(NAMES, np), items = S.items.slice(0, np), PM = permsOf(np);
  const truth = rng.pick(PM); const qi = rng.int(0, np - 1); const target = truth.indexOf(qi);
  const pool = []; for (let p = 0; p < np; p++) for (let i = 0; i < np; i++) { if (truth[p] === i) { if (i !== qi && rng.chance(diff <= 2 ? .45 : .12)) pool.push({ p, i, pos: true }); } else pool.push({ p, i, pos: false }); }
  const clues = []; const det = () => { const cons = PM.filter(a => clues.every(c => c.pos ? a[c.p] === c.i : a[c.p] !== c.i)); return new Set(cons.map(a => a.indexOf(qi))).size === 1; };
  for (const c of rng.shuffle(pool)) { clues.push(c); if (det()) break; if (clues.length > 6) return null; }
  if (!det() || clues.length < 2) return null;
  const lines = rng.shuffle(clues).map(c => `${names[c.p]} ${c.pos ? S.pos : S.neg} ${items[c.i]}.`);
  let correct, dist; if (np === 3) { correct = T(names[target]); dist = names.filter((_, i) => i !== target).map(T).concat([T('On ne peut pas savoir')]); } else { correct = T(names[target]); dist = names.filter((_, i) => i !== target).map(T); }
  return build(rng, { cat: 'deduction', diff, prompt: S.q(items[qi]), visual: `<div class="intro">${S.intro}</div>` + clueList(lines), correct, distractors: dist, explain: `En éliminant les possibilités une à une, on trouve que ${items[qi]} appartient à <b>${names[target]}</b>.` });
});
reg('deduction', 'number', 1, 5, (rng, diff) => {
  const lo = 10, hi = diff === 1 ? 59 : 99, target = rng.int(lo + 2, hi - 1); const t = target, u = t % 10, d = Math.floor(t / 10);
  const P = [];
  P.push({ t: 'Il est pair.', f: n => n % 2 === 0, ok: t % 2 === 0 }, { t: 'Il est impair.', f: n => n % 2 === 1, ok: t % 2 === 1 });
  [3, 4, 5, 6, 7, 9].forEach(k => { P.push({ t: `C'est un multiple de ${k}.`, f: n => n % k === 0, ok: t % k === 0 }); if (diff >= 3) P.push({ t: `Ce n'est pas un multiple de ${k}.`, f: n => n % k !== 0, ok: t % k !== 0 }); });
  [-8, -3, 3, 8, 12, -15, 15].forEach(k => { const x = Math.round(t / 5) * 5 + k; if (x > lo && x < hi) { P.push({ t: `Il est supérieur à ${x}.`, f: n => n > x, ok: t > x }, { t: `Il est inférieur à ${x}.`, f: n => n < x, ok: t < x }); } });
  P.push({ t: `Son chiffre des unités est ${u}.`, f: n => n % 10 === u, ok: true }, { t: `Son chiffre des dizaines est ${d}.`, f: n => Math.floor(n / 10) === d, ok: true });
  P.push({ t: 'Son chiffre des dizaines est plus grand que celui des unités.', f: n => Math.floor(n / 10) > n % 10, ok: d > u }, { t: 'Son chiffre des unités est plus grand que celui des dizaines.', f: n => n % 10 > Math.floor(n / 10), ok: u > d });
  if (diff >= 2) P.push({ t: `La somme de ses chiffres vaut ${d + u}.`, f: n => Math.floor(n / 10) + n % 10 === d + u, ok: true }, { t: `La somme de ses chiffres est ${(d + u) % 2 ? 'impaire' : 'paire'}.`, f: n => (Math.floor(n / 10) + n % 10) % 2 === (d + u) % 2, ok: true });
  if (diff >= 4) P.push({ t: "C'est un nombre premier.", f: n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }, ok: (() => { for (let i = 2; i * i <= t; i++) if (t % i === 0) return false; return true; })() }, { t: "C'est un carré parfait.", f: n => Number.isInteger(Math.sqrt(n)), ok: Number.isInteger(Math.sqrt(t)) }, { t: 'Le produit de ses chiffres est ' + d * u + '.', f: n => Math.floor(n / 10) * (n % 10) === d * u, ok: true });
  const easy = diff === 1 ? P.filter(p => /pair|multiple de [345]|supérieur|inférieur|unités est|dizaines est/.test(p.t) && !/somme/.test(p.t)) : P;
  const pool = rng.shuffle(easy.filter(p => p.ok)); const chosen = []; let cands = range(hi - lo + 1).map(i => lo + i);
  for (const p of pool) { const nc = cands.filter(p.f); if (nc.length === cands.length) continue; chosen.push(p); cands = nc; if (cands.length === 1) break; if (chosen.length >= 5) return null; }
  if (cands.length !== 1 || cands[0] !== t || chosen.length < 3) return null;
  const miss = {}; for (let n = lo; n <= hi; n++) { if (n === t) continue; const fails = chosen.filter(p => !p.f(n)); if (fails.length === 1) (miss[n] = fails[0]); }
  let near = Object.keys(miss).map(Number); near = rng.shuffle(near).slice(0, 3);
  const fill = [t + 1, t - 1, t + 10, t - 10, t + 2].filter(x => x >= lo && x <= hi && x !== t && !near.includes(x));
  while (near.length < 3 && fill.length) near.push(fill.shift());
  const why = near.map(n => { const f = chosen.find(p => !p.f(n)); return f ? `${n} ne convient pas (« ${f.t.replace(/\.$/, '').toLowerCase()} » est faux)` : ''; }).filter(Boolean).join(' ; ');
  return build(rng, { cat: 'deduction', diff, prompt: `Je pense à un nombre entre ${lo} et ${hi}. Quel est-il ?`, visual: clueList(chosen.map(p => p.t)), correct: N(t), distractors: near.map(N), sorted: true, ordered: true, explain: `Seul <b>${t}</b> respecte tous les indices. ${why}.` });
});

/* =========================================================
   7. LOGIQUE MATHÉMATIQUE
   ========================================================= */
const ic = (s, v) => ico(s.shape, s.color);
reg('maths', 'symbols', 1, 5, (rng, diff) => {
  const sh = rng.sample(['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon'], 3), co = rng.sample([0, 1, 2, 3, 4, 5], 3);
  const S = sh.map((s, i) => ({ shape: s, color: co[i] })); const [A, B, C] = S;
  const mx = diff === 1 ? 6 : 9, v = { A: rng.int(2, mx), B: rng.int(2, mx), C: rng.int(2, mx) };
  const k = rng.int(2, diff >= 4 ? 4 : 3);
  const rep = (s, m) => Array(m).fill(ic(s)).join(' + ');
  const e2 = rng.pick([
    { l: 1, h: `${ic(A)} + ${ic(B)}`, f: x => x.A + x.B }, { l: 1, h: `${ic(A)} + ${ic(B)} + ${ic(B)}`, f: x => x.A + 2 * x.B }, { l: 2, h: `${ic(A)} × ${ic(B)}`, f: x => x.A * x.B },
    { l: 3, h: `${ic(B)} − ${ic(A)}`, f: x => x.B - x.A }, { l: 4, h: `${ic(A)} × ${ic(B)} + ${ic(A)}`, f: x => x.A * x.B + x.A }]);
  const e3 = rng.pick([
    { l: 1, h: `${ic(B)} + ${ic(C)}`, f: x => x.B + x.C }, { l: 2, h: `${ic(C)} + ${ic(C)} + ${ic(B)}`, f: x => 2 * x.C + x.B }, { l: 2, h: `${ic(B)} × ${ic(C)}`, f: x => x.B * x.C },
    { l: 3, h: `${ic(A)} + ${ic(B)} + ${ic(C)}`, f: x => x.A + x.B + x.C }, { l: 3, h: `${ic(C)} − ${ic(B)}`, f: x => x.C - x.B }, { l: 5, h: `${ic(A)} × ${ic(C)} − ${ic(B)}`, f: x => x.A * x.C - x.B }]);
  const qs = [
    { l: 1, h: `${ic(B)} + ${ic(B)}`, f: x => 2 * x.B }, { l: 1, h: `${ic(A)} + ${ic(B)} + ${ic(B)}`, f: x => x.A + 2 * x.B },
    { l: 2, h: `${ic(A)} + ${ic(B)} + ${ic(C)}`, f: x => x.A + x.B + x.C }, { l: 2, h: `${ic(C)} + ${ic(C)}`, f: x => 2 * x.C },
    { l: 3, h: `${ic(A)} × ${ic(C)}`, f: x => x.A * x.C }, { l: 3, h: `${ic(B)} × ${ic(C)} + ${ic(A)}`, f: x => x.B * x.C + x.A },
    { l: 4, h: `(${ic(A)} + ${ic(C)}) × ${ic(B)}`, f: x => (x.A + x.C) * x.B }, { l: 5, h: `${ic(A)} × ${ic(B)} × ${ic(C)}`, f: x => x.A * x.B * x.C }, { l: 5, h: `${ic(C)} × ${ic(C)} − ${ic(A)}`, f: x => x.C * x.C - x.A }];
  const q = rng.pick(qs.filter(x => x.l <= diff && x.l >= diff - 2));
  if (diff >= 2 && (e2.l > diff + 1 || e3.l > diff + 1)) return null; if (diff === 1 && (e2.l > 1)) return null;
  const useC = diff >= 2; const eqs = [{ h: rep(A, k), val: k * v.A, f: x => k * x.A }, { h: e2.h, val: e2.f(v), f: e2.f }];
  if (useC) eqs.push({ h: e3.h, val: e3.f(v), f: e3.f });
  if (!useC && /ic\(C\)/.test('') ) return null;
  if (!useC && q.h.includes(ico(C.shape, C.color))) return null;
  if (eqs.some(e => e.val <= 0 || e.val > 200)) return null; const ans = q.f(v); if (ans <= 0 || ans > 400) return null;
  // vérification par force brute : valeur de la question unique
  const set = new Set(); for (let a = 1; a <= 20; a++) for (let b = 1; b <= 20; b++) for (let c = 1; c <= (useC ? 20 : 1); c++) { const x = { A: a, B: b, C: useC ? c : v.C }; if (eqs.every(e => e.f(x) === e.val)) set.add(q.f(x)); }
  if (set.size !== 1 || !set.has(ans)) return null;
  const lines = eqs.map(e => `<div class="eq">${e.h} <b>=</b> ${e.val}</div>`).join('') + `<div class="eq ask">${q.h} <b>=</b> ?</div>`;
  const ex = `${rep(A, k)} = ${eqs[0].val} donc ${ic(A)} = ${v.A}. ` + `Ligne 2 : ${ic(B)} = ${v.B}. ` + (useC ? `Ligne 3 : ${ic(C)} = ${v.C}. ` : '') + `Finalement ${q.h} = <b>${ans}</b>.`;
  return build(rng, { cat: 'maths', diff, prompt: 'Chaque symbole représente toujours le même nombre. Que vaut la dernière ligne ?', visual: `<div class="eqs">${lines}</div>`, correct: N(ans), distractors: numD(ans, [ans + v.A, ans - v.B, ans + 2, ans - 2], true), ordered: true, sorted: true, explain: ex });
});
const RULES = [
  { t: 'a × b', f: (a, b) => a * b, l: 1 }, { t: 'a + 2b', f: (a, b) => a + 2 * b, l: 1 }, { t: '2a + b', f: (a, b) => 2 * a + b, l: 1 }, { t: '2a + 2b', f: (a, b) => 2 * a + 2 * b, l: 1 },
  { t: 'a × b + a', f: (a, b) => a * b + a, l: 2 }, { t: 'a × b + b', f: (a, b) => a * b + b, l: 2 }, { t: 'a × b + 1', f: (a, b) => a * b + 1, l: 2 }, { t: '3a + b', f: (a, b) => 3 * a + b, l: 2 }, { t: 'a + 3b', f: (a, b) => a + 3 * b, l: 2 },
  { t: 'a² + b', f: (a, b) => a * a + b, l: 3 }, { t: 'a + b²', f: (a, b) => a + b * b, l: 3 }, { t: 'a² − b', f: (a, b) => a * a - b, l: 3 }, { t: 'a × b − a', f: (a, b) => a * b - a, l: 3 }, { t: 'a × b − b', f: (a, b) => a * b - b, l: 3 },
  { t: 'a² + b²', f: (a, b) => a * a + b * b, l: 4 }, { t: '(a + b)²', f: (a, b) => (a + b) * (a + b), l: 4 }, { t: 'a × (a + b)', f: (a, b) => a * (a + b), l: 4 }, { t: 'b × (a + b)', f: (a, b) => b * (a + b), l: 4 },
  { t: 'a² + a × b', f: (a, b) => a * a + a * b, l: 5 }, { t: 'a × b + a + b', f: (a, b) => a * b + a + b, l: 5 }, { t: '(a − b)² + a', f: (a, b) => (a - b) * (a - b) + a, l: 5 }, { t: '2a × b − a', f: (a, b) => 2 * a * b - a, l: 5 }
];
reg('maths', 'rule', 2, 5, (rng, diff) => {
  const cand = RULES.filter(r => r.l <= diff && r.l >= diff - 1 && (diff > 2 || r.l >= 1)); const R = rng.pick(cand);
  const pairs = []; const seen = new Set(); while (pairs.length < 4) { const a = rng.int(2, 9), b = rng.int(2, 9); if (seen.has(a + ',' + b) || a === b) continue; seen.add(a + ',' + b); pairs.push([a, b]); }
  const ex = pairs.slice(0, 3), qp = pairs[3]; const ans = R.f(qp[0], qp[1]); if (ans <= 0 || ans > 200 || ex.some(p => R.f(p[0], p[1]) <= 0)) return null;
  const cons = RULES.filter(r => ex.every(p => r.f(p[0], p[1]) === R.f(p[0], p[1])));
  if (cons.some(r => r.f(qp[0], qp[1]) !== ans)) return null;
  const traps = RULES.filter(r => r !== R).map(r => r.f(qp[0], qp[1])).filter(x => x > 0 && x !== ans);
  const rows = ex.map(p => `<div class="rule"><span class="pair">${p[0]}<i>|</i>${p[1]}</span><i class="arr">→</i><span class="out">${R.f(p[0], p[1])}</span></div>`).join('') + `<div class="rule ask"><span class="pair">${qp[0]}<i>|</i>${qp[1]}</span><i class="arr">→</i><span class="out">?</span></div>`;
  return build(rng, { cat: 'maths', diff, prompt: 'Une machine transforme chaque paire de nombres avec la même règle secrète. Que sort-elle pour la dernière paire ?', visual: `<div class="rules">${rows}</div>`, correct: N(ans), distractors: rng.shuffle(traps).map(N).concat(numD(ans, [ans + 1, ans - 1], true)), ordered: true, sorted: true, explain: `La règle est « ${R.t} » (a = premier nombre, b = second). Pour ${qp[0]} et ${qp[1]} : <b>${ans}</b>.` });
});
const LOSHU = [[2, 7, 6], [9, 5, 1], [4, 3, 8]];
function dihedral(m, i) { let x = m; if (i & 4) x = flipH(x); for (let k = 0; k < (i & 3); k++) x = rotCW(x); return x; }
reg('maths', 'magic', 1, 5, (rng, diff) => {
  const k = diff === 1 ? 1 : rng.int(1, 3), c = diff === 1 ? 0 : rng.int(0, 5), base = dihedral(LOSHU, rng.int(0, 7)).map(r => r.map(x => k * x + c));
  const nb = [0, 1, 1, 2, 3, 3][diff], cells = rng.sample(range(9), nb), target = cells[0]; const vmax = 9 * k + c + 2;
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]; const flat = base.flat(); const sols = [];
  const rec = (i, cur) => { if (i === cells.length) { const f = flat.slice(); cells.forEach((cc, j) => f[cc] = cur[j]); const s = f[0] + f[1] + f[2]; if (lines.every(l => f[l[0]] + f[l[1]] + f[l[2]] === s)) sols.push(cur.slice()); return; } for (let v = 0; v <= vmax; v++) { cur.push(v); rec(i + 1, cur); cur.pop(); } };
  rec(0, []); if (!sols.length || !sols.every(s => s[0] === flat[target])) return null;
  const S = 3 * (k * 5 + c); const ans = flat[target];
  const cellsH = flat.map((v, i) => i === target ? '<div class="mc q">?</div>' : cells.includes(i) ? '<div class="mc e"></div>' : `<div class="mc num">${v}</div>`).join('');
  return build(rng, { cat: 'maths', diff, prompt: nb > 1 ? 'Carré magique : toutes les lignes, colonnes et diagonales ont la même somme. Quel nombre cache le « ? » (les cases vides sont inconnues) ?' : 'Carré magique : toutes les lignes, colonnes et diagonales ont la même somme. Quel nombre cache le « ? »', visual: `<div class="mtx num3">${cellsH}</div>`, correct: N(ans), distractors: numD(ans, [ans + k, ans - k, ans + 2 * k], true), ordered: true, sorted: true, explain: `La somme magique est <b>${S}</b> (la case centrale vaut le tiers de cette somme : ${flat[4]}). En complétant une ligne, une colonne ou une diagonale, on trouve <b>${ans}</b>.` });
});
function rankOf(rows) { const m = rows.map(r => r.slice()); let rk = 0; const nC = m[0].length; for (let c = 0; c < nC && rk < m.length; c++) { let p = -1; for (let r = rk; r < m.length; r++) if (Math.abs(m[r][c]) > 1e-9) { p = r; break; } if (p < 0) continue; const t = m[rk]; m[rk] = m[p]; m[p] = t; for (let r = 0; r < m.length; r++) if (r !== rk) { const f = m[r][c] / m[rk][c]; for (let q = c; q < nC; q++) m[r][q] -= f * m[rk][q]; } rk++; } return rk; }
reg('maths', 'pyramid', 1, 5, (rng, diff) => {
  const nb = diff <= 3 ? 3 : 4, hiV = diff <= 2 ? 8 : 12; const base = range(nb).map(() => rng.int(1, hiV));
  const rows = [base.map((_, i) => range(nb).map(j => j === i ? 1 : 0))]; const vals = [base.slice()];
  for (let L = 1; L < nb; L++) { const pr = rows[L - 1], pv = vals[L - 1]; rows.push(range(nb - L).map(j => pr[j].map((x, q) => x + pr[j + 1][q]))); vals.push(range(nb - L).map(j => pv[j] + pv[j + 1])); }
  const cells = []; for (let L = 0; L < nb; L++) for (let j = 0; j < nb - L; j++) cells.push({ L, j, row: rows[L][j], v: vals[L][j] });
  const nKnown = nb === 3 ? 3 : 4; const target = rng.pick(cells);
  for (let a = 0; a < 60; a++) {
    const known = rng.sample(cells.filter(c => c !== target), nKnown);
    const kr = known.map(c => c.row); if (rankOf(kr.concat([target.row])) !== rankOf(kr)) continue;
    if (diff <= 2 && known.some(c => c.L === target.L - 1 && false)) continue;
    const html = []; for (let L = nb - 1; L >= 0; L--) html.push(`<div class="pr">${range(nb - L).map(j => { const c = cells.find(x => x.L === L && x.j === j); return c === target ? '<span class="pc q">?</span>' : known.includes(c) ? `<span class="pc">${c.v}</span>` : '<span class="pc e"></span>'; }).join('')}</div>`);
    return build(rng, { cat: 'maths', diff, prompt: 'Pyramide additive : chaque case est la somme des deux cases situées juste en dessous. Quel nombre cache le « ? »', visual: `<div class="pyr">${html.join('')}</div>`, correct: N(target.v), distractors: numD(target.v, [target.v + 1, target.v - 1, target.v + 2, target.v - 2], true), ordered: true, sorted: true, explain: `En partant des cases connues et en remontant ou descendant (somme de deux cases voisines, ou différence), on retrouve la valeur manquante : <b>${target.v}</b>. La base de cette pyramide est ${base.join(', ')}.` });
  }
  return null;
});

/* =========================================================
   8. ROTATIONS ET SYMÉTRIES
   ========================================================= */
reg('rotations', 'mirror', 1, 5, (rng, diff) => {
  const n = diff <= 2 ? 4 : 6, h = n / 2; const left = randGrid(rng, n, h, diff <= 2 ? .45 : .5); if (mCount(left) < 3 || mCount(left) > n * h - 3) return null;
  const right = flipH(left); const horiz = diff >= 3 && rng.chance(.5);
  const tog = (m, k) => { const x = mClone(m); const cells = rng.sample(range(n * h), k); cells.forEach(c => { const r = Math.floor(c / h), q = c % h; x[r][q] = 1 - x[r][q]; }); return x; };
  const dist = [left, flipV(left), flipV(right), tog(right, 1), tog(right, 2), tog(right, 1)];
  const T2 = m => horiz ? transpose(m) : m; const cs = n === 4 ? 17 : 13;
  const full = left.map(r => r.concat(Array(h).fill(0)));
  const vis = horiz ? gridSVG(transpose(full), { cs: 22, maskRows: [h, n], axisH: true }) : gridSVG(full, { cs: 22, maskCols: [h, n], axisV: true });
  return build(rng, { cat: 'rotations', diff, prompt: `Le motif est symétrique par rapport à l'axe doré. Quelle figure se cache derrière le « ? » (${horiz ? 'moitié basse' : 'moitié droite'}) ?`, visual: vis, correct: { key: mKey(right), html: gridSVG(T2(right), { cs }) }, distractors: dist.map(m => ({ key: mKey(m), html: gridSVG(T2(m), { cs }) })), ordered: false, optClass: 'vis', explain: `Dans un miroir, ${horiz ? 'le haut devient le bas' : 'la gauche devient la droite'} : la ligne ${horiz ? 'la plus proche de l\'axe reste la plus proche de l\'axe' : 'la colonne la plus proche de l\'axe reste la plus proche de l\'axe'}. Il faut donc retourner le motif comme dans un miroir, sans le faire pivoter.` });
});
const TR = [
  { n: 'un quart de tour vers la droite (sens des aiguilles d\'une montre)', f: rotCW }, { n: 'un quart de tour vers la gauche (sens inverse des aiguilles)', f: rotCCW }, { n: 'un demi-tour', f: rot180 },
  { n: 'un miroir gauche-droite', f: flipH }, { n: 'un miroir haut-bas', f: flipV }];
reg('rotations', 'rotate', 1, 5, (rng, diff) => {
  const n = diff <= 2 ? 3 : 4, k = diff <= 2 ? 5 : diff === 3 ? 6 : 7; const cells = rng.sample(range(n * n), k); const m = Array.from({ length: n }, () => Array(n).fill(0)); cells.forEach(x => m[Math.floor(x / n)][x % n] = 1);
  const variants = [m, rotCW(m), rot180(m), rotCCW(m), flipH(m), flipV(m), transpose(m), rot180(transpose(m))]; if (new Set(variants.map(mKey)).size < 8) return null;
  const steps = diff <= 3 ? [rng.pick(diff === 1 ? TR.slice(0, 3) : TR)] : rng.sample(TR, 2);
  let res = m; steps.forEach(s => res = s.f(res)); if (mKey(res) === mKey(m)) return null;
  const dist = variants.filter(v => mKey(v) !== mKey(res)); const cs = n === 3 ? 22 : 18;
  return build(rng, { cat: 'rotations', diff, prompt: `Quelle figure obtient-on en appliquant à la figure modèle : ${steps.map(s => s.n).join(', puis ')} ?`, visual: gridSVG(m, { cs: 24 }), correct: { key: mKey(res), html: gridSVG(res, { cs }) }, distractors: dist.map(v => ({ key: mKey(v), html: gridSVG(v, { cs }) })), optClass: 'vis', explain: `On applique les transformations dans l'ordre demandé : ${steps.map(s => s.n).join(', puis ')}. Astuce : suivez la position d'une case repère (par exemple la case colorée la plus haute à gauche).` });
});
const AX = [
  { n: 'un triangle isocèle (deux côtés égaux, pas trois)', pts: '50,12 78,86 22,86', a: 1, why: 'Un triangle isocèle a un seul axe : celui qui passe par son sommet et le milieu de sa base.' },
  { n: 'un triangle équilatéral', pts: '50,14 86,76 14,76', a: 3, why: 'Un triangle équilatéral a 3 axes de symétrie, un par sommet.' },
  { n: 'un rectangle (non carré)', pts: '12,28 88,28 88,72 12,72', a: 2, why: 'Un rectangle a 2 axes : l\'horizontal et le vertical, qui passent par les milieux des côtés.' },
  { n: 'un carré', pts: '22,22 78,22 78,78 22,78', a: 4, why: 'Un carré a 4 axes : 2 médianes et 2 diagonales.' },
  { n: 'un losange (non carré)', pts: '50,10 86,50 50,90 14,50', a: 2, why: 'Un losange a 2 axes : ses deux diagonales.' },
  { n: 'un parallélogramme (non rectangle, non losange)', pts: '14,72 58,72 86,28 42,28', a: 0, why: 'Un parallélogramme quelconque n\'a aucun axe de symétrie (seulement un centre de symétrie).' },
  { n: 'un pentagone régulier', pts: '__5', a: 5, why: 'Un polygone régulier à n côtés a n axes : ici 5.' },
  { n: 'un hexagone régulier', pts: '__6', a: 6, why: 'Un polygone régulier à n côtés a n axes : ici 6.' },
  { n: 'un trapèze isocèle', pts: '24,72 76,72 62,28 38,28', a: 1, why: 'Un trapèze isocèle a un seul axe : la médiatrice de ses deux bases parallèles.' }
];
reg('rotations', 'axes', 2, 4, (rng, diff) => {
  const pool = diff === 2 ? [AX[0], AX[1], AX[2], AX[3], AX[5]] : diff === 3 ? AX.filter((_, i) => i !== 5 || true) : AX; const s = rng.pick(pool);
  const pts = s.pts.startsWith('__') ? poly(+s.pts.slice(2), 40, 0).split(' ').map(p => { const [x, y] = p.split(',').map(Number); return (x + 50).toFixed(1) + ',' + (y + 52).toFixed(1); }).join(' ') : s.pts;
  const svg = `<svg viewBox="0 0 100 100" class="fig big" aria-hidden="true"><polygon points="${pts}" fill="rgba(45,226,230,.35)" stroke="#2de2e6" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  return build(rng, { cat: 'rotations', diff, prompt: `Combien d'axes de symétrie possède cette figure ? C'est ${s.n}.`, visual: svg, correct: N(s.a), distractors: [0, 1, 2, 3, 4, 5, 6].map(N), sorted: true, explain: s.why });
});
const DIRS = ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ouest', 'Ouest', 'Nord-Ouest'];
reg('rotations', 'compass', 2, 5, (rng, diff) => {
  const d0 = rng.int(0, 7), nm = [0, 0, 1, 2, 3, 3][diff]; const mv = []; for (let i = 0; i < nm; i++) mv.push({ s: rng.chance(.5) ? 1 : -1, a: rng.pick(diff >= 4 ? [45, 90, 135, 180] : [45, 90]) });
  let d = d0; mv.forEach(m => d = ((d + m.s * m.a / 45) % 8 + 8) % 8); if (d === d0 && nm > 0) return null;
  const txt = m => `de ${m.a}° ${m.s > 0 ? 'dans le sens des aiguilles d\'une montre' : 'dans le sens inverse des aiguilles d\'une montre'}`;
  let dm = d0; mv.forEach(m => dm = ((dm - m.s * m.a / 45) % 8 + 8) % 8);
  let dd = d0; mv.forEach(m => dd = ((dd + m.s * m.a / 45 * 1) % 8 + 8) % 8);
  const svg = `<svg viewBox="0 0 120 120" class="fig big" aria-hidden="true"><circle cx="60" cy="60" r="48" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.4)" stroke-width="2"/><g font-size="11" font-weight="800" fill="#ffcf4a" text-anchor="middle"><text x="60" y="13">N</text><text x="60" y="116">S</text><text x="112" y="64">E</text><text x="8" y="64">O</text></g><g transform="translate(60 60) rotate(${d0 * 45})"><polygon points="0,-38 11,6 3,6 3,30 -3,30 -3,6 -11,6" fill="#ff3ea5" stroke="#fff" stroke-width="1.5"/></g></svg>`;
  const dist = [dm, (d + 4) % 8, (d + 1) % 8, (d + 7) % 8, (d0 + 4) % 8].filter(x => x !== d);
  return build(rng, { cat: 'rotations', diff, prompt: `Cette flèche pointe vers le ${DIRS[d0]}. ${nm === 0 ? `Elle tourne d'un demi-tour. Vers où pointe-t-elle ?` : `Elle tourne ${mv.map(txt).join(', puis ')}. Vers où pointe-t-elle ?`}`.replace('Elle tourne d\'un demi-tour', 'Elle tourne d\'un demi-tour'), visual: svg, correct: T(DIRS[d]), distractors: dist.map(x => T(DIRS[x])), explain: `Chaque pas de 45° déplace la flèche d'une direction dans le tour de la boussole (N → NE → E → SE → S → SO → O → NO). Arrivée : <b>${DIRS[d]}</b>.` });
});

/* =========================================================
   9. PROBLÈMES SPATIAUX
   ========================================================= */
function silhouette(h, H0) { const n = h.length; let s = `<svg viewBox="-2 -2 ${n * 22 + 4} ${H0 * 22 + 4}" class="grid sil" aria-hidden="true"><line x1="0" y1="${H0 * 22}" x2="${n * 22}" y2="${H0 * 22}" stroke="rgba(255,255,255,.3)"/>`; h.forEach((v, c) => { for (let k = 0; k < v; k++) s += `<rect x="${c * 22 + 1.5}" y="${(H0 - 1 - k) * 22 + 1.5}" width="19" height="19" rx="3" fill="#2de2e6" stroke="rgba(255,255,255,.6)"/>`; }); return s + '</svg>'; }
reg('spatial', 'views', 1, 5, (rng, diff) => {
  const n = diff <= 3 ? 3 : 4, mh = diff === 1 ? 2 : diff <= 3 ? 3 : 4;
  const g = Array.from({ length: n }, () => Array.from({ length: n }, () => rng.int(0, mh))); if (g.flat().filter(x => x > 0).length < n * n * .6) return null;
  const front = range(n).map(c => Math.max(...g.map(r => r[c]))), right = range(n).map(i => Math.max(...g[n - 1 - i]));
  const askRight = diff >= 3 && rng.chance(.5); const cor = askRight ? right : front, oth = askRight ? front : right;
  const mod = (a, k) => { const x = a.slice(); const i = rng.int(0, n - 1); x[i] = Math.max(0, Math.min(mh, x[i] + (rng.chance(.5) ? 1 : -1))); return x; };
  const cands = [oth, cor.slice().reverse(), oth.slice().reverse(), mod(cor), mod(cor), mod(cor.slice().reverse())];
  const key = a => 'v' + a.join(',');
  const Hm = mh; const cell = (v, r, c) => { const hh = Math.round(v / mh * 0); return v; };
  let top = `<svg viewBox="-2 -2 ${n * 40 + 4} ${n * 40 + 4}" class="grid topv" aria-hidden="true">`; g.forEach((row, r) => row.forEach((v, c) => { const a = .12 + .75 * v / mh; top += `<rect x="${c * 40 + 2}" y="${r * 40 + 2}" width="36" height="36" rx="5" fill="rgba(45,226,230,${a.toFixed(2)})" stroke="rgba(255,255,255,.5)"/><text x="${c * 40 + 20}" y="${r * 40 + 27}" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">${v}</text>`; }));
  top += '</svg>';
  const obs = askRight ? '<div class="obs">Observateur à <b>droite</b> du plan, regardant vers la gauche 👁️ ←</div>' : '<div class="obs">Observateur <b>en bas</b> du plan, regardant vers le haut 👁️ ↑</div>';
  return build(rng, { cat: 'spatial', diff, prompt: `Ce plan, vu du dessus, indique la hauteur (en cubes) de chaque pile. Quelle est la vue ${askRight ? 'de droite' : 'de face'} ?`, visual: `<div class="topwrap">${top}${obs}</div>`, correct: { key: key(cor), html: silhouette(cor, mh) }, distractors: cands.map(a => ({ key: key(a), html: silhouette(a, mh) })), optClass: 'vis', explain: `On garde, pour chaque ${askRight ? 'ligne (de bas en haut)' : 'colonne (de gauche à droite)'}, la pile la <b>plus haute</b> : ${cor.join(', ')}.` });
});
const COLN = 'ABCDEFGH';
reg('spatial', 'robot', 1, 5, (rng, diff) => {
  const n = diff === 1 ? 4 : diff <= 3 ? 5 : 6, rel = diff >= 3; let x = rng.int(0, n - 1), y = rng.int(0, n - 1); const sx = x, sy = y; const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; let dir = rng.int(0, 3); const d0 = dir;
  const cmds = []; const len = [0, 4, 6, 6, 8, 9][diff];
  const run = (swap, ignoreTurn) => { let px = sx, py = sy, pd = d0; for (const c of cmds) { if (rel) { if (c === 'D') { if (!ignoreTurn) pd = (pd + (swap ? 3 : 1)) % 4; } else if (c === 'G') { if (!ignoreTurn) pd = (pd + (swap ? 1 : 3)) % 4; } else { px = Math.max(0, Math.min(n - 1, px + DX[pd])); py = Math.max(0, Math.min(n - 1, py + DY[pd])); } } else { const k = swap ? { 0: 2, 2: 0, 1: 1, 3: 3 }[c] : c; px = Math.max(0, Math.min(n - 1, px + DX[k])); py = Math.max(0, Math.min(n - 1, py + DY[k])); } } return [px, py]; };
  let ok = true;
  if (!rel) { for (let i = 0; i < len; i++) { const c = rng.int(0, 3); const nx = x + DX[c], ny = y + DY[c]; if (nx < 0 || ny < 0 || nx >= n || ny >= n) { i--; if (cmds.length === 0 && i > 30) return null; continue; } x = nx; y = ny; cmds.push(c); } }
  else { let turns = 0; for (let i = 0; i < len; i++) { const c = rng.pick(['A', 'A', 'A', 'D', 'G']); if (c === 'A') { const nx = x + DX[dir], ny = y + DY[dir]; if (nx < 0 || ny < 0 || nx >= n || ny >= n) { i--; if (i < -30) return null; continue; } x = nx; y = ny; } else { dir = (dir + (c === 'D' ? 1 : 3)) % 4; turns++; } cmds.push(c); if (cmds.length > 40) return null; } if (turns < 2) return null; }
  if (x === sx && y === sy) return null;
  const lab = p => COLN[p[0]] + (p[1] + 1); const cor = [x, y];
  const cands = [run(true, false), run(false, true), [Math.min(n - 1, x + 1), y], [Math.max(0, x - 1), y], [x, Math.min(n - 1, y + 1)], [x, Math.max(0, y - 1)]].filter(p => !(p[0] === x && p[1] === y));
  const cs = 40; let svg = `<svg viewBox="-24 -24 ${n * cs + 30} ${n * cs + 30}" class="grid robot" aria-hidden="true"><g font-size="14" font-weight="800" fill="#ffcf4a" text-anchor="middle">${range(n).map(i => `<text x="${i * cs + cs / 2}" y="-8">${COLN[i]}</text><text x="-10" y="${i * cs + cs / 2 + 5}">${i + 1}</text>`).join('')}</g>`;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) svg += `<rect x="${c * cs + 2}" y="${r * cs + 2}" width="${cs - 4}" height="${cs - 4}" rx="6" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.25)"/>`;
  svg += `<g transform="translate(${sx * cs + cs / 2},${sy * cs + cs / 2})"><circle r="15" fill="#ff3ea5" stroke="#fff" stroke-width="2"/>${rel ? `<g transform="rotate(${d0 * 90})"><polygon points="0,-11 7,5 -7,5" fill="#fff"/></g>` : '<text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">R</text>'}</g></svg>`;
  const AR = ['↑', '→', '↓', '←']; const chips = cmds.map(c => rel ? (c === 'A' ? '<span class="chip">Avancer</span>' : c === 'D' ? '<span class="chip t">↻ Droite</span>' : '<span class="chip t">↺ Gauche</span>') : `<span class="chip">${AR[c]}</span>`).join('');
  const p = rel ? `Le robot R part de la case ${lab([sx, sy])} et regarde vers ${['le haut', 'la droite', 'le bas', 'la gauche'][d0]} (la flèche blanche). « Avancer » = une case devant lui ; « Droite/Gauche » = il pivote sur place d'un quart de tour. Où arrive-t-il ?` : `Le robot R part de la case ${lab([sx, sy])}. Chaque flèche le fait avancer d'une case (↑ haut, ↓ bas, → droite, ← gauche). Où arrive-t-il ?`;
  return build(rng, { cat: 'spatial', diff, prompt: p, visual: `<div class="robwrap">${svg}<div class="chips">${chips}</div></div>`, correct: T(lab(cor)), distractors: cands.map(q => T(lab(q))), optClass: 'big', explain: `En suivant les ordres un par un, le robot finit en <b>${lab(cor)}</b>.${rel ? ' (Attention : « droite » et « gauche » dépendent de la direction où regarde le robot, pas du bord de l\'écran.)' : ''}` });
});
reg('spatial', 'squares', 3, 5, (rng, diff) => {
  const n = diff === 3 ? rng.pick([2, 3]) : diff === 4 ? 3 : 4; const ans = range(n).reduce((s, i) => s + (i + 1) * (i + 1), 0); const cs = 120 / n;
  let svg = `<svg viewBox="-3 -3 126 126" class="fig big" aria-hidden="true">`; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) svg += `<rect x="${c * cs}" y="${r * cs}" width="${cs}" height="${cs}" fill="rgba(45,226,230,.12)" stroke="#2de2e6" stroke-width="2"/>`; svg += '</svg>';
  const terms = range(n).map(i => `${(n - i) * (n - i)} carré${(n - i) > 1 ? 's' : ''} de côté ${i + 1}`).join(', ');
  return build(rng, { cat: 'spatial', diff, prompt: `Combien de carrés (de toutes tailles) peut-on compter dans cette grille ${n} × ${n} ?`, visual: svg, correct: N(ans), distractors: numD(ans, [n * n, ans - 1, ans + 1, n * n + 1, ans - n], true), ordered: true, sorted: true, explain: `Carrés de côté 1 : ${n * n}. ${n > 1 ? 'Puis : ' + range(n).slice(1).map(i => `${(n - i) * (n - i)} de côté ${i + 1}`).join(', ') + '. ' : ''}Total : ${range(n).map(i => (n - i) * (n - i)).join(' + ')} = <b>${ans}</b>.` });
});
function isoSVG(g) {
  const nx = g.length, ny = g[0].length, w = 24, hh = 14, zh = 24; const Hm = Math.max(...g.flat()); const ox = ny * w + 6, oy = (Hm - 1) * zh + hh + 6;
  const wd = (nx + ny) * w + 12, ht = oy + (nx + ny - 2) * hh + hh + zh + 8; let s = `<svg viewBox="0 0 ${wd} ${ht}" class="fig iso" aria-hidden="true">`;
  const cols = []; for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) cols.push([x, y]); cols.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  cols.forEach(([x, y]) => { for (let z = 0; z < g[x][y]; z++) { const cx = ox + (x - y) * w, cy = oy + (x + y) * hh - z * zh; s += `<polygon points="${cx},${cy - hh} ${cx + w},${cy} ${cx},${cy + hh} ${cx - w},${cy}" fill="#8ff0ff" stroke="#0a1230" stroke-width="1.5"/><polygon points="${cx - w},${cy} ${cx},${cy + hh} ${cx},${cy + hh + zh} ${cx - w},${cy + zh}" fill="#2a87c9" stroke="#0a1230" stroke-width="1.5"/><polygon points="${cx + w},${cy} ${cx},${cy + hh} ${cx},${cy + hh + zh} ${cx + w},${cy + zh}" fill="#1b5f95" stroke="#0a1230" stroke-width="1.5"/>`; } });
  return s + '</svg>';
}
reg('spatial', 'cubes', 3, 5, (rng, diff) => {
  const nx = 3, ny = diff === 3 ? 3 : 4, mx = diff === 3 ? 3 : 4; const g = Array.from({ length: nx }, () => Array(ny).fill(0));
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { const cap = Math.min(x ? g[x - 1][y] : mx, y ? g[x][y - 1] : mx); g[x][y] = rng.int(Math.max(0, cap - 2), cap); }
  g[0][0] = rng.int(Math.max(2, mx - 1), mx); const tot = g.flat().reduce((a, b) => a + b, 0); if (tot < 7 || tot > 26) return null;
  // vérification de la monotonie (rangées vues de l'arrière vers l'avant)
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { if (x && g[x][y] > g[x - 1][y]) return null; if (y && g[x][y] > g[x][y - 1]) return null; }
  const colsTxt = g.map(r => r.reduce((a, b) => a + b, 0)); const visible = g.flat().filter(v => v > 0).length;
  return build(rng, { cat: 'spatial', diff, prompt: 'Combien de cubes compose cet empilement ? (Aucun cube ne flotte : chaque pile est pleine jusqu\'au sol, y compris les cubes cachés.)', visual: isoSVG(g), correct: N(tot), distractors: numD(tot, [visible, tot - 1, tot + 1, tot - 2, tot + 2], true), ordered: true, sorted: true, explain: `On compte rangée par rangée (chaque rangée additionne la hauteur de ses piles) : ${colsTxt.join(' + ')} = <b>${tot}</b> cubes (les piles les plus hautes sont au fond, les cubes cachés se déduisent de la hauteur de chaque pile).` });
});

/* =========================================================
   10. RÈGLES CACHÉES & ASSOCIATIONS
   ========================================================= */
const CS = ['circle', 'square', 'triangle', 'star'];
function atoms(useCount) {
  const A = []; CS.forEach(s => { A.push({ at: 's', t: `la forme est « ${SHAPES[s].n} »`, f: i => i.shape === s, l: 1 }, { at: 's', t: `la forme n'est pas « ${SHAPES[s].n} »`, f: i => i.shape !== s, l: 2 }); });
  [0, 1, 2, 3].forEach(c => { A.push({ at: 'c', t: `la couleur est ${COLORS[c].m}`, f: i => i.color === c, l: 1 }, { at: 'c', t: `la couleur n'est pas ${COLORS[c].m}`, f: i => i.color !== c, l: 2 }); });
  if (useCount) { [1, 2, 3].forEach(n => A.push({ at: 'n', t: `il y a ${n} élément${n > 1 ? 's' : ''}`, f: i => i.count === n, l: 2 })); A.push({ at: 'n', t: 'le nombre d\'éléments est pair', f: i => i.count % 2 === 0, l: 4 }, { at: 'n', t: 'le nombre d\'éléments est impair', f: i => i.count % 2 === 1, l: 4 }); }
  return A;
}
function ruleBattery(useCount) {
  const A = atoms(useCount), R = A.map(a => ({ t: a.t[0].toUpperCase() + a.t.slice(1), f: a.f, l: a.l }));
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.at === b.at) continue; const l = Math.max(a.l, b.l);
    R.push({ t: `${cap(a.t)} ET ${b.t}`, f: x => a.f(x) && b.f(x), l: l === 1 ? 3 : 4 }, { t: `${cap(a.t)} OU ${b.t}`, f: x => a.f(x) || b.f(x), l: l === 1 ? 3 : 4 }, { t: `Une seule de ces deux conditions est vraie : « ${a.t} » ; « ${b.t} »`, f: x => a.f(x) !== b.f(x), l: 5 }); }
  return R;
}
reg('regles', 'cards', 1, 5, (rng, diff) => {
  const useCount = diff >= 2 && rng.chance(.5); const R = ruleBattery(useCount);
  const cands = R.filter(r => r.l <= diff && r.l >= Math.max(1, diff - 1));
  const rule = rng.pick(cands); const U = []; CS.forEach(s => [0, 1, 2, 3].forEach(c => (useCount ? [1, 2, 3] : [1]).forEach(n => U.push({ shape: s, color: c, count: n }))));
  for (let a = 0; a < 300; a++) {
    const acc = U.filter(rule.f), rej = U.filter(i => !rule.f(i)); if (acc.length < 4 || rej.length < 4) return null;
    const pa = rng.sample(acc, 4), pr = rng.sample(rej, 4); const exA = pa.slice(0, 3), exR = pr.slice(0, 3), good = pa[3], bad = pr.slice(3).concat(rng.sample(rej.filter(x => !pr.includes(x)), 2)).slice(0, 3);
    if (bad.length < 3) continue; const opts = [good].concat(bad); const ex = exA.concat(exR); const lab = ex.map(i => rule.f(i));
    const cons = R.filter(r => r.l <= rule.l && ex.every((i, k) => r.f(i) === lab[k])); if (!cons.every(r => opts.every(o => r.f(o) === rule.f(o)))) continue;
    const row = a => `<div class="row">${a.map(i => itemSVG(i)).join('')}</div>`;
    return build(rng, { cat: 'regles', diff, prompt: 'Un portier accepte certaines cartes selon une règle secrète. Laquelle de ces quatre cartes sera acceptée ?', visual: `<div class="two cards"><div class="lab ok">✔ Cartes acceptées</div>${row(exA)}<div class="lab ko">✘ Cartes refusées</div>${row(exR)}</div>`, correct: { key: itemKey(good), html: itemSVG(good) }, distractors: bad.map(i => ({ key: itemKey(i), html: itemSVG(i) })), optClass: 'vis', explain: `La règle cachée : <b>${rule.t}</b>. Seule la bonne carte la respecte.` });
  }
  return null;
});
const SH4 = ['circle', 'square', 'triangle', 'star'], COL4 = [0, 1, 2, 3];
const itm = o => ({ shape: SH4[o.s], color: o.c, count: o.n, rot: o.r * 90, needle: o.rotOn });
const ATT = { s: { dom: 4, name: 'la forme' }, c: { dom: 4, name: 'la couleur' }, n: { dom: 4, name: 'le nombre d\'éléments' }, r: { dom: 4, name: 'l\'orientation' } };
const getA = (o, a) => a === 'n' ? o.n - 1 : o[a], setA = (o, a, v) => { const x = Object.assign({}, o); x[a] = a === 'n' ? v + 1 : v; return x; };
const applyR = (rule, o) => { let x = o; rule.forEach(ch => { const d = ATT[ch.a].dom; x = setA(x, ch.a, ch.set !== undefined ? ch.set : ((getA(x, ch.a) + ch.k) % d + d) % d); }); return x; };
const oKey = o => [o.s, o.c, o.n, o.r].join('|');
reg('regles', 'analogy', 1, 5, (rng, diff) => {
  const rotOn = rng.chance(diff >= 3 ? .5 : 0), atts = ['s', 'c', 'n'].concat(rotOn ? ['r'] : []);
  const nch = diff >= 4 ? 2 : 1; const chs = rng.sample(atts, nch).map(a => ({ a, k: rng.int(1, diff >= 3 ? 3 : 1) })); if (diff === 2) chs[0].k = rng.pick([1, 1, 2]);
  const bat = []; atts.forEach(a => { for (let k = 1; k < 4; k++) bat.push([{ a, k }]); for (let v = 0; v < 4; v++) bat.push([{ a, set: v }]); });
  if (nch === 2) { const base = bat.slice(); for (let i = 0; i < base.length; i++) for (let j = i + 1; j < base.length; j++) if (base[i][0].a !== base[j][0].a) bat.push([base[i][0], base[j][0]]); }
  const rnd = () => ({ s: rng.int(0, 3), c: rng.int(0, 3), n: rng.int(1, 4), r: rotOn ? rng.int(0, 3) : 0, rotOn });
  const A = rnd(), C = rnd(), E = rnd(); const B = applyR(chs, A), D = applyR(chs, C), ans = applyR(chs, E);
  if (oKey(A) === oKey(C) || oKey(A) === oKey(E) || oKey(C) === oKey(E)) return null;
  const cons = bat.filter(r => oKey(applyR(r, A)) === oKey(B) && oKey(applyR(r, C)) === oKey(D)); if (cons.some(r => oKey(applyR(r, E)) !== oKey(ans))) return null;
  const alts = bat.map(r => applyR(r, E)).filter(o => oKey(o) !== oKey(ans)); const E2 = Object.assign({}, E); alts.push(E2);
  const iv = o => ({ key: oKey(o), html: itemSVG(itm(Object.assign({}, o, { rotOn }))) }); const show = o => itemSVG(itm(Object.assign({}, o, { rotOn })));
  const desc = chs.map(ch => { const k = ch.k; if (ch.a === 's') return `la forme avance de ${k} cran${k > 1 ? 's' : ''} dans le cycle ${SH4.map(s => ico(s, 5)).join(' → ')} → (retour au début)`; if (ch.a === 'c') return `la couleur avance de ${k} cran${k > 1 ? 's' : ''} dans le cycle ${COL4.map(c => ico('circle', c)).join(' → ')} → (retour au début)`; if (ch.a === 'n') return `le nombre d'éléments augmente de ${k} (au-delà de 4, on revient à 1)`; return `le repère blanc tourne de ${k} quart${k > 1 ? 's' : ''} de tour vers la droite`; });
  return build(rng, { cat: 'regles', diff, prompt: 'La même transformation est appliquée à chaque couple. Quelle figure remplace le « ? »', visual: `<div class="ana"><div class="pr2">${show(A)}<i>→</i>${show(B)}</div><div class="pr2">${show(C)}<i>→</i>${show(D)}</div><div class="pr2">${show(E)}<i>→</i><div class="mc q">?</div></div></div>`, correct: iv(ans), distractors: rng.shuffle(alts).map(iv), optClass: 'vis', explain: `Transformation : ${desc.join(' ET ')}. Appliquée à la dernière figure, elle donne la bonne réponse.` });
});

/* =========================================================
   API
   ========================================================= */
CC.CATS = [
  { id: 'suites', name: 'Suites logiques', icon: '🔢', desc: 'Trouvez le terme suivant d\'une suite de nombres.' },
  { id: 'intrus', name: 'Intrus', icon: '🎯', desc: 'Repérez l\'élément qui n\'appartient pas au groupe.' },
  { id: 'images', name: 'Images à observer', icon: '👁️', desc: 'Comptez, comparez, mémorisez : ouvrez l\'œil.' },
  { id: 'figures', name: 'Figures à compléter', icon: '🧩', desc: 'Complétez des grilles et des matrices de formes.' },
  { id: 'symboles', name: 'Suites de symboles', icon: '🔣', desc: 'Formes, flèches, lettres : que vient-il après ?' },
  { id: 'deduction', name: 'Énigmes de déduction', icon: '🕵️', desc: 'Menez l\'enquête avec des indices.' },
  { id: 'maths', name: 'Logique mathématique', icon: '➗', desc: 'Équations de symboles, machines, carrés magiques.' },
  { id: 'rotations', name: 'Rotations & symétries', icon: '🔄', desc: 'Miroirs, quarts de tour et axes de symétrie.' },
  { id: 'spatial', name: 'Problèmes spatiaux', icon: '🧊', desc: 'Vues, empilements et déplacements dans l\'espace.' },
  { id: 'regles', name: 'Règles cachées', icon: '🗝️', desc: 'Devinez la règle secrète d\'une association.' }
];
CC.errors = [];
function valid(q) { if (!q || !Array.isArray(q.options) || q.options.length !== 4) return false; if (!(q.answer >= 0 && q.answer < 4)) return false; if (!q.prompt || !q.explain) return false; return true; }
CC.generate = function (rng, cat, diff) {
  const gens = G[cat].filter(g => diff >= g.dmin && diff <= g.dmax);
  for (let t = 0; t < 120; t++) {
    const g = rng.pick(gens); let q = null;
    try { q = g.fn(rng, diff); } catch (e) { CC.errors.push(cat + '/' + g.id + ': ' + e.message); q = null; }
    if (valid(q)) { q.cat = cat; q.diff = diff; q.id = g.id; return q; }
  }
  return null;
};
CC.questionSet = function (rng, plan) { // plan : [{cat,diff}]
  const out = [], seen = new Set();
  plan.forEach(p => { let q = null; for (let k = 0; k < 6; k++) { q = CC.generate(rng, p.cat, p.diff); if (q && !seen.has(q.prompt + q.visual)) break; } if (q) { seen.add(q.prompt + q.visual); out.push(q); } });
  return out;
};
})(typeof window !== 'undefined' ? window : globalThis);
