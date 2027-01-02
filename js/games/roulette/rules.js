/* Luật Roulette châu Âu (hàm thuần, dễ kiểm thử).
   Vòng quay 37 ô: 0 (xanh) và 1–36 (đỏ/đen). Chỉ có một số 0.
   Cửa cược: một số (ăn 35), đỏ/đen, chẵn/lẻ, 1–18 / 19–36 (ăn 1), nhóm 12 số và cột (ăn 2).
   Về số 0 thì mọi cửa ngoài đều thua. */

/* thứ tự các số trên vòng quay châu Âu, bắt đầu từ ô 0 ở trên cùng */
export const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = (n) => (n === 0 ? 'g' : RED.has(n) ? 'r' : 'k');

export const CHIPS = 1000;                 // chip khi bắt đầu, hoặc khi hết sạch thì được nạp lại
export const UNITS = [10, 50, 100, 500];   // các mức chip bấm một lần

const OUTSIDE = {
  red: { pay: 1, name: 'Đỏ', has: (n) => RED.has(n) },
  black: { pay: 1, name: 'Đen', has: (n) => !RED.has(n) },
  odd: { pay: 1, name: 'Lẻ', has: (n) => n % 2 === 1 },
  even: { pay: 1, name: 'Chẵn', has: (n) => n % 2 === 0 },
  low: { pay: 1, name: '1–18', has: (n) => n <= 18 },
  high: { pay: 1, name: '19–36', has: (n) => n >= 19 },
  d1: { pay: 2, name: '1–12', has: (n) => n <= 12 },
  d2: { pay: 2, name: '13–24', has: (n) => n >= 13 && n <= 24 },
  d3: { pay: 2, name: '25–36', has: (n) => n >= 25 },
  c1: { pay: 2, name: 'Cột 1', has: (n) => n % 3 === 1 },
  c2: { pay: 2, name: 'Cột 2', has: (n) => n % 3 === 2 },
  c3: { pay: 2, name: 'Cột 3', has: (n) => n % 3 === 0 },
};
/* mã cửa cược: 'n0'…'n36' là một số, còn lại là cửa ngoài */
export const KEYS = [...ORDER.map((n) => 'n' + n), ...Object.keys(OUTSIDE)];
const VALID = new Set(KEYS);
export const isKey = (k) => VALID.has(k);

export const paysOf = (k) => (k[0] === 'n' ? 35 : OUTSIDE[k].pay);
export const nameOf = (k) => (k[0] === 'n' ? 'số ' + k.slice(1) : OUTSIDE[k].name);
export function covers(k, n) {
  if (k[0] === 'n') return Number(k.slice(1)) === n;
  return n !== 0 && OUTSIDE[k].has(n);
}
export const describe = (n) => (n === 0 ? '0 · Xanh' : `${n} · ${RED.has(n) ? 'Đỏ' : 'Đen'} · ${n % 2 ? 'Lẻ' : 'Chẵn'} · ${n <= 18 ? '1–18' : '19–36'}`);

export const totalBet = (bets) => Object.values(bets || {}).reduce((a, b) => a + b, 0);
export const spinNumber = (rng = Math.random) => Math.min(36, Math.floor(rng() * 37));

/* Tiền lời (+) hoặc lỗ (−) của một người khi bi dừng ở số n */
export function payout(bets, n) {
  let d = 0;
  for (const [k, a] of Object.entries(bets || {})) d += covers(k, n) ? a * paysOf(k) : -a;
  return d;
}

/* Đặt thêm một mức chip vào một cửa. Trả về bảng cược mới, hoặc null nếu không hợp lệ */
export function addBet(bets, key, unit, chips) {
  if (!isKey(key) || !UNITS.includes(unit) || totalBet(bets) + unit > chips) return null;
  return { ...(bets || {}), [key]: ((bets && bets[key]) || 0) + unit };
}

/* Máy tự đặt cược: 1–3 cửa (phần lớn là cửa ngoài), tổng không quá một phần ba số chip đang có */
export function botBets(chips, rng = Math.random) {
  const bets = {}, outside = Object.keys(OUTSIDE);
  let room = Math.floor(chips / 3);
  const n = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const single = rng() < 0.25;
    const key = single ? 'n' + Math.floor(rng() * 37) : outside[Math.floor(rng() * outside.length)];
    const opts = UNITS.filter((u) => u <= room && (!single || u <= 50));
    if (!opts.length) break;
    const u = opts[Math.floor(rng() * opts.length)];
    bets[key] = (bets[key] || 0) + u; room -= u;
  }
  if (!totalBet(bets) && chips >= UNITS[0]) bets.red = UNITS[0];
  return bets;
}
