---
title: 'One Odoo 19 ERP for a New Zealand telecom group'
metaTitle: 'Telecom ERP on Odoo 19 — Case Study'
metaDescription: 'A live Odoo 19 ERP for a New Zealand telecom group: proposals, online customer signing, service activation and margin against target in one system.'
clientLabel: 'Telecommunications group'
industry: 'Telecom'
country: 'New Zealand'
odooVersion: 'Odoo 19'
role: 'Solution Architect'
status: 'Live in production'
summary: 'A New Zealand telecom group runs its sales and back office on one Odoo 19 ERP. A sale moves from proposal to online signature to activation in the same system, and managers see the margin against target. It is live and still growing.'
featured: false
order: 9
published: '2026-12-15'
stageOnly: true
heroKpis:
  - { value: 'One ERP', label: 'for sales, approvals and staff work' }
  - { value: 'Online', label: 'customer signing' }
  - { value: 'Odoo 19', label: 'live and still growing' }
story:
  problem: 'A telecom sale has many steps between a customer saying yes and a working service, and each one has to be seen.'
  impact: '<strong>Proposal to activation in one ERP</strong> · signed online · margin against target in view.'
workflow:
  title: 'From proposal to margin'
  steps:
    - { who: 'Sales', step: 'Prepares a proposal for the customer' }
    - { who: 'Customer', step: 'Signs the paperwork online' }
    - { who: 'Coordinator', step: 'Activates the service', check: 'Only the people given this job can do it.' }
    - { who: 'Managers', step: 'See the margin from each sale against targets' }
modules: ['Sales', 'Proposals', 'Online signing', 'Approvals', 'HR']
integrations: []
tags: ['Telecom', 'Odoo 19', 'Sales operations']
---

## Executive summary

A telecommunications group in New Zealand runs its sales and back office on **Odoo 19**. A sale starts as a proposal, is signed online by the customer, and is activated by the team responsible for it. Managers see the margin from each sale against targets. My role is solution architect. The system is live in production and keeps growing.

## What the business needed

- **One path for a sale.** From the first proposal to the working service, in one place.
- **Paperwork without printing.** Customers sign online.
- **Clear responsibility.** Each step belongs to a role, and approvals are recorded.
- **Numbers that are current.** Margin and targets come from the same records as the sales.

## Challenges & decisions

**Each role sees its own work.** Sales, coordination and management need different screens and different rights, so access is set by role.

**The system is for staff.** Customers get a signing link for their paperwork, not a login to the ERP.

> The client's name is not published in this case study.
