// Ongles de sorcière - Vernis et effets de casse, dessinés par le programme (DEC-091).
// Repris de la maquette de la boutique validée par l'enfant (DEC-133).
//
// Tout se dessine dans le repère local d'un ongle : l'ongle va de y = -84 (la pointe) à y = 6
// (la base), et de x = -16 à x = 16. Les dessins sont écrits en SVG, sans attribut style, que
// la politique de sécurité de la page bloque : les décalages d'animation passent par des
// classes (d1 à d4) ou par data-delay, et les trajectoires des éclats par data-dx et data-dy ;
// le JavaScript les pose ensuite sur les éléments (animate).

import { POLISHES } from './shop.js';

const SVG = 'http://www.w3.org/2000/svg';
export const NAIL_PATH = 'M-16 6 L-16 -38 Q-15 -68 0 -84 Q15 -68 16 -38 L16 6 Q0 11 -16 6 Z';

// Pose les réglages d'animation écrits en data- : la direction des éclats (data-dx, data-dy,
// en variables CSS) et le décalage de départ (data-delay, en secondes).
function animate(nodes) {
  for (const node of nodes) {
    if (node.nodeType !== 1) continue;
    for (const piece of [node, ...node.querySelectorAll('[data-dx], [data-delay]')]) {
      if (piece.dataset?.dx) {
        piece.style.setProperty('--dx', `${piece.dataset.dx}px`);
        piece.style.setProperty('--dy', `${piece.dataset.dy}px`);
      }
      if (piece.dataset?.delay) piece.style.animationDelay = `${piece.dataset.delay}s`;
    }
  }
  return nodes;
}

// Transforme un bout de SVG écrit en texte en éléments SVG.
export function fromMarkup(markup) {
  const template = document.createElement('template');
  template.innerHTML = `<svg xmlns="${SVG}">${markup}</svg>`;
  return animate([...template.content.firstElementChild.childNodes]);
}

// --- Petits dessins ---

function star(x, y, r, fill, className = '') {
  const points = [];
  for (let k = 0; k < 10; k += 1) {
    const angle = -Math.PI / 2 + (k * Math.PI) / 5;
    const radius = k % 2 ? r * 0.45 : r;
    points.push(`${(x + Math.cos(angle) * radius).toFixed(1)} ${(y + Math.sin(angle) * radius).toFixed(1)}`);
  }
  return `<path class="${className}" d="M${points.join(' L')}Z" fill="${fill}"/>`;
}

function spark(x, y, r, fill, className = '') {
  const q = r * 0.25;
  return `<path class="${className}" d="M${x} ${y - r} L${x + q} ${y - q} L${x + r} ${y} L${x + q} ${y + q} L${x} ${y + r} L${x - q} ${y + q} L${x - r} ${y} L${x - q} ${y - q}Z" fill="${fill}"/>`;
}

// Un flocon à six branches, centré en (x, y).
function snowflake(x, y, r, color = '#fff', width = 1.4) {
  const branch = `M0 0 L0 ${-r} M${(-r * 0.3).toFixed(1)} ${(-r * 0.66).toFixed(1)} L0 ${(-r * 0.42).toFixed(1)} L${(r * 0.3).toFixed(1)} ${(-r * 0.66).toFixed(1)}`;
  return `<g transform="translate(${x} ${y})"><g stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none">${
    [0, 60, 120, 180, 240, 300].map((angle) => `<path transform="rotate(${angle})" d="${branch}"/>`).join('')}</g></g>`;
}

const WEB = '<path d="M0 -84 L-18 6 M0 -84 L-6 8 M0 -84 L6 8 M0 -84 L18 6 M-5 -62 Q0 -58 5 -62 M-10 -40 Q0 -35 10 -40 M-14 -18 Q0 -12 14 -18" stroke="#ffffffcc" stroke-width="1.6" fill="none"/>';
const delay = (k) => `d${(k % 4) + 1}`;

// Motif de chaque vernis, posé par-dessus sa couleur et découpé à la forme de l'ongle.
const PATTERNS = {
  stars: () => star(-6, -58, 5, '#f2c14e') + star(7, -38, 4, '#fff4c2') + star(-5, -16, 4.5, '#f2c14e') + star(6, -70, 3, '#fff4c2') + star(5, -6, 3, '#fff4c2'),
  dots: () => [[-7, -60], [6, -48], [-6, -34], [7, -20], [-7, -8], [0, -72], [1, -30]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#fff"/>`).join(''),
  web: () => WEB,
  toads: () => [[-4, -56], [5, -22]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="3" rx="8" ry="5.5" fill="#4e9a58"/><circle cx="-4" cy="-2" r="3" fill="#4e9a58"/><circle cx="4" cy="-2" r="3" fill="#4e9a58"/><circle cx="-4" cy="-2" r="1.3" fill="#1b1430"/><circle cx="4" cy="-2" r="1.3" fill="#1b1430"/></g>`).join(''),
  glitter: () => Array.from({ length: 16 }, (_, k) => {
    const x = ((k * 37) % 28) - 14;
    const y = -80 + ((k * 53) % 82);
    return `<circle class="twinkle ${delay(k)}" cx="${x}" cy="${y}" r="${k % 3 ? 1.6 : 2.4}" fill="${k % 2 ? '#fff' : '#fff4c2'}"/>`;
  }).join(''),
  glow: () => '<ellipse cx="-4" cy="-50" rx="4" ry="16" fill="#ffffff66"/>',
  wands: () => `<path d="M-9 -6 L5 -56" stroke="#c98b3a" stroke-width="3.5" stroke-linecap="round"/>${star(6, -62, 7, '#f2c14e')}${spark(-6, -40, 3, '#fff4c2')}${spark(9, -24, 2.5, '#fff4c2')}`,
  hats: () => [[-2, -54], [3, -18]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-9 4 L9 4 L1 -14 Z" fill="#2c1247"/><rect x="-11" y="3" width="22" height="3" rx="1.5" fill="#2c1247"/><rect x="-5" y="0" width="11" height="2.4" fill="#f2c14e"/></g>`).join(''),
  rainbow: () => '<path d="M-16 -60 L16 -40 L16 -30 L-16 -50 Z M-16 -30 L16 -10 L16 0 L-16 -20Z" fill="#ffffff33"/>',
  spider: () => `${WEB}<g class="spider"><path d="M2 -110 L2 -66" stroke="#fff" stroke-width="1"/><g transform="translate(2 -62)"><path d="M-7 -4 L-11 -8 M-7 0 L-12 0 M-7 4 L-11 8 M7 -4 L11 -8 M7 0 L12 0 M7 4 L11 8" stroke="#1b1430" stroke-width="1.6"/><ellipse cx="0" cy="0" rx="6" ry="7" fill="#1b1430" stroke="#ffffff66" stroke-width="1"/><circle cx="-2" cy="-2" r="1.2" fill="#f2c14e"/><circle cx="2" cy="-2" r="1.2" fill="#f2c14e"/></g></g>`,
  sparks: () => [[-6, -64, 6], [7, -46, 5], [-5, -28, 5.5], [6, -10, 4], [0, -78, 3.5]]
    .map(([x, y, r], k) => spark(x, y, r, k % 2 ? '#fff4c2' : '#f2c14e', `twinkle ${delay(k)}`)).join(''),
  // Noël (DEC-134), repris de la maquette de Noël.
  snowflakes: () => [[-6, -62, 6], [7, -40, 5], [-5, -18, 5.5], [6, -74, 3], [4, -4, 3.5]].map(([x, y, r]) => snowflake(x, y, r, '#fff', 1.3)).join(''),
  candy: () => [-110, -86, -62, -38, -14, 10].map((y) => `<path d="M-20 ${y} L20 ${y - 18} L20 ${y - 8} L-20 ${y + 10}Z" fill="#d81e34"/>`).join(''),
  holly: () => [[-3, -56, -20], [4, -22, 25]].map(([x, y, angle]) => `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M-15 0 L-12 -4 L-8 -3 L-5 -7 L0 -3 L-4 2 L-8 2 L-12 5Z" fill="#1f7a34"/><path d="M15 0 L12 -4 L8 -3 L5 -7 L0 -3 L4 2 L8 2 L12 5Z" fill="#2a9a44"/><circle cx="-2.5" cy="2" r="3" fill="#d81e34"/><circle cx="3" cy="3" r="3" fill="#e8344a"/><circle cx="0" cy="-2" r="3" fill="#c81d32"/></g>`).join(''),
  gingerbread: () => '<path d="M-16 -62 Q-12 -56 -8 -62 Q-4 -68 0 -62 Q4 -56 8 -62 Q12 -68 16 -62 M-16 -26 Q-12 -20 -8 -26 Q-4 -32 0 -26 Q4 -20 8 -26 Q12 -32 16 -26" stroke="#fff6e8" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    + [[-6, -44], [6, -44], [0, -10], [-8, -4], [8, -4], [0, -76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#fff6e8"/>`).join(''),
  frost: () => Array.from({ length: 7 }, (_, k) => spark(((k * 29) % 26) - 13, -78 + ((k * 47) % 80), k % 2 ? 3 : 5, '#ffffff', `twinkle ${delay(k)}`)).join('')
    + snowflake(-4, -50, 7, '#ffffffcc', 1.2) + snowflake(6, -20, 6, '#ffffffcc', 1.2),
  lights: () => '<path d="M-18 -70 Q0 -56 18 -66 M-18 -40 Q0 -26 18 -36 M-18 -10 Q0 4 18 -6" stroke="#0a1a0e" stroke-width="1.6" fill="none"/>'
    + [[-10, -63], [0, -60], [10, -62], [-10, -33], [0, -30], [10, -32], [-10, -3], [0, 0], [10, -2]]
      .map(([x, y], k) => `<ellipse class="blink" data-delay="${((k % 3) * 0.4).toFixed(1)}" cx="${x}" cy="${y + 4}" rx="3" ry="4.2" fill="${['#ff3a4a', '#f2c14e', '#4ab0ff', '#ff8fc8'][k % 4]}"/>`).join(''),
  pompoms: () => [[-2, -54], [3, -18]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-9 4 L9 4 L5 -12 Z" fill="#1b1430"/><rect x="-11" y="3" width="22" height="3" rx="1.5" fill="#1b1430"/><rect x="-8" y="0" width="16" height="3" fill="#ffffff"/><circle cx="5" cy="-13" r="3.2" fill="#fff"/></g>`).join(''),
  reindeer: () => [[-3, -54], [4, -18]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-4 -6 L-8 -14 L-11 -12 M-8 -14 L-7 -18 M4 -6 L8 -14 L11 -12 M8 -14 L7 -18" stroke="#6b3a12" stroke-width="1.6" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="7" ry="8" fill="#9a5a24"/><ellipse cx="0" cy="4" rx="4.5" ry="3.5" fill="#c98b5a"/><circle cx="-3" cy="-2" r="1.2" fill="#1b1430"/><circle cx="3" cy="-2" r="1.2" fill="#1b1430"/><circle cx="0" cy="5.5" r="2.4" fill="#ff2a3a"/></g>`).join(''),
  snowglobe: () => '<path d="M-18 -2 Q0 -12 18 -2 L18 10 L-18 10Z" fill="#fff"/><path d="M0 -38 L-9 -18 L-5 -18 L-11 -6 L11 -6 L5 -18 L9 -18Z" fill="#1f7a34"/><rect x="-1.6" y="-6" width="3.2" height="4" fill="#6b3a12"/>'
    + star(0, -40, 2.6, '#f2c14e')
    + Array.from({ length: 12 }, (_, k) => `<g class="snowfall" data-delay="${-(k * 0.27).toFixed(2)}"><circle cx="${((k * 23) % 28) - 14}" cy="-86" r="${k % 3 ? 1.5 : 2.2}" fill="#fff"/></g>`).join(''),
  aurora: () => star(-8, -74, 2.4, '#fff4c2') + star(8, -10, 2, '#fff4c2')
    + '<g class="aurora"><path d="M-20 -60 Q-6 -74 4 -58 Q12 -46 20 -56 L20 -44 Q10 -34 2 -46 Q-8 -60 -20 -46Z" fill="#3dffa0" opacity=".6"/></g>'
    + '<g class="aurora" data-delay="-1.7"><path d="M-20 -36 Q-6 -50 4 -34 Q12 -22 20 -32 L20 -20 Q10 -10 2 -22 Q-8 -36 -20 -22Z" fill="#c070ff" opacity=".55"/></g>',
  treestar: () => `<g class="turn">${[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => `<path transform="translate(0 -42) rotate(${angle})" d="M0 -10 L0 -19" stroke="#fff4c2" stroke-width="2" stroke-linecap="round"/>`).join('')}</g>`
    + `<g class="shine">${star(0, -42, 10, '#f2c14e')}</g>`,
  flyingwitch: () => `<circle cx="3" cy="-52" r="12" fill="#f4ecd6"/>${star(-10, -74, 2, '#fff4c2')}${star(10, -16, 2.4, '#fff4c2')}`
    + '<g class="witch-pass"><g transform="translate(0 -50)"><path d="M-12 3 L12 -1" stroke="#c98b3a" stroke-width="1.6" stroke-linecap="round"/><path d="M-12 3 L-17 0 L-17 6Z" fill="#c98b3a"/><path d="M-3 1 L5 0 L2 -8Z" fill="#05030a"/><circle cx="2" cy="-9" r="2.2" fill="#05030a"/><path d="M-1 -10 L5 -10 L1 -16Z" fill="#05030a"/><circle cx="1" cy="-16" r="1.1" fill="#fff"/><circle cx="-6" cy="-2" r="3" fill="#c81d32"/></g></g>',
};

// Couleurs de chaque vernis, en dégradés, et forme de l'ongle pour découper les motifs.
// prefix rend les identifiants uniques dans la page.
export function polishDefs(prefix) {
  const gradient = (id, edge, middle) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${edge}"/><stop offset=".38" stop-color="${middle}"/><stop offset=".62" stop-color="${middle}"/><stop offset="1" stop-color="${edge}"/></linearGradient>`;
  return `<linearGradient id="${prefix}-bare" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a1468"/><stop offset=".35" stop-color="#9b5ae6"/><stop offset=".6" stop-color="#7a3fc4"/><stop offset="1" stop-color="#2f1255"/></linearGradient>`
    + POLISHES.map((entry) => gradient(`${prefix}-${entry.id}`, entry.colors[0], entry.colors[1])).join('')
    + `<clipPath id="${prefix}-clip"><path d="${NAIL_PATH}"/></clipPath>`;
}

// Le dessin d'un ongle verni : sa couleur, son motif et son reflet.
// Sans vernis, l'ongle garde le violet de la sorcière du palier 1.
export function nailMarkup(prefix, polishId) {
  const entry = polishId ? POLISHES.find((candidate) => candidate.id === polishId) : null;
  const fill = `url(#${prefix}-${entry ? entry.id : 'bare'})`;
  const pattern = entry?.pattern ? `<g clip-path="url(#${prefix}-clip)">${PATTERNS[entry.pattern]()}</g>` : '';
  return `<path d="${NAIL_PATH}" fill="${fill}" stroke="#250c45" stroke-width="2"/>${pattern}`
    + '<path d="M-8 -4 L-8 -38 Q-7 -56 0 -66" stroke="#ffffffaa" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
    + '<path d="M8 -8 L8 -28" stroke="#ffffff44" stroke-width="3" stroke-linecap="round"/>';
}

// Classe ajoutée à l'ongle pour les vernis qui bougent tout entiers.
export function nailClass(polishId) {
  const entry = polishId ? POLISHES.find((candidate) => candidate.id === polishId) : null;
  if (entry?.pattern === 'rainbow') return 'polish-rainbow';
  if (entry?.pattern === 'glow') return 'polish-glow';
  return '';
}

// Vignette d'un vernis pour la boutique : un ongle sur un bout de doigt.
export function polishSwatch(polishId) {
  const prefix = `swatch-${polishId}-${Math.random().toString(36).slice(2, 8)}`;
  const markup = `<svg xmlns="${SVG}" viewBox="-26 -104 52 116" aria-hidden="true"><defs>${polishDefs(prefix)}</defs>`
    + `<rect x="-20" y="-8" width="40" height="22" rx="10" fill="#8cc56b"/><g class="${nailClass(polishId)}" transform="scale(1 1.08)">${nailMarkup(prefix, polishId)}</g></svg>`;
  const template = document.createElement('template');
  template.innerHTML = markup;
  return animate([template.content.firstElementChild])[0];
}

// --- Pictogrammes des effets de casse ---

const BAT = '<path d="M0 -6 C-14 -30 -40 -34 -60 -20 C-50 -16 -46 -8 -48 2 C-40 -4 -30 -2 -24 6 C-18 0 -8 2 0 8 C8 2 18 0 24 6 C30 -2 40 -4 48 2 C46 -8 50 -16 60 -20 C40 -34 14 -30 0 -6Z" fill="#3b2a5c" stroke="#b8add4" stroke-width="2"/><path d="M-6 -14 L-8 -24 L-2 -16 M6 -14 L8 -24 L2 -16" fill="#3b2a5c" stroke="#b8add4" stroke-width="2"/><circle cx="-4" cy="-8" r="2" fill="#f2c14e"/><circle cx="4" cy="-8" r="2" fill="#f2c14e"/>';
const TOAD = '<ellipse cx="20" cy="26" rx="16" ry="11" fill="#4e9a58" stroke="#2b5a32" stroke-width="1.5"/><circle cx="12" cy="15" r="6" fill="#4e9a58" stroke="#2b5a32" stroke-width="1.5"/><circle cx="28" cy="15" r="6" fill="#4e9a58" stroke="#2b5a32" stroke-width="1.5"/><circle cx="12" cy="15" r="2.6" fill="#1b1430"/><circle cx="28" cy="15" r="2.6" fill="#1b1430"/><path d="M11 27 Q20 33 29 27" stroke="#1b1430" stroke-width="2" fill="none" stroke-linecap="round"/>';
const PUMPKIN = '<path d="M19 9 Q19 4 23 3" stroke="#3f7a2c" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="13" cy="23" rx="9" ry="12" fill="#e8741c"/><ellipse cx="27" cy="23" rx="9" ry="12" fill="#e8741c"/><ellipse cx="20" cy="23" rx="8" ry="13" fill="#ff9a2e" stroke="#b5520c" stroke-width="1.2"/><path d="M14 20 l3 -3 2 3 M22 20 l3 -3 2 3 M14 28 Q20 33 26 28" stroke="#4d2300" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
const CAULDRON = '<path d="M7 17 Q6 36 20 36 Q34 36 33 17Z" fill="#14101c" stroke="#b8add4" stroke-width="1.5"/><ellipse cx="20" cy="17" rx="14" ry="4.5" fill="#6cc24a" stroke="#b8add4" stroke-width="1.5"/><circle cx="16" cy="10" r="3" fill="#6cc24a"/><circle cx="24" cy="7" r="2" fill="#6cc24a"/><path d="M10 37 L8 40 M30 37 L32 40" stroke="#b8add4" stroke-width="2"/>';
const PICTOGRAMS = {
  fond: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 Q30 18 30 24 a10 10 0 0 1 -20 0 Q10 18 20 4Z" fill="#b685e6" stroke="#250c45" stroke-width="1.5"/><ellipse cx="20" cy="36" rx="11" ry="2.5" fill="#b685e6" opacity=".6"/></svg>',
  paillettes: `<svg viewBox="0 0 40 40" aria-hidden="true">${spark(12, 12, 6, '#7dff6a')}${spark(27, 9, 4, '#c8ff6a')}${spark(24, 25, 7, '#4ed36a')}${spark(10, 30, 4, '#c8ff6a')}<circle cx="32" cy="32" r="2" fill="#7dff6a"/><circle cx="18" cy="20" r="1.6" fill="#fff"/></svg>`,
  chauvesouris: `<svg viewBox="-64 -40 128 64" aria-hidden="true">${BAT}</svg>`,
  crapaud: `<svg viewBox="0 0 40 40" aria-hidden="true">${TOAD}</svg>`,
  citrouille: `<svg viewBox="0 0 40 40" aria-hidden="true">${PUMPKIN}</svg>`,
  chaudron: `<svg viewBox="0 0 40 40" aria-hidden="true">${CAULDRON}</svg>`,
  flocons: `<svg viewBox="0 0 40 40" aria-hidden="true">${snowflake(20, 20, 14, '#dff2ff', 2.6)}${snowflake(34, 7, 4, '#fff', 1.4)}${snowflake(6, 33, 4, '#fff', 1.4)}</svg>`,
  boule: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="17" r="12" fill="#fff" stroke="#b8cde0" stroke-width="1.5"/><circle cx="16" cy="13" r="3.5" fill="#e8f2fb"/><path d="M5 35 Q9 28 14 33 Q20 26 26 33 Q31 28 35 35Z" fill="#fff"/></svg>',
  cadeau: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="17" width="26" height="19" rx="2" fill="#c81d32"/><rect x="5" y="12" width="30" height="7" rx="2" fill="#e0344f"/><rect x="17.5" y="12" width="5" height="24" fill="#f2c14e"/><path d="M20 12 C12 3 7 10 20 12 C33 10 28 3 20 12Z" fill="#f2c14e"/></svg>',
  bonhomme: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="29" r="9" fill="#fff" stroke="#b8cde0" stroke-width="1.2"/><circle cx="20" cy="15" r="6.5" fill="#fff" stroke="#b8cde0" stroke-width="1.2"/><rect x="15" y="2" width="10" height="7" fill="#1b1430"/><rect x="12.5" y="8.5" width="15" height="2.2" fill="#1b1430"/><circle cx="18" cy="14" r="1" fill="#1b1430"/><circle cx="22" cy="14" r="1" fill="#1b1430"/><path d="M20 16 L27 17 L20 18Z" fill="#ff8a1e"/><rect x="13" y="20.5" width="14" height="3" rx="1.5" fill="#d81e34"/></svg>',
  clochettes: `<svg viewBox="0 0 40 40" aria-hidden="true">${[[13, -15], [27, 15]].map(([x, angle]) => `<g transform="translate(${x} 22) rotate(${angle})"><path d="M-7 4 Q-7 -9 0 -10 Q7 -9 7 4 L9 7 L-9 7Z" fill="#f2c14e" stroke="#a8801f"/><circle cy="9" r="2.2" fill="#a8801f"/></g>`).join('')}<path d="M20 9 C14 3 11 9 20 9 C29 9 26 3 20 9Z" fill="#d81e34"/></svg>`,
  balai: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 31 L35 15" stroke="#c98b3a" stroke-width="3" stroke-linecap="round"/><path d="M8 31 L1 31 L3 37 L10 35Z" fill="#e0a85a"/><path d="M15 22 L29 18 L19 4Z" fill="#2c1247"/><circle cx="19" cy="4" r="2.6" fill="#fff"/>${spark(33, 30, 3.5, '#f2c14e')}${spark(27, 36, 2.4, '#fff4c2')}</svg>`,
};

export function effectPictogram(effectId) {
  const template = document.createElement('template');
  template.innerHTML = PICTOGRAMS[effectId] ?? PICTOGRAMS.fond;
  return template.content.firstElementChild;
}

// --- Effets de casse, joués sur un ongle qui casse ---

// Un dessin placé dans un carré, au milieu du repère de l'ongle.
const placed = (inner, viewBox, x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}" overflow="visible">${inner}</svg>`;
const burst = (count, radius, step, makePiece, offsetY = -40) => Array.from({ length: count }, (_, k) => {
  const angle = (k / count) * Math.PI * 2;
  const distance = radius + (k % 4) * step;
  const dx = Math.round(Math.cos(angle) * distance);
  const dy = Math.round(Math.sin(angle) * distance - 40);
  return `<g transform="translate(0 ${offsetY})"><g class="fx-burst ${delay(k)}" data-dx="${dx}" data-dy="${dy}">${makePiece(k)}</g></g>`;
}).join('');

// Petite bulle de bruitage (« Croâ ! », « Burp ! »). Son texte est retourné sur la main droite,
// qui est l'image retournée de la main gauche, pour rester lisible.
const say = (text, x, y, width, extra, start) => `<g transform="translate(${x} ${y})"><g class="fx-say ${extra}"${start === undefined ? '' : ` data-delay="${start}"`}><g class="fx-text">`
  + `<rect x="${-width / 2}" y="-38" width="${width}" height="46" rx="20" fill="#f4ecd6"/>`
  + `<text x="0" y="-6" text-anchor="middle" font-family="Grandstander, sans-serif" font-weight="800" font-size="30" fill="#2a1d45">${text}</text></g></g></g>`;

// Éclats lancés depuis (x, y), qui attendent leur départ cachés (start, en secondes).
const lateBurst = (count, x, y, radius, step, start, makePiece, extraY = 0) => Array.from({ length: count }, (_, k) => {
  const angle = (k / count) * Math.PI * 2;
  const distance = radius + (k % 3) * step;
  const begin = typeof start === 'function' ? start(k) : start;
  return `<g transform="translate(${x} ${y})"><g class="fx-burst fx-late" data-dx="${Math.round(Math.cos(angle) * distance)}" data-dy="${Math.round(Math.sin(angle) * distance + extraY)}" data-delay="${begin}">${makePiece(k)}</g></g>`;
}).join('');
// Les effets de Noël sont dessinés plus grands, autour du milieu de l'ongle.
const large = (markup) => `<g transform="translate(0 -40) scale(1.7) translate(0 40)">${markup}</g>`;

// Le balai-traîneau traverse en deux lignes droites ; sa traînée d'étoiles suit le même chemin.
const SLEIGH_PATH = [[-650, 260], [0, -120], [750, -480]];
function sleighAt(t) {
  const part = t < 0.5 ? 0 : 1;
  const u = (t - part * 0.5) * 2;
  const [from, to] = [SLEIGH_PATH[part], SLEIGH_PATH[part + 1]];
  return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u];
}

const EFFECT_MARKUP = {
  // L'ongle qui fond : trois gouttes de vernis (palier 1, DEC-104).
  fond: () => [-6, 2, 8].map((dx, k) => `<circle class="drop ${delay(k + 1)}" cx="${dx}" cy="${-30 - k * 8}" r="${5 - k * 0.8}"/>`).join(''),
  // Nuage de paillettes vertes qui s'envolent tout autour.
  paillettes: () => burst(22, 90, 45, (k) => spark(0, 0, 7 + (k % 3) * 3, ['#7dff6a', '#c8ff6a', '#4ed36a', '#ffffff'][k % 4])),
  // La chauve-souris bat des ailes et s'envole hors de l'écran.
  chauvesouris: () => `<g transform="translate(0 -50)"><g class="fx-fly"><g class="fx-pop"><g class="fx-flap">${placed(BAT, '-64 -40 128 64', -75, -45, 150)}</g></g></g></g>`,
  // Le crapaud apparaît, coasse et saute hors de l'écran.
  crapaud: () => `<g transform="translate(0 -40)"><g class="fx-hop"><g class="fx-pop">${placed(TOAD, '0 0 40 40', -55, -55, 110)}</g></g></g>`
    + say('Croâ !', 86, -110, 104, ''),
  // La citrouille gonfle, puis éclate en morceaux et en étincelles.
  citrouille: () => `<g transform="translate(0 -46)"><g class="fx-swell">${placed(PUMPKIN, '0 0 40 40', -50, -50, 100)}</g></g>`
    + burst(12, 130, 25, (k) => `<path d="M-10 -8 Q0 -16 10 -8 L6 8 Q0 12 -6 8Z" fill="${k % 2 ? '#ff9a2e' : '#e8741c'}"/>`, -46).replaceAll('fx-burst', 'fx-burst fx-late')
    + burst(8, 80, 20, () => spark(0, 0, 8, '#f2c14e'), -60).replaceAll('fx-burst', 'fx-burst fx-late'),
  // Le chaudron avale l'ongle, hoquette deux fois et rote un nuage vert.
  chaudron: () => `<g transform="translate(0 -40)"><g class="fx-fall"><path d="${NAIL_PATH}" fill="#9b5ae6" transform="scale(.6)"/></g></g>`
    + `<g transform="translate(0 110)"><g class="fx-pop"><g class="fx-hiccup">${placed(CAULDRON, '0 0 40 40', -75, -90, 150)}</g></g></g>`
    + '<g transform="translate(-10 0)"><g class="fx-burp"><circle cx="0" cy="0" r="26" fill="#6cc24a88"/><circle cx="30" cy="-24" r="18" fill="#6cc24a66"/><circle cx="-24" cy="-30" r="14" fill="#6cc24a66"/></g></g>'
    + say('Burp !', 82, -60, 116, 'fx-say-late'),
  // Noël (DEC-134), repris de la maquette de Noël.
  // Pluie de flocons : l'ongle éclate en flocons qui retombent en tournant.
  flocons: () => Array.from({ length: 20 }, (_, k) => {
    const angle = (k / 20) * Math.PI * 2;
    const distance = 70 + (k % 4) * 35;
    return `<g transform="translate(0 -40)"><g class="fx-snow ${delay(k)}" data-dx="${Math.round(Math.cos(angle) * distance)}" data-dy="${Math.round(Math.sin(angle) * distance * 0.5 + 150 + (k % 3) * 40)}">${snowflake(0, 0, 10 + (k % 3) * 5, '#ffffff', 3)}</g></g>`;
  }).join(''),
  // Boule de neige : elle arrive et s'écrase en « Splotch ! ».
  boule: () => large('<g transform="translate(0 -40)"><g class="fx-throw"><circle r="28" fill="#fff" stroke="#b8cde0" stroke-width="3"/><circle cx="-9" cy="-9" r="8" fill="#eef6fc"/></g></g>'
    + '<g transform="translate(0 -40)"><g class="fx-splat"><path d="M-40 0 Q-30 -26 -10 -20 Q0 -40 14 -22 Q38 -28 36 0 Q44 20 18 18 Q4 34 -12 20 Q-40 26 -40 0Z" fill="#fff"/></g></g>'
    + lateBurst(14, 0, -40, 60, 40, 0.62, (k) => `<circle r="${7 + (k % 3) * 4}" fill="#fff"/>`)
    + say('Splotch !', -106, 30, 150, '', 0.7)),
  // Cadeau surprise : le paquet tremble, son couvercle s'envole, et il s'ouvre en confettis.
  cadeau: () => large('<g transform="translate(0 -60)"><g class="fx-pop"><g class="fx-shake"><g class="fx-fade">'
    + '<rect x="-40" y="-26" width="80" height="62" rx="6" fill="#c81d32" stroke="#7a0a14" stroke-width="3"/><rect x="-8" y="-26" width="16" height="62" fill="#f2c14e"/>'
    + '<g class="fx-lid"><rect x="-46" y="-44" width="92" height="20" rx="5" fill="#e0344f" stroke="#7a0a14" stroke-width="3"/><rect x="-8" y="-44" width="16" height="20" fill="#f2c14e"/><path d="M0 -44 C-24 -72 -38 -48 0 -44 C38 -48 24 -72 0 -44Z" fill="#f2c14e" stroke="#a8801f" stroke-width="2"/></g>'
    + '</g></g></g></g>'
    + lateBurst(22, 0, -90, 110, 50, 1.75, (k) => `<rect x="-7" y="-4" width="14" height="8" rx="2" fill="${['#f2c14e', '#ff3a4a', '#4ab0ff', '#6cc24a', '#ff8fc8'][k % 5]}"/>`, -60)
    + lateBurst(6, 0, -90, 80, 40, 1.8, (k) => spark(0, 0, 10, k % 2 ? '#fff4c2' : '#f2c14e'), -80)),
  // Bonhomme de neige : il monte, éternue « Atchoum ! », et son nez-carotte s'envole.
  bonhomme: () => large('<g transform="translate(0 70)"><g class="fx-rise"><g class="fx-sneeze">'
    + '<circle cy="0" r="40" fill="#fff" stroke="#b8cde0" stroke-width="3"/><circle cy="-60" r="30" fill="#fff" stroke="#b8cde0" stroke-width="3"/><circle cy="-108" r="23" fill="#fff" stroke="#b8cde0" stroke-width="3"/>'
    + '<rect x="-28" y="-90" width="56" height="10" rx="5" fill="#d81e34"/><rect x="10" y="-86" width="10" height="26" rx="4" fill="#d81e34"/>'
    + '<circle cx="0" cy="-64" r="4" fill="#1b1430"/><circle cx="0" cy="-48" r="4" fill="#1b1430"/><circle cx="-8" cy="-114" r="3.4" fill="#1b1430"/><circle cx="8" cy="-114" r="3.4" fill="#1b1430"/>'
    + '<path d="M-9 -98 Q0 -92 9 -98" stroke="#1b1430" stroke-width="3" fill="none" stroke-linecap="round"/>'
    + '<rect x="-16" y="-158" width="32" height="28" rx="3" fill="#1b1430"/><rect x="-25" y="-133" width="50" height="7" rx="3" fill="#1b1430"/><rect x="-16" y="-140" width="32" height="5" fill="#d81e34"/>'
    + '<g class="fx-nose"><path d="M0 -110 L34 -105 L0 -100Z" fill="#ff8a1e"/></g>'
    + '</g></g></g>'
    + say('Atchoum !', -121, 10, 170, '', 1.65)),
  // Clochettes magiques : deux clochettes se balancent et sèment des étoiles.
  clochettes: () => {
    const bell = (x, phase) => `<g transform="translate(${x} -70)"><g class="fx-swing ${phase}"><path d="M0 -40 L0 -30" stroke="#a8801f" stroke-width="4"/><path d="M-24 10 Q-24 -26 0 -30 Q24 -26 24 10 L30 18 L-30 18Z" fill="#f2c14e" stroke="#a8801f" stroke-width="3"/><circle cy="24" r="8" fill="#a8801f"/><ellipse cx="-9" cy="-12" rx="4" ry="7" fill="#fff4c2"/></g></g>`;
    return large(`<g class="fx-pop">${bell(-30, '')}${bell(30, 'fx-swing-back')}`
      + '<path d="M0 -112 C-26 -136 -40 -108 0 -112 C40 -108 26 -136 0 -112Z" fill="#d81e34"/><path d="M-3 -112 L-16 -88 M3 -112 L16 -88" stroke="#d81e34" stroke-width="6" stroke-linecap="round"/></g>'
      + lateBurst(18, 0, -60, 100, 45, (k) => (0.3 + (k % 6) * 0.3).toFixed(1), (k) => spark(0, 0, 8 + (k % 3) * 3, k % 2 ? '#fff4c2' : '#f2c14e')));
  },
  // Balai-traîneau : la sorcière traverse sur son balai, avec ses grelots et une traînée d'étoiles.
  balai: () => {
    const trail = Array.from({ length: 13 }, (_, k) => {
      const t = (k + 1) / 14;
      const [x, y] = sleighAt(t);
      return `<g transform="translate(${Math.round(x - 150)} ${Math.round(y - 20)})"><g class="fx-trail" data-delay="${(0.2 + t * 2.6).toFixed(2)}">${spark(0, 0, 14 + (k % 3) * 4, k % 2 ? '#fff4c2' : '#f2c14e')}</g></g>`;
    }).join('');
    return `<g transform="translate(0 -40)">${trail}<g class="fx-cross"><g class="fx-bob"><g transform="scale(1.6)">`
      + '<path d="M-70 14 L64 -6" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>'
      + '<path d="M-68 14 L-112 -6 L-118 10 L-114 26 L-104 34Z" fill="#e0a85a" stroke="#a8702a" stroke-width="2"/>'
      + '<circle cx="40" cy="0" r="5" fill="#f2c14e" stroke="#a8801f"/><circle cx="52" cy="-2" r="5" fill="#f2c14e" stroke="#a8801f"/>'
      + '<path d="M-44 6 Q-66 -34 -40 -48 Q-14 -44 -22 6Z" fill="#c81d32" stroke="#7a0a14" stroke-width="2"/><rect x="-50" y="-60" width="12" height="12" fill="#4ab0ff"/><rect x="-36" y="-64" width="12" height="14" fill="#6cc24a"/>'
      + '<path d="M-16 8 Q-20 -30 2 -44 Q18 -30 22 6Z" fill="#2c1247"/><path d="M6 8 L22 20" stroke="#2c1247" stroke-width="6" stroke-linecap="round"/>'
      + '<circle cx="4" cy="-54" r="13" fill="#8cc56b"/><path d="M15 -55 L25 -50 L15 -48Z" fill="#7ab55b"/><circle cx="8" cy="-57" r="2" fill="#1b1430"/>'
      + '<ellipse cx="2" cy="-64" rx="26" ry="5" fill="#2c1247"/><path d="M-14 -64 L18 -64 L-14 -108Z" fill="#2c1247"/><rect x="-12" y="-71" width="29" height="5" fill="#d81e34"/><circle cx="-14" cy="-108" r="6" fill="#fff"/>'
      + '</g></g></g></g>';
  },
};

// Durée de chaque effet, en millisecondes, avant que ses dessins soient retirés.
export const EFFECT_DURATION = {
  fond: 2200, paillettes: 1900, chauvesouris: 2900, crapaud: 3400, citrouille: 2300, chaudron: 3500,
  flocons: 2300, boule: 2500, cadeau: 3000, bonhomme: 3200, clochettes: 3300, balai: 3300,
};

// Joue un effet dans le repère local d'un ongle (shape), puis retire ses dessins.
// mirrored : l'ongle est sur la main droite, dessinée retournée.
export function playEffect(shape, effectId, { mirrored = false } = {}) {
  const name = EFFECT_MARKUP[effectId] ? effectId : 'fond';
  const group = document.createElementNS(SVG, 'g');
  group.setAttribute('class', `fx fx-${name}`);
  group.append(...fromMarkup(EFFECT_MARKUP[name]()));
  if (mirrored) group.querySelectorAll('.fx-text').forEach((text) => text.setAttribute('transform', 'scale(-1 1)'));
  shape.append(group);
  setTimeout(() => group.remove(), EFFECT_DURATION[name]);
  return name;
}
