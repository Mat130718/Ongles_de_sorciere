// Ongles de sorcière - Offrir des points (espace parent, US-031, DEC-140 à DEC-144).
// Deux usages : offrir un bonus (boutons 5, 10, 20, 50 ou montant libre jusqu'à 120, motif
// « bravo » ou « surprise »), et compenser une semaine fermée toute seule, comptée comme si elle
// avait été parfaite. Un don s'annule jusqu'au 4 h qui suit, puis il est définitif. La sorcière
// l'annonce à l'enfant à sa prochaine ouverture. Ni la série ni le calendrier ne changent.

import { addDays } from '../calendar.js';
import * as data from '../data.js';
import { BONUS_REASONS, GIFT_AMOUNTS, GIFT_MAX } from '../rules.js';
import { dayLabel, PARENT_TEXTS } from '../texts.js';
import { bigButton, element, linkButton, openSheet, parentHeader, smallButton } from '../ui.js';

export function render(container, navigate) {
  const texts = PARENT_TEXTS.gifts;
  const now = new Date();
  parentHeader(container, navigate, texts.title);
  container.append(bonusCard(container, navigate), weekCard(container, navigate, now));
  const cancellable = cancellableCard(container, navigate, now);
  if (cancellable) container.append(cancellable);
}

// --- Offrir un bonus ---

function bonusCard(container, navigate) {
  const texts = PARENT_TEXTS.gifts;
  let points = null;
  let reason = null;

  const card = element('div', 'card');
  const amounts = element('div', 'row-actions');
  const amountButtons = GIFT_AMOUNTS.map((value) => {
    const button = smallButton(`+${value}`, () => { points = value; other.value = ''; refresh(); });
    button.dataset.value = String(value);
    return button;
  });
  amounts.append(...amountButtons);

  const other = element('input', 'amount-input');
  other.type = 'number';
  other.inputMode = 'numeric';
  other.min = '1';
  other.max = String(GIFT_MAX);
  other.step = '1';
  other.setAttribute('aria-label', texts.other);
  other.placeholder = texts.other;
  other.addEventListener('input', () => {
    const value = Number(other.value);
    points = Number.isInteger(value) && value >= 1 && value <= GIFT_MAX ? value : null;
    refresh();
  });

  const reasons = element('div', 'row-actions');
  const reasonButtons = BONUS_REASONS.map((name) => {
    const button = smallButton(texts.reasons[name], () => { reason = name; refresh(); });
    button.dataset.reason = name;
    return button;
  });
  reasons.append(...reasonButtons);
  const reasonHint = element('p', 'quiet');

  const preview = element('p', 'strong-line');
  const offer = bigButton(texts.chooseAmount, () => {
    if (points && reason) confirmGift(container, navigate, points, () => data.offerBonus(points, reason, new Date()));
  });

  function refresh() {
    amountButtons.forEach((button) => button.classList.toggle('strong', Number(button.dataset.value) === points && other.value === ''));
    reasonButtons.forEach((button) => button.classList.toggle('strong', button.dataset.reason === reason));
    reasonHint.textContent = reason ? texts.reasonHints[reason] : '';
    preview.textContent = points ? texts.newBalance(data.history(new Date()).balance + points) : '';
    const ready = Boolean(points && reason);
    offer.disabled = !ready;
    offer.textContent = ready ? texts.offer(points) : texts.chooseAmount;
  }

  card.append(
    element('h2', null, texts.bonusTitle),
    element('p', null, texts.amount), amounts, other, element('p', 'quiet', texts.otherHint(GIFT_MAX)),
    element('p', null, texts.reason), reasons, reasonHint,
    preview, offer,
  );
  refresh();
  return card;
}

// --- Compenser une semaine ---

function weekCard(container, navigate, now) {
  const texts = PARENT_TEXTS.gifts;
  const card = element('div', 'card');
  card.append(element('h2', null, texts.weekTitle), element('p', 'quiet', texts.weekHint));
  const list = data.weeksToCompensateList(now);
  if (!list.length) {
    card.append(element('p', null, texts.noWeek));
    return card;
  }
  for (const week of list) {
    const row = element('div', 'review-row single');
    const body = element('div');
    body.append(
      element('strong', null, texts.weekName(dayLabel(week.monday), dayLabel(addDays(week.monday, 6)))),
      element('span', 'quiet', texts.evenings(week.emptyDates.length, week.evenings)),
      element('span', 'quiet', texts.honesty(week.honesty)),
      element('span', 'quiet', texts.perfect(week.perfect)),
    );
    const actions = element('div', 'row-actions');
    actions.append(smallButton(texts.compensate(week.total), () =>
      confirmGift(container, navigate, week.total, () => data.compensateWeek(week.monday, new Date())), { strong: true }));
    body.append(actions);
    row.append(body);
    card.append(row);
  }
  return card;
}

// --- Confirmation, puis enregistrement ---

function confirmGift(container, navigate, points, save) {
  const texts = PARENT_TEXTS.gifts;
  const balance = data.history(new Date()).balance + points;
  const closeSheet = openSheet(container, [
    element('p', null, texts.confirmText(points, balance)),
    bigButton(texts.confirm, async () => {
      closeSheet();
      await save();
      openSheet(container, [
        element('p', null, texts.doneText),
        bigButton(texts.ok, () => navigate('gifts')),
      ], { title: texts.doneTitle });
    }),
    linkButton(PARENT_TEXTS.cancel, () => closeSheet()),
  ], { title: texts.confirmTitle });
}

// --- Dons encore annulables ---

function cancellableCard(container, navigate, now) {
  const texts = PARENT_TEXTS.gifts;
  const gifts = data.cancellableGifts(now);
  if (!gifts.length) return null;
  const card = element('div', 'card');
  card.append(element('h2', null, texts.cancellableTitle));
  for (const gift of gifts) {
    const row = element('div', 'review-row single');
    const body = element('div');
    const actions = element('div', 'row-actions');
    actions.append(smallButton(texts.cancel, () => {
      const closeSheet = openSheet(container, [
        element('p', null, texts.cancelText),
        bigButton(texts.cancelConfirm, async () => {
          closeSheet();
          await data.cancelGift(gift.at, new Date());
          navigate('gifts');
        }),
        linkButton(texts.keep, () => closeSheet()),
      ], { title: texts.cancelTitle });
    }));
    body.append(element('strong', null, texts.cancellableLine(gift.points, texts.reasonNames[gift.reason])), actions);
    row.append(body);
    card.append(row);
  }
  return card;
}
