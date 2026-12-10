(function (root) {
  'use strict';
  const validMonth = month => typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month >= '2000-01';
  const today = (now = Date.now()) => new Date(now + 8 * 3600000).toISOString().slice(0, 10);
  function nextMonth(month) {
    const [year, number] = month.split('-').map(Number);
    return number === 12 ? (year + 1) + '-01' : year + '-' + String(number + 1).padStart(2, '0');
  }
  function dueDate(month, day) {
    const [year, number] = month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, number, 0)).getUTCDate();
    return month + '-' + String(Math.min(day, lastDay)).padStart(2, '0');
  }
  function resume(subscription, date = today()) {
    const followingMonth = nextMonth(date.slice(0, 7));
    const previous = subscription.nextMonth || subscription.startMonth;
    return { ...subscription, status: 'active', resumedOn: date, nextMonth: previous > followingMonth ? previous : followingMonth };
  }
  const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    validMonth(date.slice(0, 7)) && Number(date.slice(8)) >= 1 && date === dueDate(date.slice(0, 7), Number(date.slice(8)));
  function valid(subscription) {
    return !!subscription && Number.isSafeInteger(subscription.id) && subscription.id > 0 &&
      typeof subscription.name === 'string' && subscription.name.trim().length > 0 && subscription.name.length <= 80 &&
      Number.isFinite(subscription.amount) && subscription.amount > 0 && Number.isSafeInteger(Math.round(subscription.amount * 100)) && Math.round(subscription.amount * 100) > 0 &&
      typeof subscription.largeCat === 'string' && !!subscription.largeCat && typeof subscription.smallCat === 'string' && !!subscription.smallCat &&
      Number.isInteger(subscription.day) && subscription.day >= 1 && subscription.day <= 31 &&
      validMonth(subscription.startMonth) &&
      (subscription.nextMonth === undefined || validMonth(subscription.nextMonth) && subscription.nextMonth >= subscription.startMonth) &&
      (subscription.resumedOn === undefined || validDate(subscription.resumedOn)) &&
      ['active', 'paused', 'cancelled'].includes(subscription.status) &&
      (subscription.note === undefined || typeof subscription.note === 'string' && subscription.note.length <= 500);
  }
  const validState = value => !!value && Number.isSafeInteger(value.id) && value.id > 0 && validMonth(value.nextMonth) &&
    (value.resumedOn === undefined || validDate(value.resumedOn));
  function billingMonth(subscription, state) {
    const start = subscription.nextMonth || subscription.startMonth;
    return validState(state) && state.nextMonth > start ? state.nextMonth : start;
  }
  function stamp(groups, now = Date.now()) {
    let clock = BigInt(now);
    for (const entries of groups) for (const entry of Object.values(entries)) {
      const time = BigInt(entry.stamp.split('-')[0]);
      if (time >= clock) clock = time + 1n;
    }
    return String(clock).padStart(16, '0') + '-' + crypto.randomUUID();
  }
  async function chargeId(id, period) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('spendex-subscription:' + id + ':' + period)));
    // Reserved numeric range keeps old event handlers and exports compatible.
    let number = 0;
    for (const byte of hash.slice(0, 6)) number = number * 256 + byte;
    return 4000000000000000 + number;
  }
  async function generate(entries, date = today(), now = Date.now()) {
    const result = { ...entries };
    let version, changed = false, generated = 0;
    const write = (key, value) => { version ||= stamp([entries], now); result[key] = { value, stamp: version }; changed = true; };
    function issueCharge(subscription, id, chargedOn) {
      const key = 'record:' + id;
      if (key in result) {
        // A tombstone counts as an issued charge.
        if (result[key].value?.subscriptionId !== undefined && result[key].value.subscriptionId !== subscription.id) {
          throw new Error('Subscription charge ID collision');
        }
        return;
      }
      write(key, { id, date: chargedOn, dateStr: chargedOn, type: '支出',
        largeCat: subscription.largeCat, smallCat: subscription.smallCat, amount: subscription.amount,
        note: subscription.name + ' · 订阅扣费' + (subscription.note ? ' · ' + subscription.note : ''),
        ignored: false, pending: true, subscriptionId: subscription.id, subscriptionMonth: chargedOn.slice(0, 7) });
      generated++;
    }
    for (const [key, entry] of Object.entries(entries)) {
      if (!key.startsWith('subscription:') || !valid(entry.value)) continue;
      if (generated >= 120) break;
      const subscription = entry.value;
      const stateKey = 'subscription-state:' + subscription.id;
      const state = entries[stateKey]?.value;
      const resumedOn = subscription.resumedOn;
      let settledResume = state?.resumedOn;
      if (resumedOn && resumedOn <= date && (!settledResume || settledResume < resumedOn)) {
        const resumeMonth = resumedOn.slice(0, 7);
        const regular = result['record:' + await chargeId(subscription.id, resumeMonth)];
        // The scheduled bill already covers this payment if it was issued that day.
        if (!regular || (regular.value?.date ?? dueDate(resumeMonth, subscription.day)) !== resumedOn) {
          issueCharge(subscription, await chargeId(subscription.id, resumedOn), resumedOn);
        }
        settledResume = resumedOn;
      }
      let month = billingMonth(subscription, state);
      const initial = month;
      // Catch up in bounded batches if the account has been unused for a long time.
      while (subscription.status === 'active' && generated < 120 && dueDate(month, subscription.day) <= date) {
        issueCharge(subscription, await chargeId(subscription.id, month), dueDate(month, subscription.day));
        month = nextMonth(month);
      }
      // Keep server progress separate, so a newer cursor never overwrites a
      // person's concurrent price edit, pause or cancellation.
      if (month !== initial || settledResume !== state?.resumedOn) {
        write(stateKey, { id: subscription.id, nextMonth: month, ...(settledResume ? { resumedOn: settledResume } : {}) });
      }
    }
    return { entries: result, changed, generated };
  }
  function preserveSettings(incoming, stored, now = Date.now()) {
    let result = incoming, version;
    // Older PWA versions tombstone unknown entry types. Cancelling a subscription
    // is explicit status metadata; legacy tombstones must not erase its schedule.
    for (const [key, entry] of Object.entries(stored)) {
      const settings = key.startsWith('subscription:') && valid(entry.value);
      const state = key.startsWith('subscription-state:') && validState(entry.value);
      if (!settings && !state) continue;
      if (settings && incoming[key]?.value) continue;
      if (state && JSON.stringify(incoming[key]?.value) === JSON.stringify(entry.value)) continue;
      if (result === incoming) result = { ...incoming };
      version ||= stamp([stored, incoming], now);
      result[key] = { value: entry.value, stamp: version };
    }
    return { entries: result, changed: result !== incoming };
  }
  root.SpendexSubscriptions = { validMonth, today, nextMonth, dueDate, resume, valid, validState, billingMonth, stamp, chargeId, generate, preserveSettings };
})(globalThis);
