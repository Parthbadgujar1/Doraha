# Doraha

**Team AEGIX · HackTheFuture · BriefReady**

Turn a vague client message into a scope you can discuss. Doraha shows the phrases behind the proposed work, compares three versions of the project and asks up to three questions at a time about the work, tools and trade-offs that matter most.

[Try Doraha on Railway](https://doraha-production.up.railway.app/) · [Round 2 PDF](https://drive.google.com/file/d/1FGngL752O0txgxeTrxIORVx8hAom3A8J/view) · [Deployment guide](RAILWAY.md)

![Doraha guest workspace](docs/workspace.png)

## Start in under a minute

Use **Node.js 24 LTS, version 24.2 or newer**. The app has no runtime npm packages. In the directory containing this file, run these commands.

```sh
npm run verify
npm start
```

Open [localhost:3000](http://localhost:3000). A missing optional .env file is harmless. Use `npm run dev` for watch mode. To publish, follow [the Railway guide](RAILWAY.md).

## Get oriented

Choose **Start guided tour** on the first visit or **Guide → Start guided tour** at any time. Highlight the bakery’s request, compare estimates, use **Try sample reply** and check the WhatsApp decision in the draft. The practice brief stays in the current tab. The tour sends no client messages and does not add a project. Finish or exit to return to the view you started from. Unsubmitted text on the home screen stays in memory during the tour and is lost on a page reload.

Use **Back** and **Next** or jump to any of the four numbered steps. Reopening a saved project in the same browser takes you to the last main step you visited. Open **Project tools** to check changes, manage tasks, or edit the project name and stage under **Tracking**. Signed-in teams also get **Team** and **History**. Find the activity feed under **Projects → Activity**.

## From a message to assigned work

1. Paste the message. Check the suggested project type or pick one yourself. **Review request** keeps the original wording, with common contact details masked. Greetings and requests for a quote stay out of the work list.
2. Open a row in **Review** to see why it appears, locate the exact source words and edit it. Check existing tools, exclusions, constraints and responsibilities separately. A suggested workflow is a conversation starter. Only confirmed work appears on the checklist.
3. **Ask these first** explains why each question matters. Use **Answer** when you already know the answer. Open **Review decisions** for the remaining choices and estimates. Extra follow-ups do not add hours to the three estimates. The totals cover selected assumptions only.
4. Under **Ask client**, edit the questions and copy the client summary. A choice card link uses the listed structured options. Free-text edits are included in copied messages, separate from the cards. Apply a reply to update the draft and bring the next questions forward.
5. Under **Brief → Assign tasks**, select **Create tasks from confirmed checklist**. Expand one task to assign it, set a date and edit its inputs, proposed checks and notes. Filter by assignee and **Copy handoff**. A guest types a name and shares the copy manually. Signed-in teams share assignments, and team members can filter by their name. This is a shared project, so every teammate can view every task. Assigning work sends no email.
6. Revisit existing assignments after scope changes. If a linked requirement disappears, its task is flagged for review. Generating tasks again adds missing work and retains existing notes. Changes to a task’s acceptance checks do not change the client brief.

### Try an ambiguous request

> Hey! I need a modern website for my coffee shop. It should have a menu with prices, a photo gallery, customer reviews and a contact form. Customers should be able to order online. Maybe we can add table reservations too. I’ll provide the photos and logo. The website should be mobile-friendly and fast. My budget is around ₹15,000 and I need it ASAP, preferably within 10 days.

The order channel, reservations and timing come first. Try the reservation answer **Save for later**. Reservations should stay out of the checklist. Then try **Include at launch** in the decision list. Check the new item under **Brief**.

> I need a website for my clinic with appointment booking. We already use Google Calendar. Can it sync? No online payments.

Check how the existing calendar could be used. Choose **Sync availability and bookings** only after agreement. Doraha plans the integration. It never signs into that service or changes calendar data.

### Upgrade an earlier copy

Back up the old folder. Keep your local `.env` and `doraha.db` or existing configured database location. Run on the same origin to see existing browser projects. Previously saved briefs keep their data. In **Review**, use **Reanalyse as a new brief** on an older project to apply the new rules to its original masked text. This creates a separate project without migrating edits or assignments.

## Try it as a judge

1. To test a saved project, choose **Website → Use example → Review request**. Local mode uses the text on screen, including any edits.
2. Open **Review**. Open **Menu**, then click its quote to find it in the original. Inspect “modern” and “ASAP”. Use **Review decisions** to adjust choices or time estimates.
3. In **Compare**, compare a shop visit, a WhatsApp button and online checkout. These ordering options start at 0, 4 and 30 extra hours. They represent assumptions that anyone can edit.
4. Under **Ask client**, copy the choice card link to another browser. Choose WhatsApp, answer the remaining questions and paste the reply code back into the project. A guest link carries only the questions and options. Anyone holding it can read them.
5. In **Brief**, tick a deliverable, edit the copy, leave the tab and return. Export the complete brief as Markdown, copy it, or print to PDF. Hand-edited text is retained when the scope changes. Review any stale-text notice before sending.
6. In **Project tools → Changes**, try “Add a cart and online payment. Add a blog.” At ₹500/h the ordering change alone is +26 h or ₹13,000 using the default estimates. The blog stays unpriced until someone reviews it.
7. Try “No online payment. Launch by 2027-01-15.” Checkout should be unavailable and the date should stay visible.

![Three possible project scopes](docs/comparison.png)

## What is included

- Website, design, mobile app and general project questions. Guest projects stay in the current browser. Export a JSON backup from **Project tools → Tracking**. Import a copy through **Projects → Import & workspace settings**.
- Local extraction and manual review without credentials. An optional model proposes evidence and three structured sets of assumptions. Validated choices feed the comparison. Model-written prose cannot approve work on its own.
- Team workspaces with versioned SQLite records, comments, tasks, effort tracking, history, an activity feed and server-sent events. The team board supports project ownership and stages. A single-use client sign-off link expires after 14 days or can be revoked. Typed names are acknowledgements.
- Optional Resend email, Slack messages, browser dictation, calendar export and task generation. Dictation may send audio to the browser's speech provider.

## How it works

| Layer | Location | Responsibility |
| --- | --- | --- |
| Browser | public/app.js, guide.js, style.css, art.js | Views, editing, exports and choice cards |
| Interpretation | public/understand.js, public/lib.js | Evidence spans, context rules, decision ranking, scenarios and client replies |
| Work assignment | public/handoff.js | Links to confirmed items, owner filters, task notes, suggested checks and handoff text |
| Storage | public/modules.js, api.js | Guest data, teams, project versions and sharing |
| Service | server.js, ai.js, mail.js | HTTP, provider fallback, contact masking, optional delivery |
| Verification | test.js, scripts/ | Unit, integration, startup, restart and browser checks |

### How interpretation works

The same hand-written rules run locally and in the server fallback. They combine exact phrases, project templates and domain-specific questions. No model was trained on user messages. The templates recognise selected forms of ordering, booking, payments, stock management and existing software. Wording and context still need human review.

The optional provider can suggest source passages, comparison scenarios and up to three extra clarification questions. Review AI questions under **Review decisions**. Approve a question there to make it eligible for client cards. Suggestions alone cannot confirm a requirement. An existing service is a planning input. A proposed connection becomes work only after confirmation. The app does not directly set up client tools.

### Optional AI setup

Copy `.env.example` to `.env` locally. In Windows PowerShell use `Copy-Item .env.example .env`. Fill one provider's variables. Run `npm run check` to make a live connection test, then restart Doraha. In Railway use service variables. Use provider model IDs supported by your own account. The connection check can use quota. Signed-in users can also test the connection under **Projects → Import & workspace settings**.

### Verification

`npm run verify` runs the Node tests and starts isolated services on a temporary port. It verifies guest-only startup, volume-backed startup, health, assets and persistence across a restart. It uses test fixtures and mocked provider responses. Test accounts stay inside a temporary folder. A GitHub Actions workflow also builds the Docker image.

For optional browser regression testing, install Python 3.10+ and run the following commands with port 3345 available. Screenshots and an example JSON export go to test-results/.

```sh
python -m pip install playwright
python -m playwright install chromium
python scripts/browser_test.py
```

## Boundaries

- The rules handle common English wording and a small set of Hindi and Marathi terms. Context, unusual dates, mixed exclusions and sarcasm can be misread. Check all facts. Hours are rough estimates on listed decisions, not a complete project quote.
- Local mode processes the message in the browser. Guest storage is per origin and can be cleared. Team projects are shared with the whole team. Masking covers common email and phone formats only. Remove sensitive details, especially in manual edits, exports and custom answers.
- AI mode sends masked text to configured providers in fallback order. Optional external services use the credentials of the operator. Limit usage at the provider and use sample data for a public demo.
- This is a single-instance hackathon build. Use backups and review tenant permissions, data retention, quota enforcement and email verification before accepting sensitive client data.

## Credits and submission

Team AEGIX includes Parth Mahendra Badgujar and Anshul Prashant Dahake. The original implementation was largely generated with Claude. ChatGPT / Codex assisted with the revised application, tests, deployment setup and documentation. Verify individual contributions and keep the real development history.

Open [the Round 2 document editor](docs/Round2.html) in a browser from the extracted files. Add the working links, check the text and print the updated PDF. The editor stays outside the production image.

Bundled DM Sans and Fraunces font files are distributed with their SIL Open Font License texts in public/fonts.


## Editing a saved request in v3.1

Open **Projects → Edit request** or use **Review → Edit request**. Choose **Export original** for a backup before changing the source. **Cancel** leaves the project alone. **Save changes** keeps the same project ID and runs the original analysis mode again. Changing the wording resets decisions, point reviews, estimates and stage. Recheck your tasks and any hand-edited brief text. Existing team reply links expire. Guest links are self-contained and cannot be revoked.

Choose **Answer → Other** to write up to 240 characters. Select **Save answer**. New custom options need an estimate. Reopen **All decisions & estimates** to change an answer or reset it to **To be confirmed**. **Next questions** refreshes the short list. Deleting a team project affects everyone and removes history.

After deployment, verify **Edit request** is visible after opening an example. See [the Railway guide](RAILWAY.md) for team storage.
