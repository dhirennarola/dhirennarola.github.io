// Builds the mails: one mail that carries the message and the calendar invite.
const enc = new TextEncoder();

export const escapeHtml = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

/** One line only: a typed name can never add a mail header. */
const oneLine = (s) => String(s).replace(/[\r\n\t]+/g, ' ').trim();

const base64 = (bytes) => {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
const wrapped = (b64) => b64.replace(/.{76}/g, '$&\r\n');
const body64 = (text) => wrapped(base64(enc.encode(text)));

/** Header text with letters outside plain English is encoded. */
export const headerText = (s) => {
  const line = oneLine(s);
  if (/^[\x20-\x7e]*$/.test(line)) return line;
  const words = [];
  let part = '';
  for (const ch of line) {
    if (enc.encode(part + ch).length > 42) {
      words.push(part);
      part = '';
    }
    part += ch;
  }
  words.push(part);
  return words.map((w) => `=?UTF-8?B?${base64(enc.encode(w))}?=`).join('\r\n ');
};

const address = (name, email) =>
  `${headerText(name).replace(/[<>",]/g, '')} <${oneLine(email)}>`;

/** "Fri, 8 January 2027, 8:30 pm" in the given time zone. */
export const when = (iso, zone) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso));

const icsDate = (iso) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
const icsText = (s) =>
  String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsParam = (s) => oneLine(s).replace(/[";:,]/g, ' ');

/** Calendar lines may not be longer than 75 bytes. */
const fold = (line) => {
  let out = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) {
      out += '\r\n ';
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
};

/** Their own title first, if they gave one; the two names last. */
export const meetingName = (booking, host) =>
  `${booking.topic ? `${booking.topic}: ` : ''}${booking.name} and ${host.name}`;

export function calendarFile({ method, booking, description, host, now }) {
  const cancelled = method === 'CANCEL';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//dhirennarola.com//Booking//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${booking.uid}`,
    `SEQUENCE:${booking.sequence}`,
    `DTSTAMP:${icsDate(new Date(now).toISOString())}`,
    `DTSTART:${icsDate(booking.start)}`,
    `DTEND:${icsDate(booking.end)}`,
    `SUMMARY:${icsText(meetingName(booking, host))}`,
    `DESCRIPTION:${icsText(description)}`,
    `LOCATION:${icsText(booking.meet)}`,
    `URL:${booking.meet}`,
    `ORGANIZER;CN=${icsParam(host.name)}:mailto:${host.email}`,
    `ATTENDEE;CN=${icsParam(booking.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${booking.email}`,
    `STATUS:${cancelled ? 'CANCELLED' : 'CONFIRMED'}`,
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}

const words = {
  new: { heading: 'Your call is booked', method: 'REQUEST' },
  moved: { heading: 'Your call has a new time', method: 'REQUEST' },
  cancelled: { heading: 'Your call is cancelled', method: 'CANCEL' },
};

const tagged = (rules, path = '/') =>
  `${rules.site}${path}?utm_source=email&utm_medium=email&utm_campaign=booking`;

function signature(rules) {
  const link = 'color:#1e63d6;text-decoration:none';
  return `<p style="margin:26px 0 0;font-size:14px;line-height:1.6;color:#1f2d40">Best,<br>
<strong style="color:#0e1b2e">${escapeHtml(rules.host.name)}</strong><br>
<span style="color:#56667c">Odoo Architect and AI Engineer</span><br>
<a href="${escapeHtml(tagged(rules))}" style="${link}">dhirennarola.com</a> &nbsp;·&nbsp; <a href="mailto:${rules.host.email}" style="${link}">${rules.host.email}</a></p>`;
}

function page(rules, heading, inner) {
  return `<!doctype html><html lang="en"><body style="margin:0;background:#f2f5f8;font-family:Inter,Segoe UI,Arial,sans-serif;color:#1f2d40">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5f8"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e0e6ed;border-radius:8px">
<tr><td style="padding:22px 28px;border-bottom:3px solid #2f7df6">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td><img src="cid:logo" width="44" height="44" alt="${escapeHtml(rules.host.name)}" style="display:block;border:0;border-radius:8px"></td>
<td style="padding-left:12px;font-size:16px;font-weight:700;color:#0e1b2e">${escapeHtml(rules.host.name)}<br><span style="font-size:13px;font-weight:400;color:#56667c">Odoo Architect and AI Engineer</span></td>
</tr></table></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0e1b2e">${escapeHtml(heading)}</h1>
${inner}
</td></tr>
</table></td></tr></table></body></html>`;
}

/** Subject, text, html and calendar file for the person who booked. */
export function guestMail({ kind, rules, booking, changeUrl, now }) {
  const w = words[kind];
  const at = `${when(booking.start, booking.zone)} (${booking.zone.replace(/_/g, ' ')})`;
  const gone = kind === 'cancelled';
  const name = meetingName(booking, rules.host);
  const description = gone
    ? 'This call is cancelled.'
    : `Google Meet: ${booking.meet}\nChange or cancel: ${changeUrl}`;
  const first = booking.name.split(/\s+/)[0];
  const intro = gone
    ? `Hi ${first}, the call below will not take place.`
    : `Hi ${first}, here are the details. The calendar invite is in this mail.`;

  const text = [
    w.heading,
    '',
    intro,
    '',
    name,
    rules.title,
    at,
    ...(gone
      ? ['', 'Book another time: dhirennarola.com/book']
      : ['', `Join with Google Meet: ${booking.meet}`, `Change or cancel: ${changeUrl}`]),
    '',
    'Best,',
    rules.host.name,
    'Odoo Architect and AI Engineer',
    `dhirennarola.com · ${rules.host.email}`,
  ].join('\n');

  const button = (href, label) =>
    `<p style="margin:22px 0"><a href="${escapeHtml(href)}" style="background:#1e63d6;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:6px;display:inline-block">${label}</a></p>`;

  const html = page(
    rules,
    w.heading,
    `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${escapeHtml(intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5f8;border-radius:6px"><tr><td style="padding:14px 16px;font-size:15px;line-height:1.6">
<strong style="color:#0e1b2e">${escapeHtml(name)}</strong><br>${escapeHtml(rules.title)}<br>${gone ? `<s>${escapeHtml(at)}</s>` : escapeHtml(at)}
</td></tr></table>
${
  gone
    ? button(tagged(rules, '/book/'), 'Book another time')
    : `${button(booking.meet, 'Join with Google Meet')}
<p style="margin:0;font-size:13px;color:#56667c">Link: <a href="${escapeHtml(booking.meet)}" style="color:#1e63d6">${escapeHtml(booking.meet)}</a></p>
<p style="margin:12px 0 0;font-size:13px;color:#56667c">Need another time? <a href="${escapeHtml(changeUrl)}" style="color:#1e63d6">Change or cancel</a></p>`
}
${signature(rules)}`
  );

  // Booked, moved and cancelled stay in one mail thread: the same subject,
  // and each later mail points back to the first one.
  const thread = `booking-${booking.id}`;

  return {
    subject: name,
    ...(kind === 'new' ? { messageId: thread } : { messageId: `${thread}-${booking.sequence}`, inReplyTo: thread }),
    text,
    html,
    method: w.method,
    ics: calendarFile({ method: w.method, booking, description, host: rules.host, now }),
  };
}

/** The note to Dhiren. Same subject shape as Calendly's, so inbox checks keep working. */
export function ownerMail({ kind, rules, booking }) {
  const zone = 'Asia/Kolkata';
  const label = { new: 'New Event', moved: 'Updated', cancelled: 'Canceled' }[kind];
  const lines = [
    `Invitee: ${booking.name}`,
    `Meeting title: ${booking.topic || '-'}`,
    `Invitee email: ${booking.email}`,
    `Time (India): ${when(booking.start, zone)}`,
    `Their time: ${when(booking.start, booking.zone)} (${booking.zone})`,
    `Company: ${booking.company || '-'}`,
    `About: ${booking.about || '-'}`,
    `Came from: ${booking.source || '-'}`,
    ...(kind === 'cancelled' ? [] : [`Google Meet: ${booking.meet}`]),
  ];
  return {
    subject: `${label}: ${booking.name} - ${when(booking.start, zone)} - ${rules.title}`,
    text: lines.join('\n'),
    html: page(
      rules,
      `${label}: ${booking.name}`,
      lines
        .map((l) => `<p style="margin:0 0 8px;font-size:14px;white-space:pre-wrap">${escapeHtml(l)}</p>`)
        .join('')
    ),
  };
}

/** The whole mail as it goes to the mail server. `logo` is base64 PNG. */
export function mime({ from, to, replyTo, subject, text, html, method, ics, logo, now, id, messageId, inReplyTo }) {
  const part = (type, content, extra = []) =>
    [`Content-Type: ${type}`, 'Content-Transfer-Encoding: base64', ...extra, '', content].join('\r\n');
  const multi = (kind, boundary, parts, params = '') =>
    [
      `Content-Type: multipart/${kind}; boundary="${boundary}"${params}`,
      '',
      ...parts.flatMap((p) => [`--${boundary}`, p]),
      `--${boundary}--`,
    ].join('\r\n');

  const related = multi(
    'related',
    `rel-${id}`,
    [
      part('text/html; charset=UTF-8', body64(html)),
      part('image/png', wrapped(logo), [
        'Content-ID: <logo>',
        'Content-Disposition: inline; filename="logo.png"',
      ]),
    ],
    '; type="text/html"'
  );
  const alternative = multi('alternative', `alt-${id}`, [
    part('text/plain; charset=UTF-8', body64(text)),
    related,
    // The part that makes Gmail and Outlook show the invite with Yes and No.
    ...(ics ? [part(`text/calendar; charset=UTF-8; method=${method}`, body64(ics))] : []),
  ]);
  const content = ics
    ? multi('mixed', `mix-${id}`, [
        alternative,
        part('application/ics; name="invite.ics"', body64(ics), [
          'Content-Disposition: attachment; filename="invite.ics"',
        ]),
      ])
    : alternative;

  return [
    `From: ${address(from.name, from.email)}`,
    `To: ${address(to.name, to.email)}`,
    ...(replyTo ? [`Reply-To: ${address(replyTo.name, replyTo.email)}`] : []),
    `Subject: ${headerText(subject)}`,
    `Date: ${new Date(now).toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${messageId || id}@dhirennarola.com>`,
    ...(inReplyTo ? [`In-Reply-To: <${inReplyTo}@dhirennarola.com>`, `References: <${inReplyTo}@dhirennarola.com>`] : []),
    'MIME-Version: 1.0',
    content,
    '',
  ].join('\r\n');
}
