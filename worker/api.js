// The booking web service. Calendar, mail and clock are passed in, so every
// part can be tested without the real ones.
import { freeSlots, times, window_ } from './slots.js';
import { guestMail, ownerMail, mime } from './mail.js';
import { sign, verify } from './token.js';

class Refused extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

const clean = (value, max) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max) : '';

const zoneName = (value) => {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: value });
    return typeof value === 'string' && value ? value : 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
};

export function guest(input) {
  const name = clean(input.name, 80).replace(/\s+/g, ' ');
  const email = clean(input.email, 120).toLowerCase();
  // A name that is a web address is how spam reaches other people's inboxes.
  if (!name || /https?:|www\.|\//i.test(name)) throw new Refused(400, 'name');
  if (!EMAIL.test(email)) throw new Refused(400, 'email');
  const topic = clean(input.topic, 80).replace(/\s+/g, ' ');
  if (/https?:|www\./i.test(topic)) throw new Refused(400, 'topic');
  return {
    topic,
    name,
    email,
    zone: zoneName(input.zone),
    company: clean(input.company, 200),
    about: clean(input.about, 1000),
    source: clean(input.source, 200),
  };
}

export function createApi({ rules, calendar, send, secret, logo, now = Date.now, newId = () => crypto.randomUUID() }) {
  const slots = async () => {
    const at = now();
    const { busy } = await calendar('busy', window_(rules, at));
    return freeSlots(rules, busy, at);
  };

  const freeStart = async (start) => {
    const iso = new Date(Date.parse(start) || 0).toISOString();
    if (!(await slots()).includes(iso)) throw new Refused(409, 'taken');
    return times(rules, iso);
  };

  const mail = async (kind, booking, changeUrl) => {
    const at = now();
    const host = { name: rules.host.name, email: rules.host.email };
    const one = async (to, content, replyTo) =>
      send(
        to.email,
        mime({ from: host, to, replyTo, logo: await logo(), now: at, id: newId(), ...content })
      );
    await one(
      { name: booking.name, email: booking.email },
      guestMail({ kind, rules, booking, changeUrl, now: at })
    );
    // The note to Dhiren must not undo a booking the guest already has.
    try {
      await one(host, ownerMail({ kind, rules, booking }), {
        name: booking.name,
        email: booking.email,
      });
    } catch (error) {
      console.error('Note to the host was not sent:', error.message);
    }
  };

  const changeLink = async (origin, id) => `${origin}/book/?change=${await sign(secret, id)}`;

  const bookingFor = async (token) => {
    const id = await verify(secret, token);
    if (!id) throw new Refused(404, 'link');
    return calendar('get', { id });
  };

  const routes = {
    'GET /api/slots': async () => json({ minutes: rules.minutes, slots: await slots() }),

    'GET /api/booking': async (url) => {
      const b = await bookingFor(url.searchParams.get('change'));
      return json({ name: b.name, start: b.start, zone: b.zone });
    },

    'POST /api/book': async (url, body) => {
      // A hidden field that only programs fill in.
      if (body.website) throw new Refused(400, 'bot');
      const who = guest(body);
      const slot = await freeStart(body.start);
      const booking = await calendar('create', { ...slot, ...who, title: rules.title });
      try {
        await mail('new', booking, await changeLink(url.origin, booking.id));
      } catch (error) {
        // No mail means the guest would not know: give the time back.
        console.error('Booking mail failed:', error.message);
        await calendar('remove', { id: booking.id });
        throw new Refused(502, 'mail');
      }
      return json({ start: booking.start, zone: booking.zone, email: booking.email });
    },

    'POST /api/move': async (url, body) => {
      const current = await bookingFor(body.change);
      const slot = await freeStart(body.start);
      const booking = await calendar('move', { ...slot, id: current.id });
      await mail('moved', booking, await changeLink(url.origin, booking.id));
      return json({ start: booking.start, zone: booking.zone, email: booking.email });
    },

    'POST /api/cancel': async (url, body) => {
      const current = await bookingFor(body.change);
      const booking = await calendar('remove', { id: current.id });
      await mail('cancelled', booking, '');
      return json({ cancelled: true, email: booking.email });
    },
  };

  return async function handle(request) {
    const url = new URL(request.url);
    const route = routes[`${request.method} ${url.pathname}`];
    if (!route) return json({ error: 'not-found' }, 404);
    try {
      let body = {};
      if (request.method === 'POST') {
        // Only our own page may book: other sites cannot send this.
        if (request.headers.get('origin') !== url.origin) throw new Refused(403, 'origin');
        if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Refused(415, 'type');
        const text = await request.text();
        if (text.length > 5000) throw new Refused(413, 'size');
        try {
          body = JSON.parse(text) || {};
        } catch {
          throw new Refused(400, 'json');
        }
      }
      return await route(url, body);
    } catch (error) {
      if (error instanceof Refused) return json({ error: error.code }, error.status);
      // Known answers from the calendar.
      if (['taken', 'limit', 'gone'].includes(error.code))
        return json({ error: error.code }, error.code === 'gone' ? 404 : 409);
      console.error(error.message);
      return json({ error: 'down' }, 502);
    }
  };
}
