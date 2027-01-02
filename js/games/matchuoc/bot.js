/* Máy chơi Mạt chược (hàm thuần). Chỉ dùng bài của chính nó và những gì cả bàn cùng thấy, không nhìn lén.
   Cách nghĩ: đếm còn thiếu bao nhiêu bước nữa thì ù (shanten), đánh quân làm con số đó nhỏ nhất
   và còn nhiều quân "đợi" nhất.
     'easy'   — mức Dễ: đôi lúc đánh bừa, ít để ý quân đợi, đủ 4 phu + 1 đôi là ù.
     'nice'   — mức Vừa: nuôi bài đẹp, chưa đẹp thì chưa ù (gần hết bài mới chịu ù bài thường).
     'normal' — đánh hộ người bị mất kết nối: tính cả quân đợi, đủ bộ là ù. */
import { counts, isWin, kindOf, selfKongs } from './rules.js';

/* Tường bài còn từ chừng này quân trở xuống thì máy mức Vừa thôi nuôi bài đẹp, đủ bộ là ù (để ván không hoà suông) */
export const LATE_WALL = 40;

const memo = new Map();
/* Các cách tách một chất thành [số phu, số bộ dở, có mắt chưa]. seq = chất này ghép được dây liên tiếp */
function parts(c, seq) {
  const key = (seq ? 's' : 'h') + c.join('');
  let out = memo.get(key);
  if (out) return out;
  const found = new Set();
  const go = (i, m, p, h) => {
    while (i < c.length && !c[i]) i++;
    if (i === c.length) { found.add(m * 100 + p * 10 + h); return; }
    const use = (list, nm, np, nh) => {
      list.forEach((j) => c[j]--);
      go(i, nm, np, nh);
      list.forEach((j) => c[j]++);
    };
    if (c[i] >= 3) use([i, i, i], m + 1, p, h);
    if (seq && c[i + 1] && c[i + 2]) use([i, i + 1, i + 2], m + 1, p, h);
    if (c[i] >= 2) { if (!h) use([i, i], m, p, 1); use([i, i], m, p + 1, h); }
    if (seq && c[i + 1]) use([i, i + 1], m, p + 1, h);
    if (seq && c[i + 2]) use([i, i + 2], m, p + 1, h);
    const n = c[i]; c[i] = 0; go(i + 1, m, p, h); c[i] = n;       // bỏ lẻ các quân còn lại ở vị trí này
  };
  go(0, 0, 0, 0);
  const all = [...found].map((v) => [(v / 100) | 0, ((v / 10) | 0) % 10, v % 10]);
  out = all.filter((a) => !all.some((b) => b !== a && b[0] >= a[0] && b[1] >= a[1] && b[2] >= a[2]));
  memo.set(key, out);
  return out;
}

/* -1 = đã ù, 0 = đang chờ 1 quân, càng lớn càng xa. c = mảng đếm 34 loại trên tay, melds = số phu đã hạ */
export function shanten(c, melds) {
  let acc = [[0, 0, 0]];
  for (const [from, to, seq] of [[0, 9, true], [9, 18, true], [18, 27, true], [27, 34, false]]) {
    const opts = parts(c.slice(from, to), seq), next = new Map();
    for (const [m, p, h] of acc) {
      for (const [m2, p2, h2] of opts) {
        const v = [m + m2, Math.min(4, p + p2), Math.min(1, h + h2)];
        next.set(v[0] * 100 + v[1] * 10 + v[2], v);
      }
    }
    acc = [...next.values()];
  }
  let best = 8;
  for (const [m, p, h] of acc) {
    const M = Math.min(4, m + melds);
    best = Math.min(best, 8 - 2 * M - Math.min(p, 4 - M) - h);
  }
  return best;
}
/* Số quân chưa lộ diện mà bốc được thì tiến thêm một bước */
function waits(c, melds, seen, now) {
  let n = 0;
  for (let k = 0; k < 34; k++) {
    if (seen[k] >= 4) continue;
    c[k]++;
    if (shanten(c, melds) < now) n += 4 - seen[k];
    c[k]--;
  }
  return n;
}
/* quân lẻ loi thì đáng bỏ trước: chữ rồi tới 1, 9 */
function lonely(c, k) {
  if (c[k] > 1) return 0;
  if (k >= 27) return 3;
  const r = k % 9, near = (d) => r + d >= 0 && r + d <= 8 && c[k + d] > 0;
  if (near(-1) || near(1)) return 0;
  if (near(-2) || near(2)) return 1;
  return r === 0 || r === 8 ? 2.5 : 2;
}

/* view = { hand:[id], melds:[{type,tiles}], seen:mảng đếm 34 loại đã thấy (cả bài mình), drawn:id|null } */
export function chooseDiscard(view, level, rnd = Math.random) {
  const c = counts(view.hand), melds = view.melds.length;
  if (level === 'easy' && rnd() < 0.25) return view.hand[(rnd() * view.hand.length) | 0];
  const cand = [];
  for (let k = 0; k < 34; k++) {
    if (!c[k]) continue;
    const alone = lonely(c, k);
    c[k]--;
    cand.push({ k, s: shanten(c, melds), alone, w: 0 });
    c[k]++;
  }
  const low = Math.min(...cand.map((x) => x.s));
  const top = cand.filter((x) => x.s === low);
  if (level !== 'easy') top.forEach((x) => { c[x.k]--; x.w = waits(c, melds, view.seen, x.s); c[x.k]++; });
  top.sort((a, b) => b.w - a.w || b.alone - a.alone || rnd() - 0.5);
  const ids = view.hand.filter((id) => kindOf(id) === top[0].k);
  return ids.includes(view.drawn) ? view.drawn : ids[0];
}

/* ---------- bài đẹp (máy mức Vừa). Trúng một kiểu là đủ:
   một chất (được kèm chữ) · toàn phỗng · có phỗng chữ (Trung, Phát, Bạch hoặc gió chỗ mình ngồi) ---------- */
const niceHonors = (seat) => [31, 32, 33, 27 + seat];
const suitOf = (k) => (k < 27 ? (k / 9) | 0 : -1);          // -1 = quân chữ

/* hand = bài trên tay đã gồm quân ù */
export function isNice(hand, melds, seat) {
  if (!isWin(hand)) return false;
  const suits = new Set([...hand, ...melds.flatMap((m) => m.tiles)].map((id) => suitOf(kindOf(id))));
  suits.delete(-1);
  if (suits.size <= 1) return true;
  const c = counts(hand);
  if (!melds.some((m) => m.type === 'chi') && c.every((n) => n === 0 || n === 2 || n === 3) && c.filter((n) => n === 2).length === 1) return true;
  return niceHonors(seat).some((k) => c[k] >= 3 || melds.some((m) => kindOf(m.tiles[0]) === k));
}
/* Giống shanten() nhưng là khoảng cách tới một bài đẹp: lấy kiểu gần nhất trong ba kiểu trên */
function niceShanten(c, melds, seat, seen) {
  let best = 9;
  for (let u = 0; u < 3; u++) {                                              // một chất
    if (melds.some((m) => { const s = suitOf(kindOf(m.tiles[0])); return s >= 0 && s !== u; })) continue;
    best = Math.min(best, shanten(c.map((n, k) => (suitOf(k) < 0 || suitOf(k) === u ? n : 0)), melds.length));
  }
  if (!melds.some((m) => m.type === 'chi')) {                                // toàn phỗng
    let sets = melds.length, pairs = 0;
    c.forEach((n) => { if (n >= 3) sets++; else if (n === 2) pairs++; });
    const need = 4 - Math.min(4, sets), fromPairs = Math.min(need, Math.max(0, pairs - 1));
    best = Math.min(best, fromPairs + 2 * (need - fromPairs) + (pairs ? 0 : 1) - 1);
  }
  for (const h of niceHonors(seat)) {                                        // có phỗng chữ
    if (melds.some((m) => kindOf(m.tiles[0]) === h)) return Math.min(best, shanten(c, melds.length));
    const need = 3 - Math.min(3, c[h]);
    if (melds.length >= 4 || need > 4 - seen[h]) continue;                   // không còn đủ quân
    const rest = c.slice(); rest[h] = 0;
    best = Math.min(best, shanten(rest, melds.length + 1) + need);
  }
  return best;
}
function niceDiscard(view, rnd) {
  const c = counts(view.hand), dist = () => niceShanten(c, view.melds, view.seat, view.seen);
  const cand = [];
  for (let k = 0; k < 34; k++) {
    if (!c[k]) continue;
    const alone = lonely(c, k);
    c[k]--;
    cand.push({ k, s: dist(), alone, w: 0 });
    c[k]++;
  }
  const low = Math.min(...cand.map((x) => x.s));
  const top = cand.filter((x) => x.s === low);
  top.forEach((x) => {
    c[x.k]--;
    for (let k = 0; k < 34; k++) {
      if (view.seen[k] >= 4) continue;
      c[k]++;
      if (dist() < x.s) x.w += 4 - view.seen[k];
      c[k]--;
    }
    c[x.k]++;
  });
  top.sort((a, b) => b.w - a.w || b.alone - a.alone || rnd() - 0.5);
  const ids = view.hand.filter((id) => kindOf(id) === top[0].k);
  return ids.includes(view.drawn) ? view.drawn : ids[0];
}
function niceTurn(view, rnd) {
  const c = counts(view.hand), dist = (a, melds) => niceShanten(a, melds, view.seat, view.seen);
  if (view.drawn !== null) {
    if (isNice(view.hand, view.melds, view.seat)) return { type: 'hu' };
    for (const k of selfKongs(view.hand, view.melds)) {
      const after = c.slice(); after[k.kind] = 0;
      const without = c.slice(); without[k.kind]--;
      const melds = k.type === 'ckong' ? [...view.melds, { type: 'ckong', tiles: [k.kind * 4] }] : view.melds;
      if (dist(after, melds) <= dist(without, view.melds)) return { type: 'kong', kind: k.kind };
    }
  }
  return { type: 'discard', id: niceDiscard(view, rnd) };
}
function niceClaim(view, opts) {
  if (opts.hu && isNice([...view.hand, view.last], view.melds, view.seat)) return { type: 'hu' };
  const c = counts(view.hand), dist = (a, melds) => niceShanten(a, melds, view.seat, view.seen);
  const now = dist(c, view.melds);
  const take = (type, ids) => {
    const a = c.slice(); ids.forEach((id) => a[kindOf(id)]--);
    return { a, melds: [...view.melds, { type, tiles: [...ids, view.last] }] };
  };
  const bestAfter = (type, ids) => {                     // ăn/phỗng xong còn phải đánh 1 quân
    const { a, melds } = take(type, ids);
    let best = 9;
    for (let k = 0; k < 34; k++) if (a[k]) { a[k]--; best = Math.min(best, dist(a, melds)); a[k]++; }
    return best;
  };
  if (opts.kong) { const { a, melds } = take('kong', opts.kong); if (dist(a, melds) <= now) return { type: 'kong' }; }
  if (opts.pong && bestAfter('pong', opts.pong) < now) return { type: 'pong' };
  let pick = -1, low = now;
  opts.chi.forEach((ids, i) => { const s = bestAfter('chi', ids); if (s < low) { low = s; pick = i; } });
  return pick >= 0 ? { type: 'chi', v: pick } : { type: 'pass' };
}

export function chooseTurn(view, level, rnd = Math.random) {
  if (level === 'nice') {
    if (view.wall > LATE_WALL) return niceTurn(view, rnd);
    level = 'normal';
  }
  const c = counts(view.hand), melds = view.melds.length;
  if (view.drawn !== null) {
    if (shanten(c, melds) === -1) return { type: 'hu' };
    for (const k of view.wall ? selfKongs(view.hand, view.melds) : []) {     // hết tường thì không khui được (engine từ chối, ván sẽ đứng)
      const after = c.slice();
      after[k.kind] = 0;
      const without = c.slice(); without[k.kind]--;
      if (shanten(after, melds + (k.type === 'ckong' ? 1 : 0)) <= shanten(without, melds)) return { type: 'kong', kind: k.kind };
    }
  }
  return { type: 'discard', id: chooseDiscard(view, level, rnd) };
}

/* Trả lời lời hỏi: opts như claimsFor(). Trả về {type, v} */
export function chooseClaim(view, opts, level, rnd = Math.random) {
  if (level === 'nice') {
    if (view.wall > LATE_WALL) return niceClaim(view, opts);
    level = 'normal';
  }
  if (opts.hu) return { type: 'hu' };
  const c = counts(view.hand), melds = view.melds.length, now = shanten(c, melds);
  const after = (ids) => { const a = c.slice(); ids.forEach((id) => a[kindOf(id)]--); return a; };
  /* sau khi ăn/phỗng còn phải đánh 1 quân: lấy kết quả tốt nhất trong các quân có thể đánh */
  const bestAfter = (ids) => {
    const a = after(ids);
    let best = 8;
    for (let k = 0; k < 34; k++) if (a[k]) { a[k]--; best = Math.min(best, shanten(a, melds + 1)); a[k]++; }
    return best;
  };
  if (level === 'easy' && rnd() < 0.35) return { type: 'pass' };
  if (opts.kong && shanten(after(opts.kong), melds + 1) <= now) return { type: 'kong' };
  if (opts.pong && bestAfter(opts.pong) < now) return { type: 'pong' };
  let pick = -1, low = now;
  opts.chi.forEach((ids, i) => { const s = bestAfter(ids); if (s < low) { low = s; pick = i; } });
  return pick >= 0 ? { type: 'chi', v: pick } : { type: 'pass' };
}
