/* Vật lý bi-a (hàm thuần, không đụng tới giao diện).
   TẤT ĐỊNH: chỉ dùng + − × ÷ và căn bậc hai nên mọi điện thoại chạy ra cùng một kết quả từng chút một.
   Nhờ vậy chủ phòng chỉ cần gửi "vị trí các bi + cú đánh", máy nào cũng tự chạy lại để xem bi lăn.

   Đơn vị: cm (bàn 9 feet: 254 × 127, bi đường kính 5,72). Trục x chạy theo chiều dài bàn, y theo chiều rộng.
   pos là mảng 16 phần tử: pos[0] = bi cái, pos[1..15] = bi số; mỗi phần tử là [x, y], hoặc null nếu bi không còn trên bàn. */
export const L = 254, W = 127, R = 2.86, D = R * 2;
export const PR_CORNER = 6.9, PR_SIDE = 6.4;                   // bán kính "miệng lỗ": tâm bi lọt vào vòng này là rơi
export const POCKETS = [[0, 0, PR_CORNER], [L / 2, 0, PR_SIDE], [L, 0, PR_CORNER], [0, W, PR_CORNER], [L / 2, W, PR_SIDE], [L, W, PR_CORNER]];
export const HEAD_X = L / 4, FOOT_X = (L * 3) / 4;             // đường "đầu bàn" và điểm đặt bi đầu tam giác

export const DT = 1 / 480;                                    // bước mô phỏng (giây)
export const VMIN = 40, VMAX = 520;                           // vận tốc bi cái (cm/s) khi lực = 0 và lực = 100%
const FRIC = 85;                                              // cloth làm bi chậm dần đều (cm/s²)
const STOP = 2;                                               // chậm hơn mức này thì dừng hẳn
const E_BALL = 0.95, E_RAIL = 0.72;                            // độ nảy giữa hai bi / khi đập băng
const T_MAX = 25;                                             // chốt chặn an toàn (giây mô phỏng)

export function makeSim(pos) {
  const balls = pos.map((p) => ({ x: p ? p[0] : 0, y: p ? p[1] : 0, vx: 0, vy: 0, on: !!p }));
  return { balls, t: 0, ev: [], potted: [], first: -1, tFirst: -1, railAfter: false, railSet: [], last: false };
}

/* Đánh bi cái theo hướng (dx, dy), lực pw từ 0 đến 1 */
export function shoot(sim, dx, dy, pw) {
  const n = Math.sqrt(dx * dx + dy * dy) || 1, p = pw < 0 ? 0 : pw > 1 ? 1 : pw;
  const v = VMIN + p * (VMAX - VMIN), c = sim.balls[0];
  c.vx = (dx / n) * v; c.vy = (dy / n) * v;
}

/* Một bước mô phỏng. Trả về true nếu còn bi đang chuyển động. */
export function step(sim) {
  const b = sim.balls, n = b.length;
  let any = false;
  for (let i = 0; i < n; i++) {
    const a = b[i];
    if (!a.on || (a.vx === 0 && a.vy === 0)) continue;
    any = true;
    a.x += a.vx * DT; a.y += a.vy * DT;
    const s = Math.sqrt(a.vx * a.vx + a.vy * a.vy), ns = s - FRIC * DT;
    if (ns < STOP) { a.vx = 0; a.vy = 0; } else { const k = ns / s; a.vx *= k; a.vy *= k; }
    /* rơi lỗ */
    for (let q = 0; q < 6; q++) {
      const P = POCKETS[q], dx = a.x - P[0], dy = a.y - P[1];
      if (dx * dx + dy * dy < P[2] * P[2]) {
        a.on = false; a.vx = 0; a.vy = 0; a.x = P[0]; a.y = P[1];
        sim.potted.push({ id: i, t: sim.t, pocket: q });
        sim.ev.push({ t: sim.t, k: 'p', a: i, p: q });
        break;
      }
    }
    if (!a.on) continue;
    /* va băng */
    let rail = 0;
    if (a.x < R) { a.x = R; if (a.vx < 0) { rail = -a.vx; a.vx = -a.vx * E_RAIL; a.vy *= 0.985; } }
    else if (a.x > L - R) { a.x = L - R; if (a.vx > 0) { rail = a.vx; a.vx = -a.vx * E_RAIL; a.vy *= 0.985; } }
    if (a.y < R) { a.y = R; if (a.vy < 0) { rail = rail > -a.vy ? rail : -a.vy; a.vy = -a.vy * E_RAIL; a.vx *= 0.985; } }
    else if (a.y > W - R) { a.y = W - R; if (a.vy > 0) { rail = rail > a.vy ? rail : a.vy; a.vy = -a.vy * E_RAIL; a.vx *= 0.985; } }
    if (rail > 0) {
      if (rail > 6) sim.ev.push({ t: sim.t, k: 'r', a: i, v: rail });
      if (sim.first >= 0) { sim.railAfter = true; if (i !== 0 && sim.railSet.indexOf(i) < 0) sim.railSet.push(i); }
    }
  }
  /* va chạm giữa các bi */
  for (let i = 0; i < n - 1; i++) {
    const a = b[i]; if (!a.on) continue;
    const am = a.vx !== 0 || a.vy !== 0;
    for (let j = i + 1; j < n; j++) {
      const c = b[j]; if (!c.on) continue;
      if (!am && c.vx === 0 && c.vy === 0) continue;
      let dx = c.x - a.x, dy = c.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= D * D) continue;
      const d = Math.sqrt(d2);
      if (d > 1e-9) { dx /= d; dy /= d; } else { dx = 1; dy = 0; }
      const rv = (a.vx - c.vx) * dx + (a.vy - c.vy) * dy;      // tốc độ lại gần nhau theo phương nối tâm
      if (rv > 0) {
        const J = (rv * (1 + E_BALL)) / 2;
        a.vx -= J * dx; a.vy -= J * dy; c.vx += J * dx; c.vy += J * dy;
        if (sim.first < 0 && (i === 0 || j === 0)) { sim.first = i === 0 ? j : i; sim.tFirst = sim.t; }
        if (rv > 8) sim.ev.push({ t: sim.t, k: 'h', a: i, b: j, v: rv });
      }
      const push = (D - d) / 2;                                // tách hai bi đang chồng lên nhau
      a.x -= dx * push; a.y -= dy * push; c.x += dx * push; c.y += dy * push;
    }
  }
  sim.t += DT;
  return any;
}

/* Chạy cho tới khi mọi bi dừng (hoặc quá T_MAX giây) */
export function runToEnd(sim, maxT = T_MAX) {
  while (step(sim)) if (sim.t > maxT) { for (const a of sim.balls) { a.vx = 0; a.vy = 0; } break; }
  sim.last = true;
  return sim;
}
export const settled = (sim) => sim.balls.every((a) => !a.on || (a.vx === 0 && a.vy === 0));

/* Vị trí cuối (làm tròn 3 chữ số để lưu/gửi gọn). Bi không còn trên bàn là null. */
export function snapshot(sim) {
  const r = (v) => Math.round(v * 1000) / 1000;
  return sim.balls.map((a) => (a.on ? [r(a.x), r(a.y)] : null));
}

/* Nhìn trước đường đi của bi cái theo hướng (dx, dy): chạm bi nào trước, hay chạm băng.
   Trả về { t: quãng đường tâm bi cái đi được, hit: số bi bị chạm hoặc -1, gx, gy: vị trí tâm bi cái lúc chạm,
            ox, oy: hướng bi bị chạm lăn đi, tx, ty: hướng bi cái rẽ sang (đường tiếp tuyến) } */
export function aimLine(pos, dx, dy) {
  const c = pos[0]; if (!c) return null;
  const n = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / n, uy = dy / n;
  let best = Infinity, hit = -1;
  for (let k = 1; k < pos.length; k++) {
    const p = pos[k]; if (!p) continue;
    const wx = p[0] - c[0], wy = p[1] - c[1], proj = wx * ux + wy * uy;
    if (proj <= 0) continue;
    const perp2 = wx * wx + wy * wy - proj * proj;
    if (perp2 >= D * D) continue;
    const t = proj - Math.sqrt(D * D - perp2);
    if (t >= 0 && t < best) { best = t; hit = k; }
  }
  let tw = Infinity;
  if (ux > 1e-9) tw = Math.min(tw, (L - R - c[0]) / ux); else if (ux < -1e-9) tw = Math.min(tw, (R - c[0]) / ux);
  if (uy > 1e-9) tw = Math.min(tw, (W - R - c[1]) / uy); else if (uy < -1e-9) tw = Math.min(tw, (R - c[1]) / uy);
  if (tw < 0) tw = 0;
  if (hit < 0 || tw < best) { best = tw; hit = -1; }
  const gx = c[0] + ux * best, gy = c[1] + uy * best;
  const out = { t: best, hit, gx, gy, ox: 0, oy: 0, tx: 0, ty: 0 };
  if (hit >= 0) {
    const p = pos[hit]; let nx = p[0] - gx, ny = p[1] - gy; const nn = Math.sqrt(nx * nx + ny * ny) || 1; nx /= nn; ny /= nn;
    out.ox = nx; out.oy = ny;
    const dot = ux * nx + uy * ny; let tx = ux - dot * nx, ty = uy - dot * ny; const tn = Math.sqrt(tx * tx + ty * ty);
    if (tn > 1e-6) { out.tx = tx / tn; out.ty = ty / tn; }
  }
  return out;
}

/* Bi cái có đặt được ở (x, y) không? zone 'kitchen' = sau đường đầu bàn (cú phá bi), 'any' = bất cứ đâu */
export function canPlace(pos, x, y, zone) {
  if (!(x >= R && x <= L - R && y >= R && y <= W - R)) return false;
  if (zone === 'kitchen' && x > HEAD_X) return false;
  for (let k = 1; k < pos.length; k++) {
    const p = pos[k]; if (!p) continue;
    const dx = p[0] - x, dy = p[1] - y;
    if (dx * dx + dy * dy < (D + 0.05) * (D + 0.05)) return false;
  }
  for (const P of POCKETS) { const dx = x - P[0], dy = y - P[1]; if (dx * dx + dy * dy < (P[2] + 0.5) * (P[2] + 0.5)) return false; }
  return true;
}
/* Gần (x, y) nhất mà đặt được: dùng khi người chơi kéo bi cái sang chỗ đang bị bi khác chiếm */
export function nearestPlace(pos, x, y, zone) {
  const maxX = zone === 'kitchen' ? HEAD_X : L - R;
  const cx = Math.min(maxX, Math.max(R, x)), cy = Math.min(W - R, Math.max(R, y));
  if (canPlace(pos, cx, cy, zone)) return [cx, cy];
  for (let r = 0.8; r <= 60; r += 0.8) {
    for (let a = 0; a < 24; a++) {
      const th = (a / 24) * 6.283185307179586, px = cx + r * Math.cos(th), py = cy + r * Math.sin(th);
      if (canPlace(pos, px, py, zone)) return [px, py];
    }
  }
  return null;
}
