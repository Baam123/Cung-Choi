/* Luật Cá ngựa (hàm thuần, không đụng tới giao diện hay mạng).

   Bàn cờ: lưới 15×15, hình chữ thập. Vòng đua 52 ô, đi NGƯỢC chiều kim đồng hồ.
   Có đúng 4 màu (4 ghế 0..3), mỗi màu 4 ngựa. Ghế k xuất phát ở ô số 13k của vòng.

   Vị trí một con ngựa (số nguyên, mỗi ghế có riêng hệ trục của mình):
     -1       đang ở chuồng
     0..51    đang chạy trên vòng (0 = ô xuất phát của ghế đó)
     52..57   đang ở đường vào đích, ô 1..6 (57 = ô số 6 sâu nhất)
   Toạ độ ô trong lưới là [hàng, cột]; ghế 0 ở cạnh dưới, ghế 1 bên phải, ghế 2 trên, ghế 3 bên trái. */

export const SEATS = 4, HORSES = 4, RING_LEN = 52, LANE_LEN = 6;
export const LANE0 = 52;                       // vị trí của ô đường đích số 1
export const GOAL = [54, 55, 56, 57];          // thắng khi cả 4 ngựa nằm kín 4 ô sâu nhất (ô 3,4,5,6)

/* 52 ô của vòng, bắt đầu từ ô xuất phát của ghế 0, đi ngược chiều kim đồng hồ */
export const RING = [
  [14, 8], [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14], [7, 14], [6, 14], [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8], [0, 7], [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0], [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [14, 7],
];

/* ô số j (1..6) của đường đích ghế seat */
export function laneCell(seat, j) {
  switch (seat) {
    case 0: return [14 - j, 7];
    case 1: return [7, 14 - j];
    case 2: return [j, 7];
    default: return [7, j];
  }
}

/* chỉ số trên vòng của vị trí p (0..51) của ghế seat */
export const ringIndex = (seat, p) => (13 * seat + p) % RING_LEN;
export const START_IDX = (seat) => 13 * seat;

/* toạ độ [hàng, cột] của vị trí p (0..57) của ghế seat; -1 (chuồng) thì trả null */
export function cellOf(seat, p) {
  if (p < 0) return null;
  if (p < RING_LEN) return RING[ringIndex(seat, p)];
  return laneCell(seat, p - LANE0 + 1);
}

/* ---- xúc xắc ---- */
export const rollDice = (rnd = Math.random) => [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)];
/* số đặc biệt: hai con giống nhau, hoặc 1-6. Số đặc biệt mới được ra quân và được tung tiếp. */
export const isSpecial = (d) => d[0] === d[1] || (Math.min(d[0], d[1]) === 1 && Math.max(d[0], d[1]) === 6);

export const newGame = () => Array.from({ length: SEATS }, () => Array(HORSES).fill(-1));
export const clonePos = (pos) => pos.map((a) => a.slice());
export const isWin = (pos, seat) => pos[seat].every((p) => p >= GOAL[0]);
export const inLane = (p) => p >= LANE0;

/* Ô sâu nhất trong đường đích mà không có ngựa nhà khác chiếm (ngựa h chính nó không tính) */
export function laneTarget(own, h) {
  for (let q = 57; q >= LANE0; q--) {
    let taken = false;
    for (let i = 0; i < HORSES; i++) if (i !== h && own[i] === q) { taken = true; break; }
    if (!taken) return q;
  }
  return LANE0;
}

/* Mọi nước đi hợp lệ của ghế seat với cặp xúc xắc dice.
   Mỗi nước: { h, from, to, kind:'exit'|'move'|'step' }.
   - exit : ra quân (chỉ khi số đặc biệt), ngựa đặt vào ô xuất phát và dừng ở đó. Chỉ liệt kê 1 nước ra quân.
   - move : đi đúng tổng hai xúc xắc (không được vượt quá ô đích sâu nhất còn trống).
   - step : đã quá số ô còn lại thì đứng yên, nhưng số đặc biệt cho lên đúng 1 ô. */
export function legalMoves(pos, seat, dice) {
  const own = pos[seat], S = dice[0] + dice[1], sp = isSpecial(dice);
  const out = [];
  let exitListed = false;
  for (let h = 0; h < HORSES; h++) {
    const p = own[h];
    if (p < 0) {
      if (sp && !exitListed && !own.includes(0)) { out.push({ h, from: -1, to: 0, kind: 'exit' }); exitListed = true; }
      continue;
    }
    const d = laneTarget(own, h) - p;
    if (d <= 0) continue;
    let to, kind;
    if (S <= d) { to = p + S; kind = 'move'; }
    else if (sp) { to = p + 1; kind = 'step'; }
    else continue;
    if (own.includes(to)) continue;                       // cùng màu không được chung ô
    out.push({ h, from: p, to, kind });
  }
  return out;
}

/* Thực hiện nước đi (sửa trực tiếp pos). Trả về { from, to, caps:[{s,h,at}] } — các ngựa bị đá về chuồng. */
export function applyMove(pos, seat, mv) {
  const caps = [];
  pos[seat][mv.h] = mv.to;
  if (mv.to < RING_LEN) {
    const r = ringIndex(seat, mv.to);
    for (let s = 0; s < SEATS; s++) {
      if (s === seat) continue;
      for (let h = 0; h < HORSES; h++) {
        const q = pos[s][h];
        if (q >= 0 && q < RING_LEN && ringIndex(s, q) === r) { caps.push({ s, h, at: q }); pos[s][h] = -1; }
      }
    }
  }
  return { from: mv.from, to: mv.to, caps };
}

/* các vị trí đi qua khi chạy từ from đến to (để hoạt ảnh bước từng ô); ra quân thì chỉ có ô xuất phát */
export function pathOf(from, to) {
  if (from < 0) return [0];
  const a = [];
  for (let p = from + 1; p <= to; p++) a.push(p);
  return a;
}

/* tiến độ của một ghế: tổng "độ xa" của 4 con (dùng để xếp hạng, tính điểm cho máy) */
export const progress = (own) => own.reduce((s, p) => s + (p < 0 ? 0 : p + 1), 0);
