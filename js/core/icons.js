/* Logo của từng trò ở trang chủ: ô vuông bo góc, màu nổi, hình đơn giản. Tất cả tự vẽ bằng SVG (64×64),
   không dùng ảnh ngoài và không phụ thuộc phông chữ của máy (trừ vài con số in đậm). Muốn đổi logo trò nào
   thì sửa đúng hàm của trò đó, muốn thêm trò mới thì thêm một dòng vào ICONS. */
const CREAM = '#fff4dc', INK = '#3d2314', RED = '#d62839';

/* ô nền: màu chính + lớp sáng nhẹ chuyển dần từ trên xuống cho có khối (mỗi logo một id riêng vì cùng nằm trên một trang) */
let uid = 0;
const tile = (c, body) => {
  const g = 'gi' + (++uid);
  return `<svg class="gico" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="${c}"/><rect width="64" height="64" rx="16" fill="url(#${g})"/>${body}</svg>`;
};

/* các hình chất bài, vẽ quanh gốc (0,0), cao khoảng 10 đơn vị */
const SUIT = {
  heart: (f) => `<path d="M0 5.2C-8.6-.6-6.4-7.4 0-3.2 6.4-7.4 8.6-.6 0 5.2Z" fill="${f}"/>`,
  diamond: (f) => `<path d="M0-5.6 4.6 0 0 5.6-4.6 0Z" fill="${f}"/>`,
  spade: (f) => `<path d="M0-5.6C8.4 0 6.6 6 0 3.4-6.6 6-8.4 0 0-5.6Z" fill="${f}"/><path d="M-1.8 7 0 2.6 1.8 7Z" fill="${f}"/>`,
};
const at = (x, y, s, a, inner) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${inner}</g>`;
const card = (x, y, a, inner, w = 22, h = 31) => at(x, y, 1, a, `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3.4" fill="${CREAM}" stroke="${INK}" stroke-opacity=".35" stroke-width="1"/>${inner}`);
const num = (x, y, size, fill, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,'Segoe UI',Arial,sans-serif" font-weight="900" font-size="${size}" fill="${fill}">${t}</text>`;

const ICONS = {
  /* Lô tô: quả bóng bốc số */
  loto: () => tile('#e8505b',
    `<circle cx="32" cy="34" r="21" fill="#a52a36" opacity=".35"/>
     <circle cx="32" cy="32" r="21" fill="${CREAM}"/>
     <circle cx="32" cy="32" r="13.5" fill="#fffdf6" stroke="${INK}" stroke-opacity=".25" stroke-width="1.2"/>
     ${num(32, 38.2, 17, INK, '45')}
     <path d="M17.6 24.5A16 16 0 0 1 27 17" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.6" stroke-linecap="round"/>`),

  /* Bầu cua: con cua đỏ có mai, càng, chân khớp và mắt cuống */
  baucua: () => tile('#f6b21a',
    `<g fill="none" stroke="#b32a17" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
       <path d="M19.5 38 9.5 36.5 6 43M20.5 42.5 11 46.5 9 53.5M24 45.5 17 51.5 16.5 58"/>
       <path d="M44.5 38 54.5 36.5 58 43M43.5 42.5 53 46.5 55 53.5M40 45.5 47 51.5 47.5 58"/>
     </g>
     <g stroke="#b32a17" stroke-width="1.2" stroke-linejoin="round">
       <path d="M21.5 32 14.5 26.5" fill="none" stroke="#d9381e" stroke-width="4.2" stroke-linecap="round"/>
       <path d="M42.5 32 49.5 26.5" fill="none" stroke="#d9381e" stroke-width="4.2" stroke-linecap="round"/>
       <ellipse cx="9.4" cy="17.5" rx="4.1" ry="9" transform="rotate(-22 9.4 17.5)" fill="#e8452c"/>
       <ellipse cx="16.6" cy="21.6" rx="4.4" ry="7.6" transform="rotate(24 16.6 21.6)" fill="#ef5a3d"/>
       <ellipse cx="54.6" cy="17.5" rx="4.1" ry="9" transform="rotate(22 54.6 17.5)" fill="#e8452c"/>
       <ellipse cx="47.4" cy="21.6" rx="4.4" ry="7.6" transform="rotate(-24 47.4 21.6)" fill="#ef5a3d"/>
     </g>
     <path d="M26.5 30.5V24.5M37.5 30.5V24.5" stroke="#e8452c" stroke-width="3.2" stroke-linecap="round"/>
     <ellipse cx="32" cy="38.5" rx="19.5" ry="14" fill="#a92614" opacity=".45"/>
     <ellipse cx="32" cy="37" rx="19.5" ry="14" fill="#e8452c" stroke="#b32a17" stroke-width="1.4"/>
     <path d="M17.5 33C20 27 26 24.6 32 24.6" fill="none" stroke="#ff9a7c" stroke-width="2.4" stroke-linecap="round"/>
     <g fill="#c4301b"><circle cx="23.5" cy="38.5" r="2"/><circle cx="40.5" cy="38.5" r="2"/><circle cx="32" cy="44.2" r="2.2"/><circle cx="28" cy="33.4" r="1.4"/><circle cx="36" cy="33.4" r="1.4"/></g>
     <circle cx="26.5" cy="23.6" r="4.3" fill="${CREAM}" stroke="#b32a17" stroke-width="1.2"/><circle cx="37.5" cy="23.6" r="4.3" fill="${CREAM}" stroke="#b32a17" stroke-width="1.2"/>
     <circle cx="26.9" cy="24.2" r="2.1" fill="${INK}"/><circle cx="37.1" cy="24.2" r="2.1" fill="${INK}"/>
     <circle cx="27.6" cy="23.4" r=".75" fill="#fff"/><circle cx="37.8" cy="23.4" r=".75" fill="#fff"/>
     <path d="M29.2 31.2Q32 33.6 34.8 31.2" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`),

  /* Ô ăn quan: bàn gỗ có hai ô quan hai đầu, sáu ô dân và các viên sỏi */
  oanquan: () => {
    const pebbles = [[23.3, 25.2, [[-2.4, -1.6], [2.2, -1.2], [0, 2.4]]], [32, 25.2, [[-2.2, -1.2], [2.4, 0.4], [-.6, 2.4], [1.2, -2.4]]], [40.7, 25.2, [[-1.8, -1.8], [1.8, 1.6]]],
      [23.3, 37.2, [[-2, 0], [1.6, -2.2], [1.8, 2]]], [32, 37.2, [[-2.4, 1.6], [2, -1.8], [.4, .6]]], [40.7, 37.2, [[-2.2, -1.4], [2.2, -.6], [-.4, 2.4], [1.6, 2.6]]]];
    const dots = pebbles.map(([cx, cy, ds]) => ds.map(([dx, dy], i) => `<circle cx="${(cx + dx).toFixed(1)}" cy="${(cy + dy).toFixed(1)}" r="1.9" fill="${i % 2 ? '#ffb347' : CREAM}" stroke="#7a4420" stroke-opacity=".45" stroke-width=".6"/>`).join('')).join('');
    const quan = (x) => `<circle cx="${x}" cy="32.6" r="7" fill="#7a4a12" opacity=".4"/><circle cx="${x}" cy="31.4" r="6.6" fill="#f0b323" stroke="#9a6410" stroke-width="1.2"/><path d="M${x - 3.6} 28.6a4.6 4.6 0 0 1 4-2" fill="none" stroke="#fff4c8" stroke-width="1.5" stroke-linecap="round"/>`;
    return tile('#4fa23a',
      `<rect x="5" y="19" width="54" height="34" rx="17" fill="#5a3112"/>
       <rect x="5" y="14.5" width="54" height="34" rx="17" fill="#c98a4b" stroke="#8a5226" stroke-width="1.4"/>
       <rect x="18.5" y="18.8" width="27" height="25.4" rx="3.4" fill="#e8bb7b" stroke="#8a5226" stroke-width="1.4"/>
       <path d="M27.5 18.8V44.2M36.5 18.8V44.2M18.5 31.5H45.5" stroke="#8a5226" stroke-width="1.3" fill="none"/>
       <path d="M18.5 18.8C12 18.8 9 24 9 31.5S12 44.2 18.5 44.2M45.5 18.8C52 18.8 55 24 55 31.5S52 44.2 45.5 44.2" fill="#d9a05c" stroke="#8a5226" stroke-width="1.3"/>
       ${quan(12.8)}${quan(51.2)}${dots}`);
  },

  /* Cờ chặt: bàn cờ chéo 5×5 và hai quân */
  cochat: () => tile('#6c4df6',
    `<g fill="none" stroke="${CREAM}" stroke-linecap="round" stroke-linejoin="round">
       <rect x="14" y="14" width="36" height="36" stroke-width="3"/>
       <path d="M14 14 50 50M50 14 14 50" stroke-width="2.2"/>
       <path d="M32 14V50M14 32H50" stroke-width="2.2"/>
     </g>
     <circle cx="23" cy="41" r="6.6" fill="${CREAM}" stroke="#6c4df6" stroke-width="2.2"/>
     <circle cx="41" cy="23" r="6.6" fill="#2a1a78" stroke="#6c4df6" stroke-width="2.2"/>
     <circle cx="32" cy="32" r="2.2" fill="${CREAM}"/>`),

  /* Cá ngựa: đầu ngựa có bờm, dây cương và con xúc xắc */
  cangua: () => tile('#0f9eb0',
    `<ellipse cx="34" cy="58.6" rx="22" ry="3.4" fill="#0a6a77" opacity=".45"/>
     <path d="M36 8.2C44.6 11.6 51.4 21.4 55.2 32.6 56.6 38.6 57.4 49 58.4 57.6H52C51.6 50.4 50.8 44 49.4 38.4 47 27.6 43 19 36.6 13.4Z" fill="#3b1c0b"/>
     <path d="M30.5 13.5 33.6 5.6 38 14C45 17 51 28 52.6 40 53.4 47 55 52 56 57H33C33.6 52.6 36 49.6 35.4 45.4 31 47.6 24 47.8 19.6 46 16.2 45.2 13.6 43.4 12.6 40.6 11.6 38 12.6 35.2 15.2 33.4Z" fill="#b5651d" stroke="#7a3f12" stroke-width="1.5" stroke-linejoin="round"/>
     <path d="M35 17C41 21 46 29 47.6 38" fill="none" stroke="#8f4a14" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
     <path d="M29 16.4C25 21.4 21.4 27 18 32" fill="none" stroke="#e2965a" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>
     <path d="M31.6 8.4 33.4 7.6 35.6 13.4 32 14Z" fill="#f2a6a0" opacity=".9"/>
     <path d="M31 9.4C26.4 11.2 25.4 16 28.4 19.6 28.8 15.8 31 13.2 33.2 12.2Z" fill="#3b1c0b"/>
     <path d="M14 34.2C19 33.4 23.4 35.6 25 39.2" fill="none" stroke="#e63946" stroke-width="2.6" stroke-linecap="round"/>
     <path d="M25 39.2C28 32.4 31 24.4 33.6 15" fill="none" stroke="#e63946" stroke-width="1.8" stroke-linecap="round"/>
     <circle cx="25" cy="39.4" r="1.9" fill="#f5b700" stroke="#a87a00" stroke-width=".7"/>
     <ellipse cx="28.2" cy="23.4" rx="3" ry="2.6" fill="#fffaf0" stroke="#3b1c0b" stroke-width=".9"/><circle cx="28.5" cy="23.7" r="1.55" fill="#2a160a"/><circle cx="29" cy="23.1" r=".55" fill="#fff"/>
     <ellipse cx="14.8" cy="39" rx="1.1" ry="1.7" transform="rotate(-30 14.8 39)" fill="#3b1c0b"/>
     <path d="M15.4 43.2C17.4 44.6 19.6 45 21.8 44.6" fill="none" stroke="#f1c9a0" stroke-width="1.8" stroke-linecap="round"/>
     <g transform="translate(13.5 50.5) rotate(-12)"><rect x="-7.5" y="-6.2" width="15" height="15" rx="3.4" fill="#0a6a77" opacity=".4"/><rect x="-7.5" y="-7.5" width="15" height="15" rx="3.4" fill="${CREAM}" stroke="${INK}" stroke-opacity=".3" stroke-width=".8"/><g fill="${INK}"><circle cx="-3.4" cy="-3.4" r="1.5"/><circle cx="3.4" cy="3.4" r="1.5"/><circle cx="0" cy="0" r="1.5"/><circle cx="3.4" cy="-3.4" r="1.5"/><circle cx="-3.4" cy="3.4" r="1.5"/></g></g>`),

  /* Cờ vua: quân mã có đổ bóng đứng trên bàn cờ */
  covua: () => {
    const k = 'kn' + (++uid);
    const KN = 'M14.5 36.2c-.2-6 .6-10.4 4.6-14.2-2.6-.3-4.6-.9-6.4-2.1-1.6-1.1-2.6-2.4-2.4-3.9.2-1.5 1.5-2.3 3.1-3.4L16 9.4l2.5 1.2L20.3 7l1.7 2.3c7.4.8 13.4 6.6 13.9 14.7.3 4.7-.4 9.1-.5 12.2z';
    const BASE = 'M11 41.5v-3c0-1.7 1.2-2.7 3-2.7h17c1.8 0 3 1 3 2.7v3z';
    const rows = [[42, 48.5], [48.5, 56]];                     // bàn cờ nhìn xiên: 6 cột × 2 hàng
    const xl = (y) => 9 - (y - 42) * 0.42, xr = (y) => 55 + (y - 42) * 0.42;
    let board = '';
    rows.forEach(([y0, y1], r) => {
      for (let c = 0; c < 6; c++) {
        const f = (y, t) => xl(y) + (xr(y) - xl(y)) * t / 6;
        const pts = [[f(y0, c), y0], [f(y0, c + 1), y0], [f(y1, c + 1), y1], [f(y1, c), y1]].map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
        board += `<polygon points="${pts}" fill="${(r + c) % 2 ? '#2a4fc0' : '#dbe6ff'}"/>`;
      }
    });
    return tile('#3a6df0',
      `${board}
       <ellipse cx="32.5" cy="43.4" rx="15" ry="2.4" fill="#16307f" opacity=".45"/>
       <svg x="8" y="-1" width="49" height="49" viewBox="0 0 45 45">
         <defs><clipPath id="${k}"><path d="${KN}"/><path d="${BASE}"/></clipPath></defs>
         <g fill="${CREAM}" stroke="#16307f" stroke-width="1.5" stroke-linejoin="round"><path d="${KN}"/><path d="${BASE}"/></g>
         <g clip-path="url(#${k})"><path d="M24 5C31 12 30.6 27 23 41H37V5Z" fill="#e0c98f" opacity=".85"/><path d="M11 36.3h25.2V41.5H11Z" fill="#e0c98f" opacity=".9"/></g>
         <g fill="none" stroke="#16307f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
           <path d="M22.6 9.6c-1 1.2-1.7 2.4-2 3.8M26 10.4c-1 1.3-1.7 2.7-1.9 4.2M29.4 12c-.9 1.5-1.4 3-1.5 4.6M32.4 14.6c-.7 1.6-1 3.2-.9 4.8"/>
           <path d="M10.8 17.9l2.4-.6M14.2 26.4c2-.2 3.6-1 4.8-2.4M13.2 33.6c.6-4 2.2-6.6 5.2-8.8"/>
           <path d="M13.5 21.6c3.8 1.2 6.6.4 9.2-1.6"/>
         </g>
         <circle cx="18.7" cy="14.6" r="1.6" fill="#16307f"/><circle cx="19.2" cy="14.1" r=".5" fill="#fff"/>
         <path d="M12.2 15.3c.3-1 1.3-1.5 2.3-1.4" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".9"/>
         <path d="M14.1 36.2h17.6" stroke="#16307f" stroke-width="1.2" opacity=".5"/>
       </svg>`);
  },

  /* Tiến lên: ba lá bài xòe quạt */
  tienlen: () => tile('#c2255c',
    `${at(32, 58, 1, -31, card(0, -22, 0, at(-4.5, -7.5, 1.1, 0, SUIT.spade(INK)), 22, 31))}
     ${at(32, 58, 1, 31, card(0, -22, 0, at(4.5, -7.5, 1.1, 0, SUIT.diamond(RED)), 22, 31))}
     ${at(32, 58, 1, 0, card(0, -23, 0, at(0, -2, 1.55, 0, SUIT.heart(RED)), 22, 31))}`),

  /* Xì dách: lá Ách và lá mười */
  xidach: () => tile('#1d8a57',
    `${card(21.5, 34, -13, num(-2.5, 5, 15, INK, '10'), 23, 34)}
     ${card(43, 32, 10, `${num(-4.2, -4.2, 14, RED, 'A')}${at(0, 5.6, 1.8, 0, SUIT.heart(RED))}`, 23, 34)}`),

  /* Poker: đồng chip */
  poker: () => tile('#2d3561',
    `<circle cx="32" cy="34.5" r="22" fill="#141a3a" opacity=".5"/>
     <circle cx="32" cy="32" r="22" fill="${CREAM}"/>
     <circle cx="32" cy="32" r="16.2" fill="none" stroke="${RED}" stroke-width="5.2" stroke-dasharray="8.1 4.7" transform="rotate(-8 32 32)"/>
     <circle cx="32" cy="32" r="11" fill="${CREAM}" stroke="${INK}" stroke-opacity=".3" stroke-width="1.2"/>
     ${at(32, 32.5, 1.5, 0, SUIT.spade(INK))}`),
};

/* chuỗi SVG logo của trò id; trò chưa có logo thì trả về chuỗi rỗng (trang chủ sẽ dùng biểu tượng chữ cũ) */
export const gameIcon = (id) => (ICONS[id] ? ICONS[id]() : '');
export const iconIds = () => Object.keys(ICONS);
