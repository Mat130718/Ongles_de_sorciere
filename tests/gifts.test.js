// Ongles de sorcière - Tests automatiques des points offerts par les parents (US-031, DEC-140 à DEC-144).
// Lancement, à la racine du dépôt : npm test, ou node --test "tests/*.test.js".
// Toutes les dates et données sont fictives.

process.env.TZ = 'Europe/Paris';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, atLocal } from '../js/calendar.js';
import { backupSummary, buildBackup, parseBackup } from '../js/backup.js';
import {
  bonusRecord, childRecord, closedWeekRecord, compensationRecord, computeHistory, correctedRecord,
  GIFT_MAX, isGiftCancellable, weekCompensation, weeksToCompensate,
} from '../js/rules.js';

// Semaine fictive : du lundi 2 au dimanche 8 novembre 2026. Sans bilan, elle se ferme
// toute seule le lundi 16 novembre à 0 h.
const MONDAY = '2026-11-02';
const AFTER_AUTO_CLOSE = atLocal('2026-11-16', 20);

const declared = (date, bitten = []) => childRecord(date, bitten, atLocal(date, 18));
const context = (days, now, { weeks = [], gifts = [] } = {}) =>
  ({ days, weeks, firstLaunch: MONDAY, now, gifts });

test('DEC-140 : un bonus va de 1 à 120 points, avec le motif bravo ou surprise', () => {
  const now = atLocal('2026-11-04', 12);
  assert.deepEqual(bonusRecord(20, 'bravo', now), { at: now.toISOString(), date: '2026-11-04', points: 20, reason: 'bravo' });
  assert.equal(bonusRecord(GIFT_MAX, 'surprise', now).points, 120);
  for (const points of [0, -5, 121, 2.5, '10']) assert.throws(() => bonusRecord(points, 'bravo', now), RangeError);
  assert.throws(() => bonusRecord(10, 'week', now), RangeError);
  // Entre 0 h et 4 h, le don compte pour le soir de la veille.
  assert.equal(bonusRecord(5, 'bravo', atLocal('2026-11-05', 1)).date, '2026-11-04');
});

test('DEC-143 : un don s’ajoute au solde, sans toucher à la série, aux symboles ni à la semaine parfaite', () => {
  const days = [declared('2026-11-02'), declared('2026-11-03'), declared('2026-11-04')];
  const now = atLocal('2026-11-04', 21);
  const without = computeHistory(context(days, now));
  const gift = bonusRecord(30, 'bravo', atLocal('2026-11-03', 19));
  const withGift = computeHistory(context(days, now, { gifts: [gift] }));
  assert.equal(withGift.balance, without.balance + 30);
  assert.equal(withGift.earned, without.earned + 30);
  assert.equal(withGift.streak, without.streak);
  assert.equal(withGift.days.find((day) => day.date === '2026-11-03').gift, 30);
  assert.equal(withGift.days.find((day) => day.date === '2026-11-03').total, without.days.find((day) => day.date === '2026-11-03').total);
  assert.deepEqual(withGift.days.map((day) => day.symbol), without.days.map((day) => day.symbol));
  assert.deepEqual(withGift.weeks, without.weeks);
  // Un don un soir non raconté ne crée pas de chapeau et laisse le soir vide.
  const onEmpty = computeHistory(context([], now, { gifts: [bonusRecord(10, 'surprise', atLocal('2026-11-02', 12))] }));
  assert.equal(onEmpty.days[0].status, 'empty');
  assert.equal(onEmpty.days[0].gift, 10);
  assert.equal(onEmpty.balance, 10);
});

test('DEC-142 : un don s’annule jusqu’au 4 h qui suit, puis il est définitif', () => {
  const gift = bonusRecord(10, 'bravo', atLocal('2026-11-04', 20));
  assert.equal(isGiftCancellable(gift, atLocal('2026-11-05', 3, 59)), true);
  assert.equal(isGiftCancellable(gift, atLocal('2026-11-05', 4, 0)), false);
  // Don fait à 2 h du matin : annulable jusqu'à 4 h le même matin.
  const late = bonusRecord(10, 'bravo', atLocal('2026-11-05', 2));
  assert.equal(isGiftCancellable(late, atLocal('2026-11-05', 3, 59)), true);
  assert.equal(isGiftCancellable(late, atLocal('2026-11-05', 4, 0)), false);
});

test('DEC-142 : annuler un don déjà dépensé rend le solde négatif', () => {
  const days = [declared('2026-11-02')];
  const now = atLocal('2026-11-02', 22);
  const purchases = [{ item: 'polish:fictif', price: 50, at: now.toISOString() }];
  const gift = bonusRecord(50, 'surprise', atLocal('2026-11-02', 19));
  const before = computeHistory({ ...context(days, now, { gifts: [gift] }), purchases });
  assert.equal(before.balance, 15);
  const after = computeHistory({ ...context(days, now), purchases });
  assert.equal(after.balance, -35);
});

test('DEC-144 : une semaine entièrement vide et fermée toute seule vaut 140 points', () => {
  const compensation = weekCompensation(MONDAY, context([], AFTER_AUTO_CLOSE));
  assert.equal(compensation.emptyDates.length, 7);
  assert.deepEqual(
    { evenings: compensation.evenings, honesty: compensation.honesty, perfect: compensation.perfect, total: compensation.total },
    { evenings: 105, honesty: 20, perfect: 15, total: 140 },
  );
});

test('DEC-144 : soirs vides compensés à 15, semaine parfaite seulement si les soirs racontés sont sans ongle rongé', () => {
  // Trois soirs parfaits racontés, quatre soirs vides.
  const perfect = ['2026-11-02', '2026-11-03', '2026-11-04'].map((date) => declared(date));
  const a = weekCompensation(MONDAY, context(perfect, AFTER_AUTO_CLOSE));
  assert.deepEqual([a.evenings, a.honesty, a.perfect, a.total], [60, 20, 15, 95]);

  // Un soir raconté avec un ongle rongé : pas de semaine parfaite.
  const bitten = [declared('2026-11-02', [3]), declared('2026-11-03')];
  const b = weekCompensation(MONDAY, context(bitten, AFTER_AUTO_CLOSE));
  assert.deepEqual([b.evenings, b.honesty, b.perfect, b.total], [75, 20, 0, 95]);

  // Un crapaud rouge : pas d'honnêteté.
  const red = [correctedRecord(declared('2026-11-02'), [1], atLocal('2026-11-08', 20))];
  const c = weekCompensation(MONDAY, context(red, AFTER_AUTO_CLOSE));
  assert.deepEqual([c.evenings, c.honesty, c.perfect, c.total], [90, 0, 0, 90]);
});

test('DEC-144 : semaine parfaite complète fermée toute seule, seule l’honnêteté manque', () => {
  const days = Array.from({ length: 7 }, (_, index) => declared(addDays(MONDAY, index)));
  const compensation = weekCompensation(MONDAY, context(days, AFTER_AUTO_CLOSE));
  // Les 15 points de semaine parfaite sont déjà versés (DEC-102) : ils ne sont pas donnés deux fois.
  assert.equal(computeHistory(context(days, AFTER_AUTO_CLOSE)).weeks[0].perfectBonus, 15);
  assert.deepEqual([compensation.evenings, compensation.honesty, compensation.perfect, compensation.total], [0, 20, 0, 20]);
});

test('DEC-144 : seule une semaine fermée toute seule se compense, et une seule fois', () => {
  // Pas encore fermée.
  assert.equal(weekCompensation(MONDAY, context([], atLocal('2026-11-12', 20))), null);
  // Fermée au bilan.
  const reviewed = [closedWeekRecord(MONDAY, true, atLocal('2026-11-08', 21))];
  assert.equal(weekCompensation(MONDAY, context([], AFTER_AUTO_CLOSE, { weeks: reviewed })), null);
  // Fermée toute seule, puis compensée.
  const first = weekCompensation(MONDAY, context([], AFTER_AUTO_CLOSE));
  const gift = compensationRecord(first, AFTER_AUTO_CLOSE);
  assert.deepEqual({ points: gift.points, reason: gift.reason, week: gift.week }, { points: 140, reason: 'week', week: MONDAY });
  assert.equal(weekCompensation(MONDAY, context([], AFTER_AUTO_CLOSE, { gifts: [gift] })), null);
  assert.equal(computeHistory(context([], AFTER_AUTO_CLOSE, { gifts: [gift] })).balance, 140);
});

test('DEC-144 : liste des semaines à compenser, de la plus ancienne à la plus récente', () => {
  const now = atLocal('2026-11-23', 20);
  const auto = { mode: 'auto', honesty: false };
  const weeks = [
    { monday: MONDAY, closedAt: atLocal('2026-11-16', 0).toISOString(), ...auto },
    closedWeekRecord('2026-11-09', true, atLocal('2026-11-15', 21)),
  ];
  const list = weeksToCompensate(context([], now, { weeks }));
  assert.deepEqual(list.map((week) => week.monday), [MONDAY]);
  // La semaine du 16 n'est pas encore fermée : elle n'apparaît pas.
  assert.equal(weeksToCompensate({ ...context([], now, { weeks }), firstLaunch: undefined }).length, 0);
});

test('US-031 : les dons partent dans la sauvegarde et reviennent à la restauration', () => {
  const now = atLocal('2026-11-16', 20);
  const gifts = [
    bonusRecord(20, 'bravo', atLocal('2026-11-03', 19)),
    compensationRecord(weekCompensation(MONDAY, context([], now)), now),
  ];
  const data = { days: [], weeks: [], settings: { firstLaunch: MONDAY, parentGifts: gifts, announcedGift: gifts[0].at } };
  const restored = parseBackup(JSON.stringify(buildBackup(data, now)));
  assert.equal(restored.ok, true);
  assert.deepEqual(restored.data.settings.parentGifts, gifts);
  assert.equal(backupSummary(restored.data, now).balance, 160);

  // Un don abîmé rend la sauvegarde invalide, sans rien toucher.
  for (const broken of [{ ...gifts[0], points: 0 }, { ...gifts[0], reason: 'autre' }, { ...gifts[1], week: undefined }]) {
    const file = buildBackup({ ...data, settings: { ...data.settings, parentGifts: [broken] } }, now);
    assert.deepEqual(parseBackup(JSON.stringify(file)), { ok: false, reason: 'invalid' });
  }
  // Une sauvegarde sans dons reste lisible.
  assert.equal(parseBackup(JSON.stringify(buildBackup({ ...data, settings: { firstLaunch: MONDAY } }, now))).ok, true);
});
