---
title: 'Odoo 20 MCP server and AI agents: what they do and how to turn them on safely'
metaTitle: 'Odoo 20 MCP server and AI agents: a safe rollout guide'
description: 'What the Odoo 20 MCP server and AI agents really do, what AI credits cost, and the checklist I use to switch them on safely in a live company.'
publishDate: 2026-12-25
topic: 'AI & Automation'
readingTime: '7 min'
---

Odoo 20 is the first major version with a built-in MCP server, an official door for outside AI tools like Claude or ChatGPT to talk to your database. Odoo's own AI agents can also create and update records when asked. That is useful. It is also the moment an ERP stops being a place where only people make changes.

Below I explain what the new pieces do, using Odoo's release notes, docs and Odoo 20 source code, checked in December 2026, then give the checklist I would follow before switching them on. Where I could not find an answer, I say so.

## What changed from Odoo 19 to Odoo 20

In Odoo 19 the AI app already had agents, AI fields, AI in server actions and natural-language search. The [Odoo 19 release notes](https://www.odoo.com/odoo-19-release-notes) describe agents that "can learn from your documents and perform actions", but the main use was reading and drafting. The [Odoo 20 release notes](https://www.odoo.com/odoo-20-release-notes) go much further.

| Area | Odoo 19 | Odoo 20 |
|---|---|---|
| External AI tools (Claude, ChatGPT and others) | No official MCP connection | Built-in MCP server at `<your-database-url>/mcp` |
| What agents can do | Answer, draft, fill fields, create leads from live chat | Also create and update records, including from an uploaded PDF of instructions |
| Grouping of agent abilities | Topics | Renamed to skills |
| Agent asks before acting | Not described | Users answer permission requests with buttons |
| Agents in automation | AI inside server actions | Agents can be called by automated and scheduled actions |
| Paying for AI | Credits not mentioned in the notes | All AI features need credits bought through IAP |

Odoo 20 also changes access rights: the release notes say record rules were removed and a domain was added directly on each access right. This matters for AI, because the agent works with the same rights as the user it runs as. At the time of writing, the Odoo 20 [access rights page](https://www.odoo.com/documentation/20.0/applications/general/users/access_rights.html) still describes the old Record Rules tab, so check the screens in your own database rather than the docs.

## What the MCP server is, in one paragraph

MCP (Model Context Protocol) is an open standard that lets an AI assistant call tools in another system. In Odoo 20 your database acts as an MCP server: you add `<your-database-url>/mcp` to Claude, ChatGPT, Grok, Codex or another MCP client, you ask a question in plain language, and the client calls Odoo tools in the background to read or change data ([MCP server docs](https://www.odoo.com/documentation/20.0/applications/productivity/ai/mcp_server.html)). Internal users can sign in with OAuth, which Odoo recommends, or use an API key. Portal users must use an API key, created under My Preferences, Security tab, with the MCP scope and an expiry date. The admin decides which tools are exposed. In the Odoo 20 source as of 24 December 2026, seven tools are on by default. Five only read: Get Fields, Get Models, MCP Retrieve initial context, Search and Read group. The other two, **Create Records and Update Records, write to your database**. An October build I compared had only the five read tools on, so check what your own database has. Other tools stay hidden until an admin ticks "Available in MCP" on the server action ([full list of MCP tools](https://www.odoo.com/documentation/20.0/applications/productivity/ai/mcp_server/mcp_tools.html)).

One detail is easy to misread. The "Readonly Tool" checkbox does not hide or block a tool. In the code it only sends a hint that the tool reads and does not change data, and your AI client may use that hint to run it without asking you. So never tick it on a tool that writes.

A second detail matters more. Inside Odoo, an agent shows a preview and asks before it creates or updates records, unless auto-confirm is on. A call that comes in over MCP skips that step: Odoo runs it as already confirmed. The only "are you sure?" left is the one in your AI client.

## What AI agents and skills can now do

Inside Odoo, an agent is an assistant with a system prompt, sources (uploaded files, links, Documents files, Knowledge articles) and skills ([AI agents docs](https://www.odoo.com/documentation/20.0/applications/productivity/ai/agents.html)). Skills are bundles of instructions and tools. Ready-made ones include Search Database, Create Records, Update Records, Web Search, Generate Image and Customize Website, depending on the apps you install. The docs are clear that an agent with no skills can only give information and cannot change the database.

From the Odoo 20 release notes, agents can now:

- create and update records when you ask them to;
- ask you questions and permission requests that you answer with a button;
- stop and ask for confirmation when they reach their tool call limit;
- be called by automated actions and scheduled actions.

That last point matters most for operations: an agent can now run without anyone typing a prompt. The [AI server actions page](https://www.odoo.com/documentation/20.0/applications/productivity/ai/server-actions.html) explains the split: the AI picks a tool and its arguments, and the tool (a normal server action) does the write. A chosen tool runs without asking for further approval unless its own code stops it, so your business rules must live in the tool's code.

The source code shows the same for agents: when an automated or scheduled action starts one, that run has auto-confirm switched on. Its creates and updates go through without anyone being asked.

## What it costs: AI credits

The release notes say "All AI features now need credits". On the [Odoo AI IAP page](https://iap.odoo.com/iap/in-app-services/867) credits cost 1 euro each, in packs of 10, 100, 500 and 1,000. The page lists 20 free credits. Credits belong to one database, do not expire and can be auto-refilled, and unused packs can be refunded on request within 30 days of purchase. You can have named users warned by email when the balance gets low. When it runs out, the AI feature stops.

What is not published: how many credits each feature or request uses. Odoo only says usage depends on the feature, the task and the size of the request. I also found nothing that says whether MCP calls from your own Claude or ChatGPT account use Odoo credits. The language model runs on the client side and I saw no credit charge in the MCP module's code, but a tool you expose may itself call an AI service. Test this on a copy database and watch the balance.

One more cost point: the [AI app page](https://www.odoo.com/documentation/20.0/applications/productivity/ai.html) says installing it on the Standard plan triggers an upsell to the Custom plan.

## The safe rollout checklist I would use

1. **Test on a copy database first.** Restore a recent copy, neutralise it, and run every step below there before production.
2. **Start read-only.** Untick "Available in MCP" on Create Records and Update Records, and keep only the five read tools for the first weeks. Reporting and lookups already give most of the value.
3. **Expose few tools, on purpose.** Turn Create Records or Update Records back on only for a named use case, and write down why each tool is on.
4. **Use a dedicated integration user.** Connect MCP as its own internal user with narrow rights and access-right domains, not an admin login. For agents started by automations, check which user the automation runs as. The AI can only see and do what its user can.
5. **Keep a person on writes.** Never mark a writing tool as Readonly Tool, and keep your AI client's approval prompt on. MCP calls and automated runs do not stop for Odoo's confirmation, so put the checks inside the tool's code, and have the agent prepare a draft for a person to confirm.
6. **Short-lived access.** Choose a short duration on the OAuth grant screen and an expiry date on API keys. Every connection shows up as a key under My Preferences, Security, and deleting it revokes access.
7. **Leave Dynamic Client Registration off.** It is off by default, and Odoo warns that enabling DCR "allows any application to register as a client". Approve known clients by their CIMD URL instead. You can block a registered client by archiving it under Settings, Technical, OAuth Clients (developer mode).
8. **Review agent chats and changes.** Conversations are kept for up to 30 days after the last message, per the release notes. I found no separate audit log of MCP calls in the docs or the module code, so check the chatter and record history of anything the AI changed.
9. **Set a credit budget.** Buy a small pack, set the warning threshold, and turn auto-refill off until you know your real usage.

## Where native stops and custom work starts

The built-in tools work on data inside Odoo. A few things still need proper engineering:

- **External systems.** Your billing platform, bank, warehouse system or a custom portal are not reached by Odoo's MCP tools. They need an integration, and the AI should call that integration rather than guess.
- **WhatsApp conversations.** Odoo 20 improves the WhatsApp app (templates, number blocking and more), but I found nothing in the release notes about AI agents answering customers on WhatsApp. That still means custom work.
- **Country compliance.** E-invoicing such as ZATCA must stay deterministic: fixed rules, signed XML, clear errors. An AI can explain a rejected invoice to a user. It should not decide what gets reported to a tax authority.
- **Business rules.** Approval limits, credit checks and pricing logic belong in the tools' code, not in a prompt.

## FAQ

**Can I connect Claude to Odoo 20?**
Yes. Add `<your-database-url>/mcp` as a remote MCP server in Claude or Claude Code. Internal users can sign in through OAuth in the browser. Odoo's docs include setup steps for Claude, ChatGPT, Grok, Antigravity and Codex.

**Can the AI change my data?**
Over MCP, only through tools you expose and only within the rights of the user it signs in as. Current Odoo 20 builds switch Create Records and Update Records on by default, so switch them off if you want the AI to read only.

**How much do Odoo 20 AI credits cost?**
1 euro per credit, sold in packs from 10 to 1,000. Odoo has not published how many credits each action uses, so measure it on a test database.

---

*Planning to switch on Odoo 20 AI in your company? See my [AI and automation services](/services/ai-odoo/) or [get in touch](/contact/).*
