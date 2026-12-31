# Own booking page (replaces the Calendly box)

Visitor picks a time on `/book/` or `/contact`. The Cloudflare Worker (`worker/`)
asks the calendar script (`gateway/booking-gateway.gs`) for busy times, writes the
booking with a Google Meet link, and sends **one mail** from hello@ through Zoho:
message, Meet button, calendar invite, change or cancel link.

Rules (hours, length, notice, days ahead) are in `worker/rules.js`.
Tests: `npm test`.

## Set up once

1. **Calendar script** (signed in as hello@dhirennarola.com):
   <https://script.new>, name it "Dhiren Narola booking calendar", paste
   `gateway/booking-gateway.gs`, add the service **Google Calendar API**, run
   `setup` and allow access. Then Deploy > New deployment > Web app,
   Execute as **Me**, Who has access **Anyone**. Keep the web app URL.
2. **Three secrets** (in this folder; each command asks for the value):

       npx wrangler@4 secret put GATEWAY_URL --config wrangler.stage.jsonc
       npx wrangler@4 secret put BOOKING_KEY --config wrangler.stage.jsonc
       npx wrangler@4 secret put SMTP_PASS --config wrangler.stage.jsonc

   BOOKING_KEY is in the script's Project Settings > Script properties.
   SMTP_PASS is a Zoho **app password** for hello@ (Zoho Accounts > Security >
   App passwords).

Until the three secrets are set, the page says the calendar is not available.

## Going live

The live site is static (GitHub Pages). A second Worker, `dhirennarola-booking`
(`wrangler.booking.jsonc`), answers only `dhirennarola.com/api/*` in front of it.
Set its three secrets as above with `--config wrangler.booking.jsonc`, then
`npx wrangler@4 deploy --config wrangler.booking.jsonc`. Deploy it before the
page is merged, or the page says the calendar is not available.
