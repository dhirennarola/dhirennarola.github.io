import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { rules } from '../worker/rules.js';
import { freeSlots, times } from '../worker/slots.js';
import { sign, verify } from '../worker/token.js';
import { calendarFile, guestMail, headerText, mime } from '../worker/mail.js';
import { smtpSend } from '../worker/smtp.js';
import { createApi } from '../worker/api.js';
import { calendarGateway } from '../worker/calendar.js';

// Thursday 31 December 2026, 12:00 India time.
const NOW = Date.parse('2026-12-31T06:30:00Z');
const ist = (day, clock) => new Date(`${day}T${clock}:00+05:30`).toISOString();

test('offers the same hours as before, none on Sunday', () => {
  const slots = freeSlots(rules, [], NOW);
  assert.equal(slots[0], ist('2026-12-31', '14:00'));
  const thursday = slots.filter((s) => s < ist('2027-01-01', '00:00'));
  assert.equal(thursday.at(-1), ist('2026-12-31', '23:00'));
  assert.ok(slots.includes(ist('2027-01-02', '09:00')), 'Saturday starts at 9');
  assert.ok(!slots.some((s) => new Date(Date.parse(s) + 330 * 60000).getUTCDay() === 0), 'no Sunday');
  assert.ok(slots.at(-1) < ist('2027-01-21', '00:00'), '20 days ahead');
});

test('a busy time and the 15 free minutes after a call are respected', () => {
  const slots = freeSlots(rules, [[ist('2026-12-31', '15:00'), ist('2026-12-31', '15:30')]], NOW);
  assert.ok(!slots.includes(ist('2026-12-31', '15:00')));
  assert.ok(!slots.includes(ist('2026-12-31', '14:30')), 'would have no free time after it');
  assert.ok(slots.includes(ist('2026-12-31', '14:00')));
  assert.ok(slots.includes(ist('2026-12-31', '15:30')));
});

test('needs one hour of notice', () => {
  const slots = freeSlots(rules, [], Date.parse(ist('2026-12-31', '14:10')));
  assert.equal(slots[0], ist('2026-12-31', '15:30'));
});

test('a changed or made-up link is refused', async () => {
  const token = await sign('secret', 'abc123');
  assert.equal(await verify('secret', token), 'abc123');
  assert.equal(await verify('other', token), null);
  assert.equal(await verify('secret', token.slice(0, -2) + 'zz'), null);
  assert.equal(await verify('secret', 'nonsense'), null);
});

const booking = {
  id: 'ev1', uid: 'ev1@google.com', meet: 'https://meet.google.com/abc-defg-hij',
  ...times(rules, ist('2027-01-08', '20:30')),
  name: 'Asha Patel', email: 'asha@example.com', zone: 'Asia/Dubai', company: '', about: '', sequence: 0,
};
const unfold = (ics) => ics.replace(/\r\n /g, '');

test('the calendar file invites the guest and cancels the same event', () => {
  const invite = unfold(calendarFile({ method: 'REQUEST', booking, description: 'a, b\nc', host: rules.host, now: NOW }));
  assert.match(invite, /METHOD:REQUEST/);
  assert.match(invite, /UID:ev1@google\.com/);
  assert.match(invite, /DTSTART:20270108T150000Z/);
  assert.match(invite, /ATTENDEE;CN=Asha Patel;.*RSVP=TRUE:mailto:asha@example\.com/);
  assert.match(invite, /DESCRIPTION:a\\, b\\nc/);
  for (const line of calendarFile({ method: 'REQUEST', booking, description: 'x'.repeat(300), host: rules.host, now: NOW }).split('\r\n'))
    assert.ok(Buffer.byteLength(line) <= 75, line);
  const cancel = calendarFile({ method: 'CANCEL', booking: { ...booking, sequence: 1 }, description: '', host: rules.host, now: NOW });
  assert.match(cancel, /METHOD:CANCEL[\s\S]*SEQUENCE:1[\s\S]*STATUS:CANCELLED/);
});

test('the guest mail shows their own time and carries one invite', () => {
  const mail = guestMail({ kind: 'new', rules, booking, changeUrl: 'https://x/book/?change=1', now: NOW });
  assert.equal(mail.subject, 'Asha Patel and Dhiren Narola');
  assert.match(mail.text, /8 January 2027 at 7:00 pm/);
  assert.match(mail.html, /Join with Google Meet/);
  const raw = mime({ from: rules.host, to: booking, logo: 'aGk=', now: NOW, id: 'id1', ...mail });
  assert.match(raw, /Content-Type: text\/calendar; charset=UTF-8; method=REQUEST/);
  assert.match(raw, /Content-ID: <logo>/);
  assert.match(raw, /From: Dhiren Narola <hello@dhirennarola\.com>/);
  assert.ok(raw.split('\r\n').every((l) => l.length < 999));
});

test('a typed name cannot add mail headers', () => {
  assert.ok(!headerText('Bob\r\nBcc: x@y.com').includes('\n'));
  assert.match(headerText('Zoë Müller'), /^=\?UTF-8\?B\?/);
});

function fakeSocket(replies) {
  const sent = [];
  let i = 0;
  let push;
  const readable = new ReadableStream({ start(c) { push = () => c.enqueue(new TextEncoder().encode(replies[i++])); push(); } });
  const writable = new WritableStream({ write(chunk) { sent.push(new TextDecoder().decode(chunk)); if (i < replies.length) push(); } });
  return { socket: { readable, writable }, sent };
}
const okReplies = ['220 hi\r\n', '250-a\r\n250 b\r\n', '334 u\r\n', '334 p\r\n', '235 ok\r\n', '250 ok\r\n', '250 ok\r\n', '354 go\r\n', '250 sent\r\n', '221 bye\r\n'];

test('sends through the mail server and protects lines that start with a dot', async () => {
  const { socket, sent } = fakeSocket(okReplies);
  await smtpSend(socket, { user: 'u@x.com', pass: 'pw' }, 'u@x.com', 'g@y.com', 'Subject: a\r\n\r\n.dot\r\n');
  assert.ok(sent.includes('RCPT TO:<g@y.com>\r\n'));
  assert.ok(sent.some((s) => s.includes('\r\n..dot\r\n.\r\n')));
});

test('a refused password is an error that does not repeat the password', async () => {
  const { socket } = fakeSocket([...okReplies.slice(0, 4), '535 no\r\n']);
  await assert.rejects(
    smtpSend(socket, { user: 'u@x.com', pass: 'topsecret' }, 'u@x.com', 'g@y.com', 'x'),
    (e) => /password/.test(e.message) && !e.message.includes('topsecret') && !e.message.includes(btoa('topsecret'))
  );
});

// ---- the web service, with a calendar that lives in memory ----
function world({ mailFails = false } = {}) {
  const events = new Map();
  const mails = [];
  const calls = [];
  const calendar = async (action, data) => {
    calls.push(action);
    if (action === 'busy') return { busy: [...events.values()].map((e) => [e.start, e.end]) };
    if (action === 'create') {
      const e = { ...booking, ...data, id: `ev${events.size + 1}`, sequence: 0 };
      events.set(e.id, e);
      return e;
    }
    const e = events.get(data.id);
    if (!e) throw Object.assign(new Error('gone'), { code: 'gone' });
    if (action === 'get') return e;
    if (action === 'move') return Object.assign(e, { start: data.start, end: data.end, sequence: e.sequence + 1 });
    events.delete(data.id);
    return { ...e, sequence: e.sequence + 1 };
  };
  const handle = createApi({
    rules, calendar, secret: 'secret', logo: async () => 'aGk=', now: () => NOW, newId: () => 'id',
    send: async (to, raw) => {
      if (mailFails) throw new Error('down');
      mails.push({ to, raw });
    },
  });
  const call = async (method, path, body, origin = 'https://site.test') => {
    const response = await handle(
      new Request(`https://site.test${path}`, {
        method,
        headers: body ? { origin, 'content-type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined,
      })
    );
    return { status: response.status, data: await response.json() };
  };
  return { call, events, mails, calls };
}
const form = { start: ist('2027-01-08', '20:30'), name: 'Asha Patel', email: 'Asha@Example.com', zone: 'Asia/Dubai' };
const changeToken = (raw) => {
  const text = Buffer.from(raw.split('text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n')[1].split('\r\n--')[0], 'base64').toString();
  return text.match(/\?change=(\S+)/)[1];
};

test('book, move and cancel, one mail to the guest each time', async () => {
  const { call, events, mails } = world();
  const booked = await call('POST', '/api/book', form);
  assert.equal(booked.status, 200);
  assert.deepEqual(mails.map((m) => m.to), ['asha@example.com', 'hello@dhirennarola.com']);
  assert.equal((await call('POST', '/api/book', form)).data.error, 'taken');

  const change = changeToken(mails[0].raw);
  assert.equal((await call('GET', `/api/booking?change=${change}`)).data.name, 'Asha Patel');
  assert.equal((await call('POST', '/api/move', { change, start: ist('2027-01-08', '22:00') })).status, 200);
  assert.equal((await call('POST', '/api/cancel', { change })).data.cancelled, true);
  assert.equal(events.size, 0);
  assert.equal(mails.length, 6);
  assert.equal((await call('POST', '/api/cancel', { change })).data.error, 'gone');
});

test('refuses robots, other sites, bad input and times that are not offered', async () => {
  const { call, events } = world();
  assert.equal((await call('POST', '/api/book', { ...form, website: 'x' })).status, 400);
  assert.equal((await call('POST', '/api/book', form, 'https://evil.test')).status, 403);
  assert.equal((await call('POST', '/api/book', { ...form, email: 'no' })).data.error, 'email');
  assert.equal((await call('POST', '/api/book', { ...form, name: 'Win money http://x.y' })).data.error, 'name');
  assert.equal((await call('POST', '/api/book', { ...form, start: ist('2027-01-03', '15:00') })).data.error, 'taken');
  assert.equal((await call('POST', '/api/cancel', { change: 'ZXYx.abc' })).status, 404);
  assert.equal(events.size, 0);
});

test('if the mail cannot be sent, the time is given back', async () => {
  const { call, events, calls } = world({ mailFails: true });
  const answer = await call('POST', '/api/book', form);
  assert.equal(answer.data.error, 'mail');
  assert.equal(events.size, 0);
  assert.ok(calls.includes('remove'));
});

// ---- the Apps Script, run against a stand-in for Google ----
function gatewayWorld() {
  const store = [];
  let n = 0;
  const props = new Map([['BOOKING_KEY', 'k']]);
  const calendars = [{ id: 'primary' }, { id: 'other' }, { id: 'en.indian#holiday@group.v.calendar.google.com' }];
  const extraBusy = {}; // calendar id -> busy times
  const sends = [];
  const context = {
    console,
    Logger: { log() {} },
    Utilities: { getUuid: () => 'uuid' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k), setProperty: (k, v) => props.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) },
    Calendar: {
      CalendarList: { list: () => ({ items: calendars }) },
      Freebusy: {
        query: ({ timeMin, timeMax, items }) => ({
          calendars: Object.fromEntries(
            items.map(({ id }) => [
              id,
              { busy: id === 'primary' ? store.filter((e) => e.start.dateTime < timeMax && e.end.dateTime > timeMin).map((e) => ({ start: e.start.dateTime, end: e.end.dateTime })) : extraBusy[id] || [] },
            ])
          ),
        }),
      },
      Events: {
        insert: (body, _cal, opts) => {
          sends.push(opts?.sendUpdates);
          const event = { ...body, id: `e${++n}`, iCalUID: `e${n}@google.com`, created: new Date().toISOString(), status: 'confirmed', hangoutLink: 'https://meet.google.com/x' };
          store.push(event);
          return event;
        },
        get: (_cal, id) => store.find((e) => e.id === id) || assert.fail('missing'),
        patch: (change, _cal, id) => Object.assign(store.find((e) => e.id === id), change),
        remove: (_cal, id) => store.splice(store.findIndex((e) => e.id === id), 1),
        list: (_cal, o) => ({ items: store.filter((e) => o.privateExtendedProperty.every((f) => { const [k, v] = f.split('='); return e.extendedProperties?.private?.[k] === v; })) }),
      },
    },
  };
  vm.createContext(context);
  vm.runInContext(readFileSync(new URL('../gateway/booking-gateway.gs', import.meta.url), 'utf8'), context);
  const call = (action, data = {}, key = 'k') =>
    JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ key, action, ...data }) } }).t);
  return { call, store, sends, calendars, extraBusy };
}
const future = (hours) => {
  const start = new Date(Math.ceil(Date.now() / 3600000) * 3600000 + hours * 3600000).toISOString();
  return { ...times(rules, start), name: 'Asha', email: 'asha@example.com', zone: 'Asia/Dubai', company: '', about: '', title: rules.title };
};

test('the calendar script needs the key and never lets Google send mail', () => {
  const g = gatewayWorld();
  assert.equal(g.call('busy', { from: 'a', to: 'z' }, 'wrong').error, 'key');
  const made = g.call('create', future(48));
  assert.equal(made.uid, 'e1@google.com');
  assert.equal(g.store.length, 2, 'the call and its buffer');
  assert.ok(g.sends.every((s) => s === 'none' || s === undefined));
  assert.equal(g.call('create', future(48)).error, 'taken');
});

test('the calendar script limits bookings and moves or removes both entries', () => {
  const g = gatewayWorld();
  const first = g.call('create', future(48));
  g.call('create', future(72));
  assert.equal(g.call('create', future(96)).error, 'limit');
  assert.equal(g.call('move', { id: first.id, ...future(120) }).sequence, 1);
  assert.equal(g.call('remove', { id: first.id }).sequence, 2);
  assert.equal(g.store.length, 2);
  assert.equal(g.call('get', { id: 'e4' }).error, 'gone', 'a buffer is not a booking');
});

test('a calendar shared later counts at once, holidays do not', () => {
  const g = gatewayWorld();
  const range = { from: '2027-01-08T00:00:00Z', to: '2027-01-09T00:00:00Z' };
  g.extraBusy['en.indian#holiday@group.v.calendar.google.com'] = [{ start: range.from, end: range.to }];
  assert.equal(g.call('busy', range).busy.length, 0);
  g.calendars.push({ id: 'new-client' });
  g.extraBusy['new-client'] = [{ start: '2027-01-08T10:00:00Z', end: '2027-01-08T11:00:00Z' }];
  assert.equal(g.call('busy', range).busy.length, 1);
});

test('their title leads, the signature shows only the short site name', () => {
  const titled = { ...booking, topic: 'Odoo upgrade plan' };
  const mail = guestMail({ kind: 'new', rules, booking: titled, changeUrl: 'https://x/book/?change=1', now: NOW });
  assert.equal(mail.subject, 'Odoo upgrade plan: Asha Patel and Dhiren Narola');
  assert.match(unfold(mail.ics), /SUMMARY:Odoo upgrade plan: Asha Patel and Dhiren Narola/);
  assert.match(mail.html, /href="https:\/\/dhirennarola\.com\/\?utm_source=email&amp;utm_medium=email&amp;utm_campaign=booking"[^>]*>dhirennarola\.com</);
  assert.match(mail.text, /Best,\nDhiren Narola\nOdoo Architect and AI Engineer/);
  assert.ok(!mail.text.includes('utm_'));
});

test('a title with a web address is refused', async () => {
  const { call, events } = world();
  assert.equal((await call('POST', '/api/book', { ...form, topic: 'see www.spam.example' })).data.error, 'topic');
  assert.equal(events.size, 0);
});

test('new time and cancel mails stay in the first mail thread', async () => {
  const { call, mails } = world();
  await call('POST', '/api/book', form);
  const change = changeToken(mails[0].raw);
  await call('POST', '/api/move', { change, start: ist('2027-01-08', '22:00') });
  await call('POST', '/api/cancel', { change });
  const toGuest = mails.filter((m) => m.to === 'asha@example.com').map((m) => m.raw);
  const head = (raw, name) => raw.match(new RegExp(`^${name}: (.*)$`, 'm'))?.[1].trim();
  assert.equal(new Set(toGuest.map((r) => head(r, 'Subject'))).size, 1);
  assert.equal(new Set(toGuest.map((r) => head(r, 'Message-ID'))).size, 3);
  assert.equal(head(toGuest[1], 'In-Reply-To'), head(toGuest[0], 'Message-ID'));
  assert.equal(head(toGuest[2], 'References'), head(toGuest[0], 'Message-ID'));
});

test('a dropped read is asked once more, a booking never is', async () => {
  let calls = 0;
  const flaky = async () => {
    calls += 1;
    if (calls === 1) throw new Error('network');
    return Response.json({ busy: [] });
  };
  assert.deepEqual(await calendarGateway('u', 'k', flaky)('busy', {}), { busy: [] });
  calls = 0;
  await assert.rejects(calendarGateway('u', 'k', flaky)('create', {}), /network/);
  assert.equal(calls, 1);
});
