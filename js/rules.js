// Ongles de sorcière - Moteur de règles.
// Fonctions pures : elles ne lisent ni l'écran, ni le stockage, ni l'heure. Elles reçoivent
// les fiches enregistrées et l'instant présent, et recalculent tout à chaque appel : points,
// séries, longueur des ongles, symboles et bonus ne sont jamais stockés (TEC-007, RG-010).
//
// Fiche d'un jour raconté :
//   { date: 'AAAA-MM-JJ',
//     bitten: [numéros des ongles rongés, 0 à 9],
//     startedAt: instant où la saisie a commencé (texte ISO) ; il fixe l'heure de verrouillage,
//     source: 'child' (déclaré par l'enfant) ou 'review' (complété par le parent au bilan),
//     choice: pour une fiche du bilan, 'none' (aucun ongle rongé), 'forgotten' (vrai oubli)
//             ou 'omission' (mensonge par omission),
//     correctedAt: instant de la correction par le parent, s'il y en a eu une }
//
// Fiche d'une semaine fermée :
//   { monday: 'AAAA-MM-JJ', closedAt: texte ISO, mode: 'review' ou 'auto', honesty: true ou false }
//
// Don de points des parents (US-031, DEC-140 à DEC-144) :
//   { at: instant du don (texte ISO, sert aussi d'identifiant), date: soir raconté à cet instant,
//     points: nombre entier, reason: 'bravo', 'surprise' ou 'week',
//     week: pour une compensation, le lundi de la semaine compensée }
//
// Les ongles sont numérotés de 0 à 9 dans le code : 0 à 4 pour la main gauche, du pouce
// à l'auriculaire, puis 5 à 9 pour la main droite. La conversion en 1 à 10 se fait à la sauvegarde.

import {
  addDays, atLocal, autoClosingTime, CLOSING_HOUR, dateRange, isDeclarationOpen,
  mondayOf, nextLockTime, reviewOpeningTime, storyDate, weekDates,
} from './calendar.js';

export const NAIL_COUNT = 10;
export const VERY_LONG_NAIL = 7;           // RG-012 : très long au 7e jour, une étoile brille au bout
export const MAX_NAIL_LENGTH = 30;         // RG-012 : l'ongle pousse encore, de moins en moins, jusqu'au 30e jour
export const PERFECT_DAY_BONUS = 5;        // RG-007
export const PERFECT_WEEK_BONUS = 15;      // RG-008
export const HONESTY_BONUS = 20;           // RG-021
export const PARENT_CHOICES = ['none', 'forgotten', 'omission'];
// Dons des parents : boutons rapides (DEC-140), plafond d'un bonus, motifs, valeur d'un soir compensé.
export const GIFT_AMOUNTS = [5, 10, 20, 50];
export const GIFT_MAX = 120;
export const BONUS_REASONS = ['bravo', 'surprise'];
export const GIFT_REASONS = [...BONUS_REASONS, 'week'];
export const COMPENSATED_EVENING = NAIL_COUNT + PERFECT_DAY_BONUS;

// --- Un jour ---

// Points classiques : 1 par ongle préservé (RG-006) ; bonus de 5 sans aucun ongle rongé (RG-007).
export function dayPoints(bitten) {
  const classic = NAIL_COUNT - bitten.length;
  return { classic, perfectDay: bitten.length === 0 ? PERFECT_DAY_BONUS : 0 };
}

// Bonus de série du jour, selon la longueur de la série ce jour-là (RG-009).
export function streakBonus(length) {
  if (length === 3) return 5;
  if (length === 5) return 10;
  if (length >= 6) return 2;
  return 0;
}

// Longueur affichée d'un ongle préservé depuis un nombre de jours (RG-012) : un cran par jour,
// 30 au plus. Dès 7 jours, l'ongle est très long et une étoile brille au bout.
export function nailLength(preservedDays) {
  return Math.min(preservedDays, MAX_NAIL_LENGTH);
}

// Taille du vernis dessiné pour une longueur, 1 étant la taille de l'ongle dessiné de base.
// 0 : seul l'ongle naturel de l'image se voit. De 1 à 7, un grand pas par jour ; au-delà,
// chaque jour ajoute un peu moins que la veille, pour arriver vers 2,3 au 30e jour
// sans sortir de l'écran.
export function nailSize(length) {
  if (length <= 0) return 0.08;
  const steady = Math.min(length, VERY_LONG_NAIL);
  const extra = Math.min(length, MAX_NAIL_LENGTH) - steady;
  return (40 + steady * 13) / 90 + 0.9 * (1 - Math.exp(-extra / 8));
}

// Crapaud rouge : jour corrigé, ou mensonge par omission (RG-013, RG-022).
export function isRedToad(record) {
  return Boolean(record.correctedAt) || record.choice === 'omission';
}

// Date du soir raconté par une déclaration commencée à cet instant, ou null hors de la
// fenêtre de 16 h à 4 h. Une déclaration commencée avant 4 h et validée après compte pour
// le soir commencé : c'est l'instant du début qui compte (RG-001).
export function declarationDate(startedAt) {
  return isDeclarationOpen(startedAt) ? storyDate(startedAt) : null;
}

// Une fiche reste modifiable par l'enfant jusqu'au 4 h qui suit le début de sa saisie,
// tant que sa semaine n'est pas fermée (RG-003).
export function isEditableByChild(record, now, weekClosed = false) {
  return !weekClosed && now < nextLockTime(new Date(record.startedAt));
}

// --- Fiches préparées pour le stockage ---

function checkNails(nails) {
  for (const nail of nails) {
    if (!Number.isInteger(nail) || nail < 0 || nail >= NAIL_COUNT) {
      throw new RangeError(`Numéro d'ongle invalide : ${nail}`);
    }
  }
  return [...new Set(nails)].sort((a, b) => a - b);
}

// Déclaration de l'enfant, pour le soir du jour ou un soir rattrapé.
export function childRecord(date, bitten, startedAt) {
  return { date, bitten: checkNails(bitten), startedAt: startedAt.toISOString(), source: 'child' };
}

// Jour vide complété par le parent au bilan (RG-005, DEC-090).
export function completedRecord(date, choice, bitten, now) {
  if (!PARENT_CHOICES.includes(choice)) throw new RangeError(`Choix inconnu : ${choice}`);
  const nails = choice === 'none' ? [] : checkNails(bitten);
  if (choice !== 'none' && nails.length === 0) {
    throw new RangeError('Un ongle rongé au moins doit être indiqué.');
  }
  return { date, bitten: nails, startedAt: now.toISOString(), source: 'review', choice };
}

// Correction par le parent : des ongles passent à « rongé » (RG-022).
export function correctedRecord(record, addedBitten, now) {
  const bitten = checkNails([...record.bitten, ...addedBitten]);
  if (bitten.length === record.bitten.length) {
    throw new RangeError('La correction doit ajouter au moins un ongle rongé.');
  }
  return { ...record, bitten, correctedAt: now.toISOString() };
}

// Fermeture d'une semaine au bilan, avec ou sans bonus honnêteté (RG-005, RG-021).
export function closedWeekRecord(monday, honesty, now) {
  return { monday, closedAt: now.toISOString(), mode: 'review', honesty: Boolean(honesty) };
}

// --- Semaines ---

const byKey = (list, key) => new Map(list.map((item) => [item[key], item]));

// Fermeture d'une semaine : par le bilan, ou automatiquement à la fin du dimanche suivant.
function weekClosure(monday, weeksByMonday, now) {
  const record = weeksByMonday.get(monday);
  if (record) return record;
  if (now >= autoClosingTime(monday)) {
    return { monday, closedAt: autoClosingTime(monday).toISOString(), mode: 'auto', honesty: false };
  }
  return null;
}

export function isWeekClosed(monday, weeks, now) {
  return weekClosure(monday, byKey(weeks, 'monday'), now) !== null;
}

// Semaines arrivées à leur fermeture automatique et pas encore enregistrées comme fermées.
// L'application les enregistre à l'ouverture (Q04, traitement 4).
export function dueAutoClosures({ weeks, firstLaunch, now }) {
  const weeksByMonday = byKey(weeks, 'monday');
  const due = [];
  for (let monday = mondayOf(firstLaunch); now >= autoClosingTime(monday); monday = addDays(monday, 7)) {
    if (!weeksByMonday.has(monday)) due.push(weekClosure(monday, weeksByMonday, now));
  }
  return due;
}

// Jours d'une semaine qui comptent dans le jeu : ceux à partir du premier lancement.
// Les jours d'avant le premier lancement sont neutres, comme une pause.
function playedDates(monday, firstLaunch) {
  return weekDates(monday).filter((date) => date >= firstLaunch);
}

// --- Calcul complet ---

// Points dépensés dans la boutique : la somme des prix payés (RG-011, js/shop.js).
export function spentPoints(purchases = []) {
  return purchases.reduce((sum, purchase) => sum + purchase.price, 0);
}

// Recalcule tout, du premier lancement jusqu'au jour raconté à cet instant.
// Le solde est ce qui a été gagné moins ce qui a été dépensé ; il peut devenir négatif après
// une correction, et les gains suivants le ramènent à zéro (RG-011).
// Les fiches datées après ce jour (heure du téléphone qui recule) sont gardées par le
// stockage, mais ignorées ici jusqu'à leur date.
export function computeHistory({ days, weeks, firstLaunch, now, purchases = [], gifts = [] }) {
  const today = storyDate(now);
  const recordsByDate = byKey(days, 'date');
  const weeksByMonday = byKey(weeks, 'monday');

  const giftsByDate = new Map();
  for (const gift of gifts) giftsByDate.set(gift.date, (giftsByDate.get(gift.date) ?? 0) + gift.points);

  const history = [];
  let streak = 0;
  const nails = new Array(NAIL_COUNT).fill(0);

  for (const date of firstLaunch <= today ? dateRange(firstLaunch, today) : []) {
    const record = recordsByDate.get(date);
    if (!record) {
      // Jour vide : 0 point, la série repart à zéro, la main ne bouge pas (RG-009, RG-012).
      // Le soir en cours, pas encore raconté, ne compte pas encore.
      const status = date === today ? 'pending' : 'empty';
      if (status === 'empty') streak = 0;
      history.push({
        date, status, bitten: [], points: { classic: 0, perfectDay: 0, streak: 0 }, total: 0,
        gift: giftsByDate.get(date) ?? 0, streak, nails: [...nails], symbol: null,
      });
      continue;
    }

    const { classic, perfectDay } = dayPoints(record.bitten);
    streak = record.bitten.length === 0 ? streak + 1 : 0;
    const streakPoints = record.bitten.length === 0 ? streakBonus(streak) : 0;
    for (let nail = 0; nail < NAIL_COUNT; nail += 1) {
      nails[nail] = record.bitten.includes(nail) ? 0 : nails[nail] + 1;
    }
    history.push({
      date,
      status: record.source === 'review' ? 'completed' : 'declared',
      bitten: [...record.bitten],
      points: { classic, perfectDay, streak: streakPoints },
      total: classic + perfectDay + streakPoints,
      gift: giftsByDate.get(date) ?? 0,
      streak,
      nails: [...nails],
      symbol: daySymbol(record, today),
    });
  }

  const weekSummaries = [];
  if (firstLaunch <= today) {
    for (let monday = mondayOf(firstLaunch); monday <= today; monday = addDays(monday, 7)) {
      weekSummaries.push(weekSummary(monday, recordsByDate, weeksByMonday, firstLaunch, now));
    }
  }

  // Les dons des parents comptent à part des points du jeu : ni série, ni symbole (DEC-143).
  const earned = history.reduce((sum, day) => sum + day.total + day.gift, 0)
    + weekSummaries.reduce((sum, week) => sum + week.perfectBonus + week.honestyBonus, 0);
  const spent = spentPoints(purchases);

  return { today, days: history, weeks: weekSummaries, earned, spent, balance: earned - spent, streak, nails: [...nails] };
}

// Symbole du calendrier (RG-013). Le crapaud rouge reste visible pendant la semaine du
// jour concerné et la suivante, puis devient un crapaud normal (RG-023).
function daySymbol(record, today) {
  if (record.bitten.length === 0) return 'hat';
  if (isRedToad(record) && today < addDays(mondayOf(record.date), 14)) return 'red-toad';
  return 'toad';
}

function weekSummary(monday, recordsByDate, weeksByMonday, firstLaunch, now) {
  const closure = weekClosure(monday, weeksByMonday, now);
  const records = playedDates(monday, firstLaunch).map((date) => recordsByDate.get(date));
  // Parfaite : chaque jour joué raconté sans ongle rongé ; un jour vide l'empêche (RG-008).
  const perfect = records.every((record) => record && record.bitten.length === 0);
  const honestyAvailable = !records.some((record) => record && isRedToad(record));
  return {
    monday,
    closed: closure !== null,
    mode: closure?.mode ?? null,
    perfect,
    honestyAvailable,
    // Une semaine parfaite fermée automatiquement reçoit quand même ses 15 points (DEC-102),
    // mais jamais le bonus honnêteté (RG-005).
    perfectBonus: closure && perfect ? PERFECT_WEEK_BONUS : 0,
    honestyBonus: closure?.mode === 'review' && closure.honesty && honestyAvailable ? HONESTY_BONUS : 0,
  };
}

// --- Rattrapage et bilan ---

// Soirs oubliés encore rattrapables : avant le soir en cours, sans fiche, dans une
// semaine non fermée (EX-006, RG-005). Du plus ancien au plus récent.
export function forgottenDates({ days, weeks, firstLaunch, now }) {
  const today = storyDate(now);
  if (firstLaunch >= today) return [];
  const recordsByDate = byKey(days, 'date');
  const weeksByMonday = byKey(weeks, 'monday');
  return dateRange(firstLaunch, addDays(today, -1)).filter((date) =>
    !recordsByDate.has(date) && !weekClosure(mondayOf(date), weeksByMonday, now));
}

// Semaine à passer au bilan : la plus ancienne semaine non fermée dont le bilan est ouvert,
// à partir de son dimanche 16 h (DEC-017).
export function weekToReview({ weeks, firstLaunch, now }) {
  const weeksByMonday = byKey(weeks, 'monday');
  for (let monday = mondayOf(firstLaunch); now >= reviewOpeningTime(monday); monday = addDays(monday, 7)) {
    if (!weekClosure(monday, weeksByMonday, now)) return monday;
  }
  return null;
}

// État du bilan d'une semaine : jours à compléter, dimanche pas encore raconté, bonus
// honnêteté possible, et possibilité de fermer (RG-005, RG-021, DEC-103).
export function reviewState(monday, { days, weeks, firstLaunch, now }) {
  const recordsByDate = byKey(days, 'date');
  const today = storyDate(now);
  const sunday = addDays(monday, 6);
  const closed = weekClosure(monday, byKey(weeks, 'monday'), now) !== null;
  const open = !closed && now >= reviewOpeningTime(monday);
  // Le dimanche reste à l'enfant jusqu'au lundi 4 h.
  const sundayPending = !recordsByDate.has(sunday) && now < atLocal(addDays(sunday, 1), CLOSING_HOUR);
  const played = playedDates(monday, firstLaunch).filter((date) => date <= today);
  const datesToComplete = played.filter((date) =>
    !recordsByDate.has(date) && !(date === sunday && sundayPending));
  const records = played.map((date) => recordsByDate.get(date)).filter(Boolean);
  return {
    monday,
    open,
    closed,
    sundayPending,
    datesToComplete,
    declaredCount: records.filter((record) => record.source === 'child').length,
    honestyAvailable: !records.some(isRedToad),
    canClose: open && !sundayPending && datesToComplete.length === 0,
  };
}

// --- Dons de points des parents (US-031) ---

const isWholeNumber = (value) => Number.isInteger(value) && value > 0;

// Bonus offert par le parent : de 1 à 120 points, avec le motif « bravo » ou « surprise ».
export function bonusRecord(points, reason, now) {
  if (!isWholeNumber(points) || points > GIFT_MAX) throw new RangeError(`Montant invalide : ${points}`);
  if (!BONUS_REASONS.includes(reason)) throw new RangeError(`Motif inconnu : ${reason}`);
  return { at: now.toISOString(), date: storyDate(now), points, reason };
}

// Un don s'annule jusqu'au 4 h qui suit, comme la déclaration du soir (RG-003, DEC-142) ; ensuite il
// est définitif. Des points déjà dépensés rendent le solde négatif, comme une correction (DEC-129).
export function isGiftCancellable(gift, now) {
  return now < nextLockTime(new Date(gift.at));
}

// Compensation d'une semaine fermée toute seule, sans bilan (RG-005, DEC-144), calculée comme si elle
// avait été parfaite : 15 points par soir resté vide (10 ongles et 5 de journée parfaite),
// 20 points d'honnêteté s'il n'y a aucun crapaud rouge, et 15 points de semaine parfaite si
// les soirs racontés sont tous sans ongle rongé et qu'elle ne les a pas déjà reçus.
// Les bonus de série ne sont pas compensés : la série reste telle qu'elle est.
// Rend null si la semaine n'est pas fermée toute seule, ou déjà compensée.
export function weekCompensation(monday, { days, weeks, firstLaunch, now, gifts = [] }) {
  const closure = weekClosure(monday, byKey(weeks, 'monday'), now);
  if (closure?.mode !== 'auto') return null;
  if (gifts.some((gift) => gift.reason === 'week' && gift.week === monday)) return null;
  const recordsByDate = byKey(days, 'date');
  const played = playedDates(monday, firstLaunch);
  const records = played.map((date) => recordsByDate.get(date)).filter(Boolean);
  const emptyDates = played.filter((date) => !recordsByDate.has(date));
  const evenings = emptyDates.length * COMPENSATED_EVENING;
  const honesty = records.some(isRedToad) ? 0 : HONESTY_BONUS;
  const allPerfect = records.every((record) => record.bitten.length === 0);
  const perfect = allPerfect && emptyDates.length > 0 ? PERFECT_WEEK_BONUS : 0;
  return { monday, emptyDates, evenings, honesty, perfect, total: evenings + honesty + perfect };
}

// Semaines fermées toutes seules et pas encore compensées, de la plus ancienne à la plus récente.
export function weeksToCompensate(context) {
  const { firstLaunch, now } = context;
  const list = [];
  if (!firstLaunch) return list;
  for (let monday = mondayOf(firstLaunch); now >= autoClosingTime(monday); monday = addDays(monday, 7)) {
    const compensation = weekCompensation(monday, context);
    if (compensation && compensation.total > 0) list.push(compensation);
  }
  return list;
}

// Don qui compense une semaine.
export function compensationRecord(compensation, now) {
  return { at: now.toISOString(), date: storyDate(now), points: compensation.total, reason: 'week', week: compensation.monday };
}
