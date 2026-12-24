---
title: 'A full ERP for an FMCG exporter: Odoo 20 with compliance built in'
metaTitle: 'FMCG Export ERP on Odoo 20 — Case Study'
metaDescription: 'A live Odoo 20 ERP for a Malaysian FMCG exporter: sales, purchase, stock and accounting, with legal, documentation and accounting compliance.'
clientLabel: 'FMCG trading & export company'
industry: 'Trading & Export'
country: 'Malaysia'
odooVersion: 'Odoo 20'
role: 'Solution Architect & Developer'
status: 'Live in production'
summary: 'A full Odoo 20 ERP for a Malaysian company that buys consumer goods locally and exports them. Sales, purchase, stock and accounting run in one live system, with the company’s accounting, legal and documentation compliance built in.'
featured: false
order: 7
published: '2026-12-06'
heroKpis:
  - { value: 'One ERP', label: 'for sales, purchase, stock and accounts' }
  - { value: 'Every version', label: 'of a proforma kept', basis: 'saved as its own PDF' }
  - { value: 'Odoo 20', label: 'Community edition' }
story:
  problem: 'An export business has to keep its books, legal papers and shipping documents right, in two currencies.'
  impact: '<strong>Quotation to accounts in one ERP</strong> · compliance built in · proforma versions kept.'
workflow:
  title: 'From quotation to statement'
  steps:
    - { who: 'Sales', step: 'Sends a quotation in the buyer’s currency', detail: 'Goods are sold by the carton, with the pack size on each line.' }
    - { who: 'Sales', step: 'Issues the proforma invoice', check: 'When it changes, a new version is made and the old one is kept.' }
    - { who: 'Accounts', step: 'Records the advance payment' }
    - { who: 'Purchasing', step: 'Orders the goods from the local supplier in ringgit' }
    - { who: 'Stores', step: 'Receives the goods and prepares the packing list' }
    - { who: 'Accounts', step: 'Raises the commercial invoice', detail: 'Shipment details come across, with the advance received and the balance due.' }
    - { who: 'Logistics', step: 'Tracks the Bill of Lading and containers', check: 'The balance is followed up against the Bill of Lading.' }
    - { who: 'Accounts', step: 'Sends the customer a statement of account', detail: 'In the customer’s currency, with the opening balance.' }
modules:
  ['Sales', 'Purchase', 'Inventory', 'Accounting', 'Custom Modules']
integrations: []
tags: ['Export', 'FMCG', 'Odoo 20', 'Documents']
---

## Executive summary

A company in Malaysia buys consumer goods from local suppliers in ringgit and exports them, mostly priced in US dollars. I built them a full ERP on **Odoo 20 Community**, covering sales, purchase, stock and accounting, together with their accounting, legal and documentation compliance. Each order moves through a quotation, one or more proforma invoices, a packing list, a commercial invoice and a statement, and the system is shaped around the company's own documents. It is now live.

## What the business needed

- **Compliance.** The accounts, legal papers and trade documents have to meet the requirements the company works under.
- **A matching chain of documents.** The same products, quantities and terms have to read the same on every paper that goes to a buyer.
- **Proformas that change.** A proforma is often revised before it is accepted, and earlier versions must still be available.
- **Advance and balance.** Part is paid in advance and the rest against the Bill of Lading, so both need to be clear on the invoice.
- **Two currencies.** Buying in ringgit, selling in the buyer's currency, with statements the buyer can check line by line.

## Solution architecture

<div class="arch">
  <div class="arch-title">System architecture: export trading on Odoo 20</div>
  <div class="arch-tier">
    <span class="arch-label">Documents sent out</span>
    <div class="arch-node arch-node--ext">Quotation & proforma</div>
    <div class="arch-node arch-node--ext">Packing list & commercial invoice</div>
    <div class="arch-node arch-node--ext">Purchase order & statement</div>
  </div>
  <div class="arch-tier">
    <span class="arch-label">Custom layer</span>
    <div class="arch-node">Shipment details</div>
    <div class="arch-node">Proforma versions</div>
    <div class="arch-node">Bill of Lading & containers</div>
    <div class="arch-node">One shared print layout</div>
  </div>
  <div class="arch-tier">
    <span class="arch-label">Odoo 20 Community core</span>
    <div class="arch-node arch-node--core">Sales</div>
    <div class="arch-node arch-node--core">Purchase</div>
    <div class="arch-node arch-node--core">Inventory</div>
    <div class="arch-node arch-node--core">Accounting<small>with open-source reports</small></div>
  </div>
</div>

## Key custom work

- **Shipment details once.** Port, mode of transport, shipment number, packages, weights and payment method are entered on the order and carried to the invoice.
- **Proforma versions.** Each revision gets a new version, and a PDF of every version is saved on the order.
- **The company's own number series** for quotations, proformas, purchase orders, invoices, deliveries and receipts.
- **Packing list** produced from the delivery.
- **Bill of Lading and container tracking**, with the details shown on the invoice and packing list.
- **Statement of account** for a chosen period, in the customer's currency, with the opening balance.
- **Bank statements** brought in from the bank's own file, then matched against invoices and bills in Odoo.
- **Payment reminders** for overdue invoices in three steps, and a monthly statement of account sent by email.
- **One print layout** shared by all of these documents.

## Challenges & decisions

**Keep the documents people know.** Buyers already read these papers. The new prints follow the company's own documents, while Odoo's standard reports stay available.

**Community edition accounting.** Odoo 20 Community does not include the Enterprise accounting reports. I added free open-source accounting apps and kept the company's changes in a separate module, so the third-party code stays untouched.

## Lessons learned

- **Start from the client's real documents.** A quotation, a proforma and a statement they already use say more than a requirements list.
- **Version, don't overwrite.** Keeping every proforma version removes the argument about what was agreed.

> The client's name is not published in this case study.
