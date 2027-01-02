---
title: 'E-invoicing deadlines in 2027 that touch Odoo: UAE, Saudi Wave 25, Poland, Belgium'
metaTitle: 'E-Invoicing Deadlines 2027: UAE, Saudi, Poland, Belgium'
description: 'Verified 2027 e-invoicing dates for UAE, Saudi Arabia (ZATCA Wave 25), Poland (KSeF) and Belgium, with what to check in your Odoo system.'
publishDate: 2026-11-21
updatedDate: 2027-01-02
topic: 'Compliance'
readingTime: '5 min'
---

I checked each date below on an official government page on 21 November 2026. Where I could not confirm a date, I say so. Rules change, so check the source before you act.

**Where things stand on 2 January 2027:** the 1 January dates for large UAE businesses and for the last group in Poland have passed, so both rules now apply. The next date is ZATCA Wave 25 in Saudi Arabia, on 1 February 2027.

## UAE: large businesses since 1 January 2027, smaller ones from 1 July

The UAE Ministry of Finance runs a Peppol-based system. You must use an Accredited Service Provider (ASP). The dates:

- **Businesses with revenue of AED 50 million or more:** the ASP had to be appointed by **30 October 2026**, and the go-live date was **1 January 2027**. The Ministry's May 2026 change moved the appointment date from 31 July 2026. It did not move the go-live date.
- **Smaller businesses:** appoint an ASP by **31 March 2027** and go live on **1 July 2027**.
- **Government entities:** appoint by 31 March 2027 and go live on 1 October 2027.

Sources: the Ministry of Finance announcements of 29 September 2025 and 10 May 2026, and Ministerial Decision No. 66 of 2026 on mof.gov.ae.

If you are a large business and have no ASP yet, both dates have passed. Fix that first.

### How UAE e-invoicing works in Odoo

I checked this in Odoo's own documentation for versions 18, 19 and 20 on 2 January 2027:

- **The invoice format is in Odoo.** The module "United Arab Emirates - UBL PINT" creates the invoice file in PINT AE, the format the UAE asks for. It also adds the extra fields that format needs on customers, products, taxes and invoices.
- **Odoo is not an ASP in the UAE.** It says it is working on accreditation, but today it does not send to the Peppol network or the tax authority by itself. You need a contract with an ASP.
- **There is a ready connection to one ASP, ClearTax.** You install the "United Arab Emirates - ClearTax" module, enter the key ClearTax gives you and test the connection. The invoice then shows its delivery status and what the tax authority answered.
- **With another ASP, you need a custom connection.** Ask the ASP for its API documents and a test account before you sign, and plan time to build and test it.

On an older version, plan the upgrade together with the e-invoicing work. Smaller businesses have until 31 March to appoint the ASP, so choose it first: that choice decides how much there is to build.

Source: [Odoo documentation, United Arab Emirates](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/united_arab_emirates.html).

## Saudi Arabia: ZATCA Wave 25, by 1 February 2027

ZATCA announced Wave 25 on 24 July 2026. It covers taxpayers whose VAT-subject revenue went above SAR 187,500 in any of 2022, 2023, 2024 or 2025. They must integrate with Fatoora **no later than 1 February 2027**. ZATCA says it contacts the businesses directly.

ZATCA's rule is that later waves are told at least six months ahead. I found no wave after 25 on zatca.gov.sa, so I give no date for one. Source: ZATCA news page for Wave 25.

For how the integration works in practice, read my [ZATCA Phase 2 guide](/insights/zatca-phase-2-odoo-guide/). If ZATCA rejects an invoice, here is [what to do in Odoo](/insights/zatca-rejected-invoices-odoo/).

## Poland: KSeF is mandatory for everyone since 1 January 2027

Poland's KSeF started on 1 February 2026 for the largest taxpayers and on 1 April 2026 for most others. Since **1 January 2027** it applies to all remaining taxpayers, including the smallest ones (invoiced sales up to PLN 10,000 gross a month).

**Update, 24 December 2026:** the delay to KSeF fines is now law. The President signed the act on 16 December 2026, and it puts fines for KSeF errors back by one year, so they do not apply during 2027. The start date for using KSeF did not change, so this is not a reason to wait. Sources: [the President's announcement of 16 December](https://www.prezydent.pl/aktualnosci/wydarzenia/dwanascie-ustaw-z-podpisem-prezydenta-rp,134342) and gov.pl/web/finanse.

## Belgium: no 2027 date I can confirm

B2B e-invoicing through Peppol has been mandatory since 1 January 2026. The first three months were a tolerance period, and that is over. The official portal lists fines of EUR 1,500, 3,000 and 5,000 for repeat offences.

For e-reporting, the portal says only "2028" and that it is not yet in Belgian law. I found no official Belgian deadline in 2027, so I leave it out. Source: einvoice.belgium.be.

## What to do in Odoo

1. Write down which Odoo version and which localisation modules you run for each country.
2. Send a test invoice through your real setup, not only a demo one.
3. Check customer and tax data: tax numbers, Peppol IDs, units and tax codes.
4. If you are on version 17 or older, the work competes with an upgrade. Plan them together. The [Odoo 17 support article](/insights/odoo-17-support-ended-before-you-upgrade/) explains why.

If you want a quick view of what an upgrade means for your system, ask for the [one-page upgrade check](/services/upgrade-readiness/). It arrives by email in two working days.
