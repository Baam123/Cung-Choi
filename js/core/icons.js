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

  /* Bầu cua: con cua */
  baucua: () => tile('#f08c00',
    `<g stroke="${CREAM}" stroke-width="3.6" stroke-linecap="round" fill="none">
       <path d="M21 40 12 46M22.5 44.5 16 53M42.5 44.5 48 53M43 40 52 46"/>
       <path d="M22 31 14 25M42 31 50 25"/>
     </g>
     <path d="M14 26.5C8.5 25 7.5 15.5 12 13 15.5 17 18.5 17 18 20.5 20.5 17 25 17 22.5 24.5 20 28 16 28 14 26.5Z" fill="${CREAM}"/>
     <path d="M50 26.5C55.5 25 56.5 15.5 52 13 48.5 17 45.5 17 46 20.5 43.5 17 39 17 41.5 24.5 44 28 48 28 50 26.5Z" fill="${CREAM}"/>
     <ellipse cx="32" cy="37" rx="17" ry="12.5" fill="${CREAM}"/>
     <path d="M26.5 27.5V22M37.5 27.5V22" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"/>
     <circle cx="26.5" cy="21" r="3.6" fill="${CREAM}"/><circle cx="37.5" cy="21" r="3.6" fill="${CREAM}"/>
     <circle cx="26.5" cy="21" r="1.7" fill="${INK}"/><circle cx="37.5" cy="21" r="1.7" fill="${INK}"/>
     <path d="M27 38.5Q32 43 37 38.5" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`),

  /* Ô ăn quan: một ô có quan ở giữa và mấy viên dân */
  oanquan: () => tile('#4fa23a',
    `<rect x="11" y="12" width="42" height="42" rx="14" fill="#2f6d22" opacity=".35" transform="translate(0 2.5)"/>
     <rect x="11" y="12" width="42" height="42" rx="14" fill="${CREAM}"/>
     <circle cx="32" cy="33" r="9.5" fill="#a8531f"/><circle cx="29.4" cy="30.2" r="3" fill="#e9a36a" opacity=".85"/>
     <g fill="#d9a441" stroke="#8a5a10" stroke-opacity=".5" stroke-width="1">
       <circle cx="20" cy="22" r="3.6"/><circle cx="44" cy="23" r="3.6"/><circle cx="21" cy="44" r="3.6"/><circle cx="43.5" cy="44.5" r="3.6"/>
     </g>`),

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

  /* Cá ngựa: con xúc xắc và hai quân ngựa */
  cangua: () => tile('#0f9eb0',
    `<g transform="translate(30 33) rotate(-10)">
       <rect x="-16" y="-14.5" width="32" height="32" rx="7" fill="#0a6a77" opacity=".35"/>
       <rect x="-16" y="-17" width="32" height="32" rx="7" fill="${CREAM}"/>
       <g fill="${INK}"><circle cx="-8" cy="-9" r="3"/><circle cx="8" cy="-9" r="3"/><circle cx="0" cy="-1" r="3"/><circle cx="-8" cy="7" r="3"/><circle cx="8" cy="7" r="3"/></g>
     </g>
     <circle cx="48" cy="47" r="9" fill="#e63946" stroke="${CREAM}" stroke-width="2.6"/><circle cx="45.4" cy="44.2" r="2.6" fill="#fff" opacity=".7"/>
     <circle cx="15" cy="14" r="7" fill="#f5b700" stroke="${CREAM}" stroke-width="2.4"/><circle cx="12.9" cy="11.9" r="2" fill="#fff" opacity=".7"/>`),

  /* Cờ vua: quân mã */
  covua: () => tile('#3a6df0',
    `<svg x="5" y="4.5" width="54" height="54" viewBox="0 0 45 45">
       <g fill="${CREAM}" stroke="#16307f" stroke-width="1.5" stroke-linejoin="round">
         <path d="M14.5 36.2c-.2-6 .6-10.4 4.6-14.2-2.6-.3-4.6-.9-6.4-2.1-1.6-1.1-2.6-2.4-2.4-3.9.2-1.5 1.5-2.3 3.1-3.4L16 9.4l2.5 1.2L20.3 7l1.7 2.3c7.4.8 13.4 6.6 13.9 14.7.3 4.7-.4 9.1-.5 12.2z"/>
         <path d="M11 41.5v-3c0-1.7 1.2-2.7 3-2.7h17c1.8 0 3 1 3 2.7v3z"/>
       </g>
       <circle cx="18.7" cy="14.6" r="1.5" fill="#16307f"/>
       <path d="M10.8 17.9l2.4-.6M22.2 14.4c3 1.3 5.2 3.3 6.3 6.9" fill="none" stroke="#16307f" stroke-width="1.5" stroke-linecap="round"/>
     </svg>`),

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
