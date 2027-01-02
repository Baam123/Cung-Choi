/* Trò Roulette (1–6 người): vòng quay châu Âu 37 số, máy làm cái, mỗi người một túi chip ảo giữ qua các ván.
   Chủ phòng giữ luật: bấm QUAY bất cứ lúc nào, hoặc bật đếm giờ để tự quay. Mọi thứ đều công khai. */
import { Snd } from '../../core/audio.js';
import { animOn, fxFloat, fxNums } from '../../core/fx.js';
import { botCardHtml, hostAddBot, hostRemoveBot } from '../../core/bots.js';
import { broadcast, toastTo } from '../../core/host.js';
import { renderActionBar } from '../../core/room.js';
import { G } from '../../core/state.js';
import { confetti, toast, vibrate } from '../../core/ui.js';
import { $, esc } from '../../core/util.js';
import { registerGame } from '../registry.js';
import { CHIPS, ORDER, UNITS, addBet, botBets, colorOf, covers, describe, nameOf, payout, spinNumber, totalBet } from './rules.js';

const SPIN_MS = 6000;                  // chủ phòng chờ bi dừng rồi mới tính tiền
const ANIM_MS = 5400;                  // hoạt ảnh quay trên mỗi máy (ngắn hơn SPIN_MS để bù độ trễ mạng)
const SHOW_MS = 2400;                  // xem số trúng trên bàn rồi mới hiện bảng tổng kết
const HISTORY = 14;
const AUTO = [0, 20, 30, 60];          // đếm giờ tự quay (giây), 0 = tắt
const STEP = 360 / ORDER.length;

/* =====================================================================
   Chủ phòng
   ===================================================================== */
const clearHostTimers = () => { clearTimeout(G.rlStep); clearTimeout(G.rlTick); };
const autoSecs = () => (AUTO.includes(G.st.rlAuto) ? G.st.rlAuto : 0);
const anyBet = () => G.st.players.some((p) => totalBet(G.st.rl.bets[p.cid]) > 0);

/* Đếm giờ đặt cược. Trạng thái mang số mili giây còn lại (không dùng giờ đồng hồ vì 2 máy có thể lệch nhau). */
function startClock() {
  const rl = G.st.rl, secs = autoSecs();
  clearTimeout(G.rlTick);
  rl.clock = null;
  if (!secs) return;
  G.rlDeadline = Date.now() + secs * 1000;
  rl.clock = { id: Date.now(), left: secs * 1000 };
  G.rlTick = setTimeout(timeUp, secs * 1000);
}
function commit() {                              // cập nhật số giây còn lại rồi mới gửi cho mọi người
  const rl = G.st.rl;
  if (rl && rl.clock) rl.clock.left = Math.max(0, G.rlDeadline - Date.now());
  broadcast();
}
function timeUp() {
  const st = G.st, rl = st.rl;
  if (G.role !== 'host' || st.phase !== 'playing' || !rl || rl.stage !== 'bet') return;
  if (anyBet()) { spin(); return; }
  rl.clock = null; rl.note = 'Chưa ai cược. Có người đặt thì đếm lại.';
  broadcast();
}

export function hostStartRL() {
  const st = G.st;
  if (!st.players.some((p) => p.online)) { toast('Chưa có ai trong phòng'); return; }
  clearHostTimers();
  const old = st.rl || {}, chips = {}, prev = {}, refill = [];
  st.players.forEach((p) => {
    const c = old.chips && old.chips[p.cid];
    if (c == null) chips[p.cid] = CHIPS;
    else if (c < UNITS[0]) { chips[p.cid] = CHIPS; refill.push(p.name); }
    else chips[p.cid] = c;
    const last = old.bets && old.bets[p.cid];          // nhớ cửa vừa cược để bấm "Cược lại"
    const keep = last && totalBet(last) ? last : old.prev && old.prev[p.cid];
    if (keep) prev[p.cid] = keep;
  });
  st.round++; st.phase = 'playing'; st.winner = null; G.dismissed = 0;
  st.rl = { stage: 'bet', chips, bets: {}, ready: {}, prev, num: null, results: null, history: old.history || [], clock: null,
    note: refill.length ? refill.join(', ') + ' được nạp lại ' + CHIPS + ' chip' : 'Đặt cược đi nào!' };
  startClock();
  broadcast();
}
const canEdit = (cid) => {
  const st = G.st, rl = st.rl;
  return st.phase === 'playing' && rl && rl.stage === 'bet' && st.players.some((p) => p.cid === cid) && rl.chips[cid] != null;
};
function setBets(cid, bets) {
  const rl = G.st.rl;
  rl.bets[cid] = bets; rl.ready[cid] = false;
  if (!rl.clock && totalBet(bets)) { startClock(); if (rl.clock) rl.note = 'Đặt cược đi nào!'; }
  commit();
}
export function hostBet(cid, key, unit) {
  if (!canEdit(cid)) return;
  const rl = G.st.rl, next = addBet(rl.bets[cid], key, unit, rl.chips[cid]);
  if (!next) { toastTo(cid, 'Không đủ chip để cược thêm'); return; }
  setBets(cid, next);
}
export function hostDel(cid, key) {
  if (!canEdit(cid)) return;
  const cur = G.st.rl.bets[cid];
  if (!cur || !Object.prototype.hasOwnProperty.call(cur, key)) return;
  const next = { ...cur }; delete next[key];
  setBets(cid, next);
}
export function hostClear(cid) { if (canEdit(cid)) setBets(cid, {}); }
export function hostAgain(cid) {
  if (!canEdit(cid)) return;
  const rl = G.st.rl, last = rl.prev[cid];
  if (!last) return;
  if (totalBet(last) > rl.chips[cid]) { toastTo(cid, 'Không đủ chip để cược lại như ván trước'); return; }
  setBets(cid, { ...last });
}
export function hostReady(cid, v) {
  if (!canEdit(cid)) return;
  const rl = G.st.rl;
  if (v && !totalBet(rl.bets[cid])) { toastTo(cid, 'Chưa đặt cược gì cả'); return; }
  rl.ready[cid] = !!v; commit();
}
export function hostSpin() {
  const st = G.st, rl = st.rl;
  if (G.role !== 'host' || st.phase !== 'playing' || !rl || rl.stage !== 'bet') return;
  if (!anyBet()) { toast('Chưa ai đặt cược'); return; }
  spin();
}
function spin() {
  const rl = G.st.rl;
  clearHostTimers();
  rl.clock = null; rl.stage = 'spin'; rl.num = spinNumber(); rl.note = 'Ngừng nhận cược…';
  broadcast();
  G.rlStep = setTimeout(reveal, SPIN_MS);
}
function reveal() {                              // bi dừng: tính tiền
  const st = G.st, rl = st.rl;
  if (!rl || rl.stage !== 'spin' || st.phase !== 'playing') return;
  const deltas = {};
  st.players.forEach((p) => {
    const b = rl.bets[p.cid];
    if (!totalBet(b)) return;
    const d = payout(b, rl.num);
    deltas[p.cid] = d; rl.chips[p.cid] = (rl.chips[p.cid] || 0) + d;
  });
  rl.results = { deltas }; rl.stage = 'show';
  rl.history = [rl.num, ...rl.history].slice(0, HISTORY);
  rl.note = describe(rl.num);
  broadcast();
  clearTimeout(G.rlStep);
  G.rlStep = setTimeout(finish, SHOW_MS);
}
function finish() {                              // trao 🏆 cho người lời nhiều nhất ván này
  const st = G.st, rl = st.rl;
  if (!rl || rl.stage !== 'show' || st.phase !== 'playing') return;
  const ds = rl.results.deltas, best = Math.max(0, ...Object.values(ds));
  const top = best > 0 ? Object.keys(ds).filter((c) => ds[c] === best) : [];
  top.forEach((c) => { const p = st.players.find((x) => x.cid === c); if (p) p.wins++; });
  rl.results.top = top;
  st.phase = 'ended';
  broadcast();
}
export function rlOnResume() {
  const rl = G.st.rl;
  if (!rl || G.st.phase !== 'playing') return;
  if (rl.stage === 'bet') { startClock(); return; }
  if (rl.stage === 'spin') reveal();
  if (G.st.rl.stage === 'show') finish();
}
export function rlOnJoined(cid) {                // người vào giữa chừng có chip ngay; đồng hồ gửi lại cho đúng
  const rl = G.st.rl;
  if (!rl) return;
  if (rl.chips[cid] == null) rl.chips[cid] = CHIPS;
  commit();
}
export function rlHostMessage(cid, m) {
  if (m.t === 'rlbet') { hostBet(cid, String(m.k), Number(m.d)); return true; }
  if (m.t === 'rldel') { hostDel(cid, String(m.k)); return true; }
  if (m.t === 'rlclear') { hostClear(cid); return true; }
  if (m.t === 'rlagain') { hostAgain(cid); return true; }
  if (m.t === 'rlready') { hostReady(cid, !!m.v); return true; }
  return false;
}

/* ---------- máy ---------- */
export function rlBotTurn(st) {
  const rl = st.rl;
  if (st.phase !== 'playing' || !rl || rl.stage !== 'bet') return null;
  const b = st.players.find((p) => p.bot && !rl.ready[p.cid] && rl.chips[p.cid] != null);
  return b ? b.cid : null;
}
export function rlBotAct(cid) {
  const rl = G.st.rl;
  if (!rl || rl.stage !== 'bet') return;
  rl.bets[cid] = botBets(rl.chips[cid]); rl.ready[cid] = true;
  if (!rl.clock) startClock();
  commit();
}

/* ---------- gửi lệnh (chủ phòng gọi thẳng, khách gửi qua mạng) ---------- */
function send(m) {
  if (G.role === 'host') rlHostMessage(G.cid, m);
  else if (G.hostConn && G.hostConn.open) G.hostConn.send(m);
  else toast('Đang mất kết nối, thử lại sau giây lát');
}
const ERASE = 'x';
const unit = () => (G.rlUnit === ERASE || UNITS.includes(G.rlUnit) ? G.rlUnit : UNITS[1]);

/* =====================================================================
   Bánh xe và viên bi (SVG). Khung SVG được dựng một lần rồi giữ nguyên,
   các lần vẽ lại chỉ đổi góc quay nên hoạt ảnh không bị đứt.
   ===================================================================== */
const R_BALL_TRACK = 86.5, R_BALL_POCKET = 55;
const pt = (r, deg) => { const a = deg * Math.PI / 180; return (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2); };
const sector = (r1, r2, a0, a1) => `M${pt(r2, a0)}A${r2} ${r2} 0 0 1 ${pt(r2, a1)}L${pt(r1, a1)}A${r1} ${r1} 0 0 0 ${pt(r1, a0)}Z`;
function wheelSvg() {
  const pockets = ORDER.map((n, i) => {
    const a0 = (i - 0.5) * STEP, a1 = (i + 0.5) * STEP, c = colorOf(n);
    return `<path class="rlw-${c}" d="${sector(62, 82, a0, a1)}"/><path class="rlw-${c} rlw-deep" d="${sector(48, 62, a0, a1)}"/>
      <text transform="rotate(${(i * STEP).toFixed(2)}) translate(0 -72)" dy="2.7">${n}</text>`;
  }).join('');
  const frets = ORDER.map((_, i) => `M${pt(48, (i + 0.5) * STEP)}L${pt(82, (i + 0.5) * STEP)}`).join('');
  const arms = [0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><path d="M-2.4 -10L-1.2 -33H1.2L2.4 -10Z" class="rlw-metal"/><circle cy="-35" r="4" class="rlw-metal"/></g>`).join('');
  const studs = Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45 + 22.5}) translate(0 -87)" d="M0-3.4 1.8 0 0 3.4-1.8 0Z" class="rlw-stud"/>`).join('');
  return `<svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
    <circle r="99" class="rlw-wood"/><circle r="92" class="rlw-track"/>${studs}
    <g class="rlw-spin">
      <circle r="83.2" class="rlw-metal"/>${pockets}<path d="${frets}" class="rlw-fret"/>
      <circle r="48" class="rlw-cone"/><circle r="41" class="rlw-cone2"/>
      ${arms}<circle r="12" class="rlw-metal"/><circle r="5.5" class="rlw-cone"/>
    </g>
    <circle class="rlw-ball" r="4.4" cy="-${R_BALL_POCKET}" hidden/>
  </svg>`;
}
function drawWheel(w, rel, r) {                  // w: góc bánh xe, rel: góc bi so với bánh xe, r: bi cách tâm bao xa
  const spinG = document.querySelector('#rRL .rlw-spin'), ball = document.querySelector('#rRL .rlw-ball');
  if (!spinG || !ball) return;
  spinG.setAttribute('transform', `rotate(${w.toFixed(2)})`);
  if (rel == null) { ball.setAttribute('hidden', ''); return; }
  const a = (w + rel) * Math.PI / 180;
  ball.removeAttribute('hidden');
  ball.setAttribute('cx', (r * Math.sin(a)).toFixed(2)); ball.setAttribute('cy', (-r * Math.cos(a)).toFixed(2));
}
const restBall = (n) => drawWheel(G.rlW || 0, n == null ? null : ORDER.indexOf(n) * STEP, R_BALL_POCKET);

function startSpin(num) {
  cancelAnimationFrame(G.rlRaf);
  G.rlAnim = false;
  Snd.sfx('rlSpin'); vibrate(40);
  if (!animOn()) { restBall(null); return; }
  const target = ORDER.indexOf(num) * STEP;
  const w0 = G.rlW || 0, dW = 720 + Math.random() * 180, extra = 360 * 7;
  const t0 = performance.now();
  G.rlAnim = true;
  const frame = () => {
    const p = Math.min(1, (performance.now() - t0) / ANIM_MS);
    const w = w0 + dW * (1 - Math.pow(1 - p, 3));        // bánh xe quay xuôi, chậm dần
    const q = Math.min(1, p / 0.86);                     // bi dừng trong ô trước khi bánh xe dừng hẳn
    let rel = target + extra * Math.pow(1 - q, 2.2), r = R_BALL_TRACK;      // bi lăn ngược chiều trên vành ngoài
    if (q > 0.66) {                                      // bi rơi xuống, nảy qua mấy vách ô rồi nằm yên
      const k = (q - 0.66) / 0.34;
      r = R_BALL_TRACK - (R_BALL_TRACK - R_BALL_POCKET) * Math.min(1, k * 1.5) + Math.abs(Math.sin(k * Math.PI * 4)) * 10 * (1 - k);
      rel += Math.sin(k * Math.PI * 5) * STEP * 1.3 * (1 - k);
    }
    drawWheel(w, rel, r);
    if (p < 1) { G.rlRaf = requestAnimationFrame(frame); return; }
    G.rlW = w % 360; G.rlAnim = false;
    restBall(num);
    if (G.st.game === 'roulette' && G.st.rl) { renderRL(); renderActionBar(); }
  };
  frame();
}

/* ---------- đồng hồ đếm ngược trên màn hình ---------- */
function stopClock() { clearInterval(G.rlIv); G.rlIv = null; G.rlClk = null; }
function showClock() {
  const node = document.querySelector('#rRL .rlclock'), c = G.rlClk;
  if (!node) return;
  if (!c) { node.hidden = true; return; }
  const s = Math.max(0, Math.ceil((c.end - performance.now()) / 1000));
  node.hidden = false; node.textContent = '⏱ ' + s + ' giây'; node.classList.toggle('hot', s <= 5);
  if (s !== c.sec) { if (s > 0 && s <= 3 && c.sec != null) Snd.sfx('select'); c.sec = s; }
}
function syncClock(st) {
  const rl = st.rl;
  if (st.phase !== 'playing' || rl.stage !== 'bet' || !rl.clock) { stopClock(); showClock(); return; }
  const end = performance.now() + rl.clock.left;
  if (!G.rlClk || G.rlClk.id !== rl.clock.id) G.rlClk = { id: rl.clock.id, end, sec: null };
  else G.rlClk.end = Math.min(G.rlClk.end, end);          // tin cũ mang số giây lớn hơn thì bỏ qua
  if (!G.rlIv) G.rlIv = setInterval(showClock, 200);
  showClock();
}

/* =====================================================================
   Giao diện
   ===================================================================== */
export function renderLobbyRL(st, host) {
  const online = st.players.filter((p) => p.online).length, auto = AUTO.includes(st.rlAuto) ? st.rlAuto : 0;
  $('#rLobby').innerHTML = `
    <details class="card how"><summary>Luật Roulette (chạm để xem)</summary><ol>
        <li>Vòng quay kiểu châu Âu có <b>37 ô</b>: số <b>0</b> màu xanh và <b>1–36</b> đỏ hoặc đen. Máy làm cái.</li>
        <li>Mỗi người bắt đầu với <b>${CHIPS} chip ảo</b>. Chọn mức chip ở thanh dưới rồi chạm vào ô để cược. Chọn <b>⌫</b> rồi chạm ô để gỡ.</li>
        <li><b>Một số</b> ăn 35 lần. <b>Đỏ/Đen, Chẵn/Lẻ, 1–18/19–36</b> ăn 1 lần. <b>Nhóm 12 số</b> và <b>cột (2:1)</b> ăn 2 lần. Thắng thì giữ lại tiền cược.</li>
        <li>Bi về <b>0</b> thì mọi cửa ngoài đều thua, chỉ cược số 0 mới ăn.</li>
        <li>Chủ phòng bấm <b>QUAY</b> khi mọi người xong. Nếu bật đếm giờ thì hết giờ bánh xe tự quay.</li>
        <li>Chip được giữ qua các ván; hết chip thì được nạp lại ${CHIPS}. Ai lời nhiều nhất mỗi ván nhận 🏆.</li>
      </ol></details>
    ${host ? `<div class="card"><h3>ĐẾM GIỜ TỰ QUAY</h3><div class="segs rlauto">${AUTO.map((s) => `<button class="seg${s === auto ? ' on' : ''}" data-act="rlauto" data-v="${s}">${s ? s + ' giây' : 'Tắt'}</button>`).join('')}</div></div>` : ''}
    ${host ? botCardHtml(st, { noLevel: true }) : ''}
    ${host
      ? `<button class="btn big" data-act="start" ${online < 1 ? 'disabled' : ''}>BẮT ĐẦU</button>
         <p class="hint center">Chơi một mình với máy hoặc gửi mã phòng cho người chơi cùng (tối đa 6).</p>`
      : `<p class="hint center">${auto ? 'Bánh xe tự quay sau ' + auto + ' giây đặt cược. ' : ''}Chờ chủ phòng bắt đầu…</p>`}`;
}

const SEAT = ['#ff6b6b', '#4aa8ff', '#3fd08a', '#ffc94a', '#c58bff', '#3fd5d5'];
const short = (a) => (a >= 1000 ? +(a / 1000).toFixed(a % 1000 ? 1 : 0) + 'k' : String(a));
/* bàn cược dọc: cột 1 là cửa ăn 1, cột 2 là nhóm 12 số, cột 3–5 là các số */
const CELLS = [
  { k: 'n0', t: '0', cls: 'num g', col: '3 / 6', row: '1' },
  ...Array.from({ length: 36 }, (_, i) => ({ k: 'n' + (i + 1), t: String(i + 1), cls: 'num ' + colorOf(i + 1), col: String(3 + (i % 3)), row: String(2 + Math.floor(i / 3)) })),
  ...['c1', 'c2', 'c3'].map((k, i) => ({ k, t: '2:1', cls: 'out', col: String(3 + i), row: '14' })),
  ...[['low', '1–18', ''], ['even', 'CHẴN', ''], ['red', 'ĐỎ', 'r'], ['black', 'ĐEN', 'k'], ['odd', 'LẺ', ''], ['high', '19–36', '']]
    .map(([k, t, c], i) => ({ k, t, cls: 'out v ' + c, col: '1', row: `${2 + i * 2} / ${4 + i * 2}` })),
  ...[['d1', '1–12'], ['d2', '13–24'], ['d3', '25–36']].map(([k, t], i) => ({ k, t, cls: 'out v', col: '2', row: `${2 + i * 4} / ${6 + i * 4}` })),
];

function skeleton() {
  return `<div class="xdrow rlstrip"></div>
    <div class="rltop"><div class="rlwheel">${wheelSvg()}<b class="rlres" hidden></b></div>
      <div class="rlinfo"><div class="rlnote"></div><div class="rlclock" hidden></div><div class="rlhist"></div><div class="rlme"></div></div></div>
    <div class="rltable"></div>`;
}

export function renderRL() {
  const st = G.st, rl = st.rl, box = $('#rRL');
  if (!rl) { box.innerHTML = ''; return; }
  if (!box.querySelector('.rlwheel')) box.innerHTML = skeleton();
  const key = G.code + ':' + st.round;
  if (rl.stage === 'spin' && G.rlSpun !== key) { G.rlSpun = key; startSpin(rl.num); }
  /* kết quả chỉ lộ ra khi chủ phòng đã tính tiền VÀ bi trên máy này đã dừng */
  const shown = !!rl.results && !G.rlAnim;
  const bet = rl.stage === 'bet' && st.phase === 'playing';
  const mine = rl.bets[G.cid] || {};
  const delta = (c) => (rl.results && rl.results.deltas[c]) || 0;

  box.classList.toggle('rlmany', st.players.length >= 4);          // đông người thì ô người chơi chiếm 2 hàng, bàn thấp lại
  box.querySelector('.rlstrip').className = 'xdrow rlstrip' + (st.players.length >= 3 ? ' g3' : '');
  box.querySelector('.rlstrip').innerHTML = st.players.map((p, i) => {
    const c = p.cid, me = c === G.cid, tot = totalBet(rl.bets[c]);
    const chips = (rl.chips[c] || 0) - (rl.results && !shown ? delta(c) : 0);
    const d = shown && rl.results.deltas[c] != null ? rl.results.deltas[c] : null;
    return `<div data-c="${esc(c)}" class="pks bcp${me ? ' me' : ''}${p.online ? '' : ' off'}${d > 0 ? ' win' : ''}">
      <div class="xdh">${me ? '' : `<i class="rldot" style="--seat:${SEAT[i % SEAT.length]}"></i>`}<b>${p.bot ? '🤖 ' : ''}${esc(p.name)}</b>${bet && rl.ready[c] ? '<span class="good">✓</span>' : ''}</div>
      <div class="chips">💰 <span data-n="s${esc(c)}">${chips}</span>${d != null ? ` <b class="${d > 0 ? 'good' : d < 0 ? 'bad' : ''}">${d > 0 ? '+' : ''}${d}</b>` : ''}</div>
      <small>${p.wins ? '🏆' + p.wins : ''}${tot && d == null ? (p.wins ? ' · ' : '') + 'cược ' + tot : ''}</small>
    </div>`;
  }).join('');

  /* bánh xe phóng to lúc quay; hết ván thì thu nhỏ lại để nhìn được các ô trúng trên bàn */
  box.querySelector('.rltop').classList.toggle('big', st.phase === 'playing' && rl.stage !== 'bet');
  box.querySelector('.rlnote').textContent = rl.stage === 'show' && G.rlAnim ? 'Bi đang lăn…' : rl.note || '';
  const res = box.querySelector('.rlres');
  res.hidden = !shown;
  if (shown) { res.textContent = rl.num; res.className = 'rlres ' + colorOf(rl.num); }
  const hist = rl.results && !shown ? rl.history.slice(1) : rl.history;
  box.querySelector('.rlhist').innerHTML = hist.length
    ? hist.map((n) => `<i class="${colorOf(n)}">${n}</i>`).join('')
    : '<span class="hint">Chưa có lượt quay nào</span>';

  box.querySelector('.rltable').className = 'rltable' + (bet ? '' : ' lock');
  box.querySelector('.rltable').innerHTML = CELLS.map((c) => {
    const amt = mine[c.k] || 0;
    const dots = st.players.map((p, i) => (p.cid !== G.cid && rl.bets[p.cid] && rl.bets[p.cid][c.k] ? `<i style="--seat:${SEAT[i % SEAT.length]}"></i>` : '')).join('');
    const hit = shown && covers(c.k, rl.num);
    return `<button class="rlc ${c.cls}${amt ? ' on' : ''}${hit ? ' hit' : ''}${shown && amt && !hit ? ' lose' : ''}" style="grid-column:${c.col};grid-row:${c.row}" data-b="${c.k}" aria-label="${nameOf(c.k)}">
      <span>${c.t}</span>${amt ? `<b class="rlchip">${short(amt)}</b>` : ''}${dots ? `<span class="rldots">${dots}</span>` : ''}</button>`;
  }).join('');

  const me = rl.chips[G.cid] != null;
  const meBox = box.querySelector('.rlme');
  meBox.hidden = !me;
  if (me) {
    const tot = totalBet(mine), d = shown ? rl.results.deltas[G.cid] : null;
    meBox.innerHTML = d != null
      ? `Ván này <b class="${d > 0 ? 'good' : d < 0 ? 'bad' : ''}">${d > 0 ? '+' : ''}${d}</b> chip`
      : `Cược <b>${tot}</b> · còn <b>${Math.max(0, rl.chips[G.cid] - (rl.results ? delta(G.cid) : 0) - (bet ? tot : 0))}</b> chip`;
  }
  if (!G.rlAnim) restBall(rl.stage === 'spin' ? null : rl.stage === 'show' || st.phase === 'ended' ? rl.num : rl.history.length ? rl.history[0] : null);
  fxNums(box, 'rl:');
  syncClock(st);

  /* tiếng thắng/thua, pháo giấy và số bay lên: một lần, lúc kết quả vừa lộ ra */
  if (shown && G.rlSpun === key && G.rlShown !== key) {
    G.rlShown = key;
    const d = rl.results.deltas[G.cid];
    if (d > 0) { Snd.sfx('win'); vibrate([80, 60, 80]); confetti(); } else if (d < 0) Snd.sfx('other');
    Object.keys(rl.results.deltas).forEach((c, i) => setTimeout(() => {
      const el = Array.from(box.querySelectorAll('.rlstrip [data-c]')).find((e) => e.dataset.c === c), v = rl.results.deltas[c];
      fxFloat(el, (v > 0 ? '+' : '') + v + ' 💰', v > 0 ? 'win' : 'neg');
    }, 150 + i * 140));
  }
}

export function renderBarRL(bar) {
  const st = G.st, rl = st.rl, host = G.role === 'host';
  if (!rl) { bar.innerHTML = ''; return; }
  const me = rl.chips[G.cid] != null, betting = rl.stage === 'bet', sel = unit();
  const seg = (v, label, extra = '') => `<button class="seg${v === sel ? ' on' : ''}" data-act="rlunit" data-v="${v}"${extra}${betting ? '' : ' disabled'}>${label}</button>`;
  /* hàng chip luôn có mặt (mờ đi lúc quay) để thanh nút không nhảy chiều cao */
  const row = me ? `<div class="bcu rlu">${UNITS.map((u) => seg(u, u)).join('')}${seg(ERASE, '⌫', ' aria-label="Gỡ cược"')}</div>` : '';
  if (!betting) { bar.innerHTML = row + `<p class="rlwait">${rl.stage === 'spin' || G.rlAnim ? 'Bánh xe đang quay…' : 'Xem kết quả…'}</p>`; return; }
  const rd = !!rl.ready[G.cid], total = st.players.length, done = st.players.filter((p) => rl.ready[p.cid]).length;
  const again = me && !totalBet(rl.bets[G.cid]) && rl.prev[G.cid];
  bar.innerHTML = row +
    `<div class="bcact${host ? ' h' : ''}">` +
    (me ? `${again ? '<button class="ghostbtn" data-act="rlagain">↻ Cược lại</button>' : `<button class="ghostbtn" data-act="rlclear"${totalBet(rl.bets[G.cid]) ? '' : ' disabled'}>Xoá hết</button>`}<button class="${rd ? 'ghostbtn' : 'btn'}" data-act="rlready">${rd ? 'SỬA' : 'XONG ✓'}</button>`
        : '<p class="hint center" style="margin:6px;grid-column:1/-1">Bạn vào giữa ván, chờ ván sau để cược…</p>') +
    (host ? `<button class="btn red" data-act="rlspin">QUAY ${done}/${total}</button>` : '') + '</div>';
}

export function renderOverRL(el, host) {
  const st = G.st, rl = st.rl, r = rl && rl.results;
  if (!r) { el.hidden = true; return; }
  const top = new Set(r.top || []);
  const rows = st.players.filter((p) => r.deltas[p.cid] != null).map((p) => {
    const d = r.deltas[p.cid];
    const won = Object.keys(rl.bets[p.cid] || {}).filter((k) => covers(k, rl.num)).map(nameOf).join(', ');
    return `<div class="srow"><span>${top.has(p.cid) ? '🏆 ' : ''}${esc(p.name)}<small class="hint"> · ${won ? 'trúng ' + esc(won) : 'không trúng cửa nào'}</small></span><b class="${d > 0 ? 'good' : d < 0 ? 'bad' : ''}">${d > 0 ? '+' : ''}${d}</b></div>`;
  }).join('') || '<p class="hint">Ván này không ai cược.</p>';
  const chips = [...st.players].sort((a, b) => (rl.chips[b.cid] || 0) - (rl.chips[a.cid] || 0))
    .map((p) => `<div class="srow"><span>${esc(p.name)}</span><b>💰 ${rl.chips[p.cid] == null ? 0 : rl.chips[p.cid]} · 🏆 ${p.wins}</b></div>`).join('');
  el.innerHTML = `<div class="modal">
    <div class="big"><span class="rlbig ${colorOf(rl.num)}">${rl.num}</span></div>
    <h2>${esc(describe(rl.num))}</h2>
    <div class="scores">${rows}</div><div class="scores">${chips}</div>
    ${host ? '<button class="btn big" data-act="again">VÁN MỚI</button><button class="ghostbtn" data-act="tolobby">Về phòng chờ</button>' : '<p class="hint">Chờ chủ phòng mở ván mới…</p>'}
    <button class="ghostbtn" data-act="closeover">Xem lại bàn</button>
  </div>`;
}

export function rlOnState(st) {
  const rl = st.rl, prev = G.rlPrev;
  const cur = rl ? { round: st.round, stage: rl.stage } : null;
  G.rlPrev = cur;
  if (!cur || st.phase === 'lobby') { stopClock(); G.lastPhase = st.phase; return; }
  if (!prev || prev.round !== cur.round) Snd.sfx('chips', 0.4);
  else if (prev.stage === 'bet' && cur.stage === 'spin') window.scrollTo({ top: 0, behavior: animOn() ? 'smooth' : 'auto' });
  G.lastPhase = st.phase;
}
export function rlResetLocal() {
  clearHostTimers(); stopClock(); cancelAnimationFrame(G.rlRaf);
  G.rlPrev = null; G.rlSpun = null; G.rlShown = null; G.rlAnim = false; G.rlW = 0;
  const box = $('#rRL'); if (box) box.innerHTML = '';
}

registerGame({
  id: 'roulette', title: 'ROULETTE', name: 'Roulette', icon: '🎡', cardTitle: 'Roulette', blurb: '1–6 người · vòng quay 37 số, cược chip ảo',
  createHint: 'Bạn làm chủ phòng: điện thoại của bạn quay bánh xe và giữ luật. Gửi mã phòng cho người chơi cùng (tối đa 6), hoặc chơi với máy.',
  maxPlayers: 6, joinMidGame: true, kickMidGame: true, panel: '#rRL',
  bots: true, botTurn: rlBotTurn, botAct: rlBotAct,
  quietActs: ['rlunit', 'rlclear', 'rlagain', 'rlready', 'rlspin'],
  hostStart: hostStartRL, onResume: rlOnResume, onPlayerJoined: rlOnJoined, resetLocal: rlResetLocal, onState: rlOnState,
  renderLobby: renderLobbyRL, renderGame: () => renderRL(), renderOver: renderOverRL, renderBar: (bar) => renderBarRL(bar),
  hostMessage: rlHostMessage,
  onTap(e) {
    const c = e.target.closest('#rRL .rlc[data-b]');
    if (!c) return false;
    const st = G.st, rl = st.rl;
    if (!rl || rl.stage !== 'bet' || st.phase !== 'playing' || rl.chips[G.cid] == null) return true;
    const k = c.dataset.b, u = unit(), mine = rl.bets[G.cid] || {};
    if (u === ERASE) { if (mine[k]) { send({ t: 'rldel', k }); Snd.sfx('chipoff'); } return true; }
    if (totalBet(mine) + u > rl.chips[G.cid]) { toast('Không đủ chip để cược thêm'); vibrate(60); Snd.sfx('err'); return true; }
    send({ t: 'rlbet', k, d: u }); Snd.sfx('chip');
    return true;
  },
  actions: {
    rlunit(b) { G.rlUnit = b.dataset.v === ERASE ? ERASE : +b.dataset.v; renderActionBar(); },
    rlclear() { send({ t: 'rlclear' }); },
    rlagain() { send({ t: 'rlagain' }); },
    rlready() { const rl = G.st.rl; send({ t: 'rlready', v: !(rl && rl.ready[G.cid]) }); },
    rlspin() { if (G.role === 'host') hostSpin(); },
    rlauto(b) { if (G.role === 'host') { G.st.rlAuto = +b.dataset.v; broadcast(); } },
    botadd() { hostAddBot(); },
    botdel() { hostRemoveBot(); },
  },
});
