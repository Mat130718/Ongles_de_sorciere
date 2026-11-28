// Ongles de sorcière - Catalogue et règles de la boutique (palier 2, US-015, US-016, US-024).
// Fonctions pures : elles ne lisent ni l'écran, ni le stockage, ni l'heure.
//
// Le catalogue est livré avec l'application ; les achats de l'enfant sont gardés à part, dans
// ses données (RG-019, EX-023). Un objet ajouté au catalogue par une mise à jour apparaît
// simplement dans la boutique.
//
// Achat gardé dans les données : { item: 'polish:cerise' ou 'effect:citrouille', price: 120, at: texte ISO }.
// Le prix payé est gardé avec l'achat : si un prix change un jour, le solde passé ne bouge pas.
//
// Vernis posés : 10 identifiants de vernis, ou null pour un ongle sans vernis (DEC-130).
// Effet de casse : l'identifiant d'un effet acheté, ou SURPRISE (DEC-131).

import { dateKey, isDeclarationOpen, storyDate } from './calendar.js';
import { forgottenDates, spentPoints } from './rules.js';

export { spentPoints };

// Quatre niveaux de prix (RG-017, DEC-005).
export const LEVELS = [
  { id: 'start', name: 'Départ', price: 50, moons: 1 },
  { id: 'common', name: 'Courant', price: 120, moons: 2 },
  { id: 'rare', name: 'Rare', price: 300, moons: 3 },
  { id: 'legendary', name: 'Légendaire', price: 700, moons: 4 },
];

// Objets de Noël, choisis en secret par le parent sur la maquette de Noël (DEC-136) : en boutique
// à partir du 28 novembre, avancé à la demande du parent (au lieu du 1er décembre de DEC-135),
// puis toute l'année. since : premier jour en boutique.
export const CHRISTMAS = '2026-11-28';
// Cadeau du matin de Noël (DEC-134) : il n'est pas en boutique, il arrive offert dans les trésors.
export const GIFT = { key: 'polish:bouleaneige', date: '2026-12-25' };

// Vernis choisis par l'enfant sur la maquette de la boutique (28/10/2026), puis vernis de Noël.
// colors : bord et centre du vernis ; pattern : dessin ajouté par-dessus (js/magic.js).
export const POLISHES = [
  { id: 'cerise', name: 'Rouge cerise', level: 'start', colors: ['#6a0c1d', '#e0344f'] },
  { id: 'grenouille', name: 'Vert grenouille', level: 'start', colors: ['#1f5a1c', '#6cc24a'] },
  { id: 'minuit', name: 'Bleu minuit', level: 'start', colors: ['#0d1a4a', '#4469e0'] },
  { id: 'bonbon', name: 'Rose bonbon', level: 'start', colors: ['#8a2a63', '#ff8fc8'] },
  { id: 'potiron', name: 'Orange potiron', level: 'start', colors: ['#8a3a00', '#ff9a2e'] },
  { id: 'corbeau', name: 'Noir corbeau', level: 'start', colors: ['#050308', '#4a3d5c'] },
  { id: 'etoiles', name: 'Nuit étoilée', level: 'common', colors: ['#0d1a4a', '#2b3f9a'], pattern: 'stars' },
  { id: 'pois', name: 'Pois de fée', level: 'common', colors: ['#8a2a63', '#ff8fc8'], pattern: 'dots' },
  { id: 'toile', name: 'Toile d’araignée', level: 'common', colors: ['#120e1a', '#4a3d5c'], pattern: 'web' },
  { id: 'crapauds', name: 'Petits crapauds', level: 'common', colors: ['#b9dc8a', '#efffd2'], pattern: 'toads' },
  { id: 'paillettes', name: 'Paillettes d’or', level: 'rare', colors: ['#4d3200', '#f2c14e'], pattern: 'glitter' },
  { id: 'lumineux', name: 'Vert qui brille', level: 'rare', colors: ['#3a9a1c', '#c8ff6a'], pattern: 'glow' },
  { id: 'baguettes', name: 'Baguettes magiques', level: 'rare', colors: ['#2a0f4a', '#7a3fc4'], pattern: 'wands' },
  { id: 'chapeaux', name: 'Chapeaux pointus', level: 'rare', colors: ['#cdb8f0', '#ffffff'], pattern: 'hats' },
  { id: 'arcenciel', name: 'Vernis qui change de couleur', level: 'legendary', colors: ['#7a0f22', '#ff6a3a'], pattern: 'rainbow' },
  { id: 'araignee', name: 'Toile et petite araignée', level: 'legendary', colors: ['#120e1a', '#4a3d5c'], pattern: 'spider' },
  { id: 'etincelles', name: 'Étincelles de baguette', level: 'legendary', colors: ['#1a0a33', '#5b2a8c'], pattern: 'sparks' },
  { id: 'perenoel', name: 'Rouge Père Noël', level: 'start', colors: ['#7a0a14', '#ff2a3a'], since: CHRISTMAS },
  { id: 'sapin', name: 'Vert sapin', level: 'start', colors: ['#0b3a1c', '#2f8a45'], since: CHRISTMAS },
  { id: 'neige', name: 'Blanc neige', level: 'start', colors: ['#b9c8dc', '#ffffff'], since: CHRISTMAS },
  { id: 'argent', name: 'Argent givré', level: 'start', colors: ['#5f6875', '#e6ebf2'], since: CHRISTMAS },
  { id: 'flocons', name: 'Flocons de neige', level: 'common', colors: ['#0d1a4a', '#2b4fa8'], pattern: 'snowflakes', since: CHRISTMAS },
  { id: 'sucredorge', name: 'Sucre d’orge', level: 'common', colors: ['#d9d9d9', '#ffffff'], pattern: 'candy', since: CHRISTMAS },
  { id: 'houx', name: 'Feuilles de houx', level: 'common', colors: ['#e3d6b8', '#fff8e6'], pattern: 'holly', since: CHRISTMAS },
  { id: 'painepices', name: 'Pain d’épices', level: 'common', colors: ['#6b3a12', '#b8732e'], pattern: 'gingerbread', since: CHRISTMAS },
  { id: 'givre', name: 'Givre qui scintille', level: 'rare', colors: ['#3d6ea8', '#bfe6ff'], pattern: 'frost', since: CHRISTMAS },
  { id: 'guirlande', name: 'Guirlande lumineuse', level: 'rare', colors: ['#0b2a14', '#1f5a30'], pattern: 'lights', since: CHRISTMAS },
  { id: 'pompons', name: 'Chapeaux à pompon', level: 'rare', colors: ['#7a0a14', '#ff2a3a'], pattern: 'pompoms', since: CHRISTMAS },
  { id: 'rennes', name: 'Petits rennes', level: 'rare', colors: ['#a9cfe8', '#e8f6ff'], pattern: 'reindeer', since: CHRISTMAS },
  { id: 'bouleaneige', name: 'Boule à neige', level: 'legendary', colors: ['#0d1a4a', '#3a63c4'], pattern: 'snowglobe', since: CHRISTMAS },
  { id: 'aurore', name: 'Aurore boréale', level: 'legendary', colors: ['#06142a', '#123056'], pattern: 'aurora', since: CHRISTMAS },
  { id: 'etoilesapin', name: 'Étoile du sapin', level: 'legendary', colors: ['#0b3a1c', '#2f8a45'], pattern: 'treestar', since: CHRISTMAS },
  { id: 'sorcierenoel', name: 'Sorcière de Noël', level: 'legendary', colors: ['#0d1a4a', '#2b3f9a'], pattern: 'flyingwitch', since: CHRISTMAS },
];

// Effets de casse (EX-012). L'ongle qui fond est offert dès le départ.
export const MELT = 'fond';
export const SURPRISE = 'surprise';
export const EFFECTS = [
  { id: MELT, name: 'L’ongle qui fond', level: null },
  { id: 'paillettes', name: 'Nuage de paillettes vertes', level: 'start' },
  { id: 'chauvesouris', name: 'Chauve-souris qui s’envole', level: 'common' },
  { id: 'crapaud', name: 'Crapaud qui coasse et saute', level: 'rare' },
  { id: 'citrouille', name: 'Citrouille qui éclate', level: 'rare' },
  { id: 'chaudron', name: 'Chaudron qui hoquette et rote', level: 'legendary' },
  { id: 'flocons', name: 'Pluie de flocons', level: 'start', since: CHRISTMAS },
  { id: 'boule', name: 'Boule de neige', level: 'common', since: CHRISTMAS },
  { id: 'cadeau', name: 'Cadeau surprise', level: 'rare', since: CHRISTMAS },
  { id: 'bonhomme', name: 'Bonhomme de neige qui éternue', level: 'rare', since: CHRISTMAS },
  { id: 'clochettes', name: 'Clochettes magiques', level: 'legendary', since: CHRISTMAS },
  { id: 'balai', name: 'Balai-traîneau', level: 'legendary', since: CHRISTMAS },
];

const LEVELS_BY_ID = new Map(LEVELS.map((level) => [level.id, level]));
const ITEMS = new Map([
  ...POLISHES.map((polish) => [`polish:${polish.id}`, { ...polish, kind: 'polish' }]),
  ...EFFECTS.map((effect) => [`effect:${effect.id}`, { ...effect, kind: 'effect' }]),
]);

export const itemKey = (kind, id) => `${kind}:${id}`;
export const item = (key) => ITEMS.get(key) ?? null;
export const level = (id) => LEVELS_BY_ID.get(id) ?? null;
export const polish = (id) => POLISHES.find((entry) => entry.id === id) ?? null;
export const effect = (id) => EFFECTS.find((entry) => entry.id === id) ?? null;

// Prix d'un objet du catalogue : celui de son niveau, ou 0 pour un objet offert.
export function priceOf(key) {
  const entry = item(key);
  if (!entry) throw new RangeError(`Objet inconnu : ${key}`);
  return entry.level ? level(entry.level).price : 0;
}

// Objets de l'enfant : les objets offerts, puis ses achats.
export function ownedKeys(purchases = []) {
  return new Set([itemKey('effect', MELT), ...purchases.map((purchase) => purchase.item)]);
}

// Un objet est en boutique à partir de son jour d'arrivée (since). Le cadeau de Noël n'y est
// jamais : il arrive offert le 25 décembre. Un objet déjà à l'enfant reste toujours visible.
export function inShop(key, { purchases = [], now }) {
  const entry = item(key);
  if (!entry) return false;
  if (ownedKeys(purchases).has(key)) return true;
  if (key === GIFT.key) return false;
  return !entry.since || dateKey(now) >= entry.since;
}

// Bandeau « Nouveautés de Noël » en boutique de leur arrivée à la fin de décembre (DEC-134), et
// neige sur l'application chaque mois de décembre (DEC-137).
export const isChristmasNew = (now) => dateKey(now) >= CHRISTMAS && dateKey(now) <= '2026-12-31';
export const isSnowTime = (now) => now.getMonth() === 11;

// Le matin de Noël, le cadeau arrive dans les trésors, une seule fois, sans dépenser de points.
export function giftDue({ purchases = [], now }) {
  return dateKey(now) >= GIFT.date && !ownedKeys(purchases).has(GIFT.key);
}

export function receiveGift({ purchases = [], now }) {
  return [...purchases, { item: GIFT.key, price: 0, at: now.toISOString(), gift: true }];
}

// La boutique ouvre quand tous les soirs à raconter le sont : aucun soir oublié encore
// rattrapable, et le soir en cours raconté, sauf avant 16 h où il n'y a rien à raconter
// (RG-016, DEC-128).
export function isShopOpen({ days, weeks, firstLaunch, now }) {
  if (forgottenDates({ days, weeks, firstLaunch, now }).length) return false;
  if (!isDeclarationOpen(now)) return true;
  const today = storyDate(now);
  return days.some((day) => day.date === today);
}

// Peut-on acheter cet objet ? Rend { ok: true } ou { ok: false, reason, missing } :
//   'owned'   : l'objet est déjà à l'enfant ;
//   'paused'  : solde négatif après une correction, les achats sont en pause (DEC-129) ;
//   'missing' : il manque des points (RG-018) ; missing dit combien.
export function canBuy(key, { balance, purchases = [] }) {
  if (ownedKeys(purchases).has(key)) return { ok: false, reason: 'owned' };
  if (balance < 0) return { ok: false, reason: 'paused' };
  const price = priceOf(key);
  if (balance < price) return { ok: false, reason: 'missing', missing: price - balance };
  return { ok: true };
}

// Achat confirmé par l'enfant (DEC-132) : la liste des achats avec le nouvel achat au bout.
export function buy(key, { balance, purchases = [], now }) {
  if (!inShop(key, { purchases, now })) throw new RangeError('Achat impossible : pas en boutique');
  const check = canBuy(key, { balance, purchases });
  if (!check.ok) throw new RangeError(`Achat impossible : ${check.reason}`);
  return [...purchases, { item: key, price: priceOf(key), at: now.toISOString() }];
}

// Vernis posé sur toute la main, puis retouché ongle par ongle (DEC-130).
export function polishAll(id) {
  return new Array(10).fill(id);
}

export function polishOne(current, nail, id) {
  const next = Array.isArray(current) && current.length === 10 ? [...current] : new Array(10).fill(null);
  next[nail] = id;
  return next;
}

// Vernis réellement posés : un vernis inconnu ou pas acheté ne s'affiche pas.
export function wornPolish(stored, purchases = []) {
  const owned = ownedKeys(purchases);
  return Array.from({ length: 10 }, (_, nail) => {
    const id = Array.isArray(stored) ? stored[nail] : null;
    return id && polish(id) && owned.has(itemKey('polish', id)) ? id : null;
  });
}

// Effet joué quand un ongle casse : l'effet choisi, ou un effet tiré au hasard parmi ceux
// de l'enfant pour « Surprise » (DEC-131). random est passé pour les tests.
export function breakEffect(choice, purchases = [], random = Math.random) {
  const owned = ownedKeys(purchases);
  const mine = EFFECTS.filter((entry) => owned.has(itemKey('effect', entry.id)));
  if (choice === SURPRISE) return mine[Math.floor(random() * mine.length)].id;
  return mine.some((entry) => entry.id === choice) ? choice : MELT;
}
