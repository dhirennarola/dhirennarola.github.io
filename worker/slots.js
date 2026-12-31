const MINUTE = 60_000;
const DAY = 86_400_000;

const minutesOf = (clock) => {
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + m;
};

/** First and last moment a booking can touch, for the busy-time question. */
export const window_ = (rules, now) => ({
  from: new Date(now).toISOString(),
  to: new Date(now + (rules.daysAhead + 2) * DAY).toISOString(),
});

/** Free start times as ISO strings. `busy` is a list of [startIso, endIso]. */
export function freeSlots(rules, busy, now) {
  const taken = busy.map(([a, b]) => [Date.parse(a), Date.parse(b)]);
  const offset = rules.istOffset * MINUTE;
  const today = Math.floor((now + offset) / DAY);
  const earliest = now + rules.noticeMinutes * MINUTE;
  const needed = (rules.minutes + rules.bufferAfter) * MINUTE;
  const slots = [];
  for (let day = today; day <= today + rules.daysAhead; day++) {
    const hours = rules.hours[new Date(day * DAY).getUTCDay()];
    if (!hours) continue;
    const [open, close] = hours.map(minutesOf);
    for (let m = open; m + rules.minutes <= close; m += rules.step) {
      const start = day * DAY - offset + m * MINUTE;
      if (start < earliest) continue;
      if (taken.some(([a, b]) => start < b && start + needed > a)) continue;
      slots.push(new Date(start).toISOString());
    }
  }
  return slots;
}

/** The end of the call and of the free time after it. */
export function times(rules, startIso) {
  const start = Date.parse(startIso);
  const end = start + rules.minutes * MINUTE;
  return {
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    bufferEnd: new Date(end + rules.bufferAfter * MINUTE).toISOString(),
  };
}
