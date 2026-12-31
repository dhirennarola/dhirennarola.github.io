// Cloudflare Worker: answers /api/*, everything else is the static site.
import { connect } from 'cloudflare:sockets';
import { rules } from './rules.js';
import { createApi } from './api.js';
import { smtpSend } from './smtp.js';
import { calendarGateway } from './calendar.js';

let logoCache;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (!env.GATEWAY_URL || !env.BOOKING_KEY || !env.SMTP_PASS) {
      return new Response(JSON.stringify({ error: 'setup' }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      });
    }

    const port = Number(env.SMTP_PORT);
    const logo = async () => {
      if (!logoCache) {
        const address = new URL('/assets/email-logo.png', url.origin);
        const file = env.ASSETS ? await env.ASSETS.fetch(address) : await fetch(address);
        if (!file.ok) throw new Error('Logo file is missing');
        logoCache = btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())));
      }
      return logoCache;
    };

    const handle = createApi({
      rules,
      calendar: calendarGateway(env.GATEWAY_URL, env.BOOKING_KEY),
      secret: env.BOOKING_KEY,
      logo,
      send: (to, raw) =>
        smtpSend(
          connect(
            { hostname: env.SMTP_HOST, port },
            // Port 465 is encrypted from the start. Other ports are only for local tests.
            { secureTransport: port === 465 ? 'on' : 'off' }
          ),
          { user: env.SMTP_USER, pass: env.SMTP_PASS },
          env.SMTP_USER,
          to,
          raw
        ),
    });
    return handle(request);
  },
};
