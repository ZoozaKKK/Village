// Small drawn icons, one hand, thick ink line.
const s = (b, v = '0 0 32 32') => `<svg viewBox="${v}" aria-hidden="true" fill="none" stroke="#3a1d0c" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
export const IC = {
  cab: s('<path d="M16 4c5-2 10 1 10 6 4 3 3 10-1 12-2 5-7 7-9 7s-7-2-9-7c-4-2-5-9-1-12 0-5 5-8 10-6z" fill="#78c234"/><path d="M16 28V11M16 20c-3-1-6-3-7-7M16 20c3-1 6-3 7-7M16 13c-1-2-2-4-4-5" stroke="#e2f9a8"/>'),
  pause: s('<path d="M10 7h4v18h-4zM18 7h4v18h-4z" fill="#3a1d0c"/>'), gear: s('<path d="M13.500 3h5l.8 4 3 1.500 3.800-1.700 2.600 4.300-3 2.700v3.400l3 2.700-2.600 4.300-3.800-1.700-3 1.500-.8 4h-5l-.8-4-3-1.500-3.800 1.700-2.600-4.300 3-2.700v-3.400l-3-2.700 2.600-4.300 3.800 1.700 3-1.500z" fill="#9fb4c6"/><circle cx="16" cy="15.500" r="4" fill="#fff"/>'),
  shop: s('<path d="M5 13v14h22V13" fill="#ffe7ab"/><path d="M4 5h24l2 7c0 4-5 4-5 0 0 4-6 4-6 0 0 4-6 4-6 0 0 4-6 4-6 0 0 4-5 4-5 0z" fill="#e0312f"/><path d="M12 27v-8h8v8" fill="#8a5230"/>'),
  list: s('<path d="M7 4h18v24H7z" fill="#fffaf0"/><path d="M11 4h10v4H11z" fill="#ffc928"/><path d="M11 14l1.500 1.500L15 13M18 14h4M11 21l1.500 1.500L15 20M18 21h4"/>'),
  day: s('<path d="M5 7h22v20H5z" fill="#fffaf0"/><path d="M5 7h22v6H5z" fill="#e0312f"/><path d="M11 4v5M21 4v5"/><path d="M16 15l1.500 3 3.500.5-2.500 2.300.6 3.400-3.100-1.600-3.100 1.600.6-3.400L11 18.500l3.500-.5z" fill="#ffc928" stroke-width="1.600"/>'),
  ok: s('<circle cx="16" cy="16" r="12" fill="#78c234"/><path d="M10 16l4 4 8-8" stroke="#fff" stroke-width="3.500"/>'), todo: s('<circle cx="16" cy="16" r="12" fill="#fff"/>'), x: s('<path d="M8 8l16 16M24 8L8 24" stroke-width="4"/>'), home: s('<path d="M4 16L16 5l12 11" stroke-width="3"/><path d="M8 15v12h16V15" fill="#fffaf0"/><path d="M13 27v-7h6v7" fill="#2f86dc"/>'),
  magnet: s('<path d="M6 5h7v12a3 3 0 006 0V5h7v12a10 10 0 01-20 0z" fill="#e0312f"/><path d="M6 5h7v5H6zM19 5h7v5h-7z" fill="#fff"/>'), boots: s('<path d="M5 4h8v14l3 4v5H4z" fill="#5fb236"/><path d="M18 4h8v14l3 4v5H17V4z" fill="#5fb236"/><path d="M5 4h8v4H5zM18 4h8v4h-8z" fill="#ffc928"/>'),
  bucket: s('<path d="M10 6h12l4 20H6z" fill="#cfdbe6"/><path d="M8.500 13h15M7.400 20h17.200" stroke="#2f86dc"/><path d="M6 26c4 4 16 4 20 0"/>'), borsch: s('<path d="M3 14h26c0 8-5 13-13 13S3 22 3 14z" fill="#2f86dc"/><ellipse cx="16" cy="14" rx="13" ry="4.500" fill="#d3173a"/><ellipse cx="17" cy="13.500" rx="4" ry="1.800" fill="#fff" stroke="none"/><path d="M22 11l5-7"/>'),
  moto: s('<circle cx="8" cy="22" r="5.500" fill="#777"/><circle cx="24" cy="22" r="5.500" fill="#777"/><path d="M6 15h9l3-4h5l2 6-7 4h-7z" fill="#e0312f"/><path d="M21 7h4M22 8l2 9"/>'),
  share: s('<path d="M16 21V5M16 5l-6 6M16 5l6 6M6 18v8h20v-8" stroke-width="3.500"/>'),
  way: s('<path d="M28 4l22 25H37v33H19V29H6z" fill="#ffc928" stroke-width="5"/>', '0 0 56 66'), side: s('<path d="M4 28L26 6v13h32V6l22 22-22 22V37H26v13z" fill="#ffc928" stroke-width="5"/>', '0 0 84 56')
};
