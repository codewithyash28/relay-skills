# Relay · Peer learning circles

**Maya can teach algebra. She wants to learn guitar. The guitarist needs help with Python.**

A buddy system leaves both waiting. Add Leo, a Python tutor who needs algebra, and all three can teach each other on Monday in half an hour.

Relay helps a school club organizer find these exchanges across a whole roster. Everyone gets a turn as a teacher and a learner. No accounts, contact lists or paid services.

![Relay showing the Monday teaching circle and the matching comparison](preview.png)

## Try the experiment in 45 seconds

Open [index.html](index.html) locally in a browser after downloading the repository. The sample club is fictional.

| Action | Students matched | What changed |
| --- | --- | --- |
| Select **Pairs only** | 4 of 8 | Two reciprocal pairs share a weekday. |
| Select **Allow trios** | 7 of 8 | Maya, Leo and Zara form a cycle. Finn still needs biology. |
| Add **Jo**, teaching **Biology**, learning **Chess**, available **Thu** | 9 of 9 | Finn and Jo can now meet. |
| Edit Jo and switch Thursday to Friday | 7 of 9 | Compatible skills alone cannot create a meeting. |

Switch Jo back to Thursday and choose **Save plan**. The text file gives each teacher a ten-minute slot. Clear the pool to run your own club. Load the sample again from an empty pool.

## Why the first match can be the wrong one

Suppose Ana and Bo can swap directly. Ana can also join a trio with Cy and Dev. If Bo has no other options, choosing the pair first leaves two people out. Choosing the trio leaves one out. Relay checks both possibilities.

~~~mermaid
flowchart LR
  A[Local roster] --> B[Teacher to learner edges]
  B --> C[Pairs and trios]
  C --> D[Intersect days and hours]
  D --> E[Optimize disjoint groups]
  E --> F[Circle diagrams]
  E --> G[Text agenda]
~~~

For up to 15 students, [match.js](match.js) represents each remaining roster as a bit mask. Pick the lowest remaining student. Every valid plan either skips that student or uses exactly one compatible circle containing them. Recursively score each choice and cache the best result for that mask.

1. Maximize students included. Nobody appears twice.
2. For equal coverage, favor higher total consecutive missed rounds among included students.
3. Then favor more shared day and hour combinations per participant. Preserve traversal order on a complete tie.

**Exact search** uses up to 32,768 masks for 15 students. **Fast search** handles 16–100 students. It compares several greedy plans, including one that prioritizes students with fewer alternatives. It also considers the pairs-only plan so enabling trios cannot lower coverage. Generating candidates takes cubic time. Fast search can miss the optimum. Neither mode guarantees everyone a place.

The synthetic 100-person test repeats a three-skill cycle. It checks that 99 participants join disjoint circles. Actual coverage depends on the roster.

## Watch the waiting list rotate

Clear the sample and add these aliases with Tuesday at 6 pm as their only availability.

| Alias | Offers | Requests |
| --- | --- | --- |
| Sam | JS | Maths |
| A | Math | JavaScript |
| B | Mathematics | JS |

Only one pair can meet. Select **Finish round** and then **Finish & record** after the session. The person who waited now gets the next turn with Sam. Switching modes or reloading never advances a round. The roster stores consecutive missed rounds (capped at 999). Matched students reset to zero when the organizer completes the round.

## [Open the live demo](https://relay-skills.vercel.app/)

Vercel builds the browser version with **node build.cjs** and serves only the four files in **dist**. Matching, round priority, editing and agenda downloads work locally. Each browser keeps its own roster. For shared organizer sync, run the Node service below with a persistent disk.

## Run a club pilot

1. **Clear pool** to leave sample mode. Ask 5–10 volunteers for aliases, one offer, one request and times they can attend. Use school local time.
2. Compare **Pairs only** and **Allow trios** with the same roster. Keep the chosen roster and mode unchanged through the session.
3. **Copy invite** copies only the displayed circle. Paste it into a private group chat after confirming the meeting place. Relay sends no messages. **Save plan** downloads the complete agenda.
4. After the session, choose **Finish round**. Ask each attendee “Was this session helpful?” Select **Helpful** or **Not helpful** to record both attendance and their answer. Use **Attended** for someone who came but did not respond. **Absent** means a confirmed absence. Leave unverified attendance blank. Tap an option again to undo.
5. Choose **Finish & record** once. **Round reports → Save CSV** exports aggregate counts without aliases. Filter for Club rows before reporting results. The optional feedback rate is helpful answers divided by all answers, excluding nonresponses. A round records self-reported usefulness, not a test of learning.

Reports remain on this device even after clearing the roster. Use **Round reports → Clear** to remove them. Only the last 50 rounds are kept. Sample runs and automated tests are not real-world pilot evidence.

## Three questions behind the demo

**How does the bit mask work?** Each bit represents an available student. With three students, 111 means all are available. Assigning the first two (011) leaves 100. Several search paths can reach the same remaining roster, so Relay caches its best plan once.

**Why allow trios?** Each person only needs to teach the next person. The final person teaches the first, closing a cycle even when no two can swap directly. A third student adds ten minutes to the session.

**Why reject a stale write?** Two organizers load revision 5. The first save moves the server to revision 6. A second save based on 5 gets HTTP 409 so it cannot silently erase the first edit. This applies to the Node club server. The public demo stores changes locally.


## Run the full app

Use Node.js 24. No third-party runtime dependencies or build step.

~~~sh
npm start
~~~

Open http://127.0.0.1:3000. The local server prints a temporary organizer key in your terminal. Keep it private. Choose **Club sync → Save to club** to initialize the shared roster. On another browser or after a reload, choose **Load** before editing. The key clears when the dialog closes.

Run **npm test** for eight optimizer tests and three API tests covering access control, validation, payload size and concurrent writes.

### One server, one club

The Node server stores one roster in SQLite with write-ahead logging. The browser recomputes changes locally. On a successful save or load the server returns both optimized plans. Sync is manual. A single organizer key grants read and write access.

| Endpoint | Behavior |
| --- | --- |
| GET /api/club | Read the roster, revision and both matching plans |
| PUT /api/club | Validate the roster and update only if the stored revision matches |

Both routes require an Authorization bearer token. A stale write returns HTTP 409 and keeps the local draft intact. Loading replaces the draft. A downloaded agenda only lists matched students. Record unsaved changes before loading.

### Deploy

Run a single Node 24 web service with npm start, HOST=0.0.0.0, the host-provided PORT, and DATA_DIR pointing to a writable persistent volume. Set RELAY_KEY as a private environment variable with 32–128 random URL-safe characters. Generate it locally with the command below. Use HTTPS and request throttling at your hosting proxy. Keep the key and database out of Git.

~~~sh
node -p "require('node:crypto').randomBytes(32).toString('hex')"
~~~

For a browser-only demo, open index.html or publish just index.html, style.css, app.js and match.js to a static host. GitHub Pages cannot run the Node API.

## Scope and privacy

Use aliases. Roster edits stay in local storage until an organizer uploads them. People with access to the browser profile can read local data. Clearing a local roster leaves the server copy in place until you save the empty roster. Downloaded agendas are separate files.
Skills ignore case and repeated spaces. A dictionary recognizes JS, TS, Py, Maths, Mathematics, Bio and Chem. Other skills need matching spellings. Select hourly starts from 8 am through 7 pm in school time. Selected hours apply to every selected weekday. Each circle uses its first shared weekday and earliest shared hour. Older rosters default to 4 pm. The planner assumes everyone is free for up to 30 minutes. It does not book rooms or send invitations. The sample demonstrates coverage, not measured learning outcomes. A useful pilot would compare attendance and completed teaching turns with pair-only sessions.

## Build credits and AI use

Created for the Cosmo Hacks student and community life theme. OpenAI Codex proposed the concept and generated the matching algorithm, interface, original SVG artwork, sample roster, tests and documentation. Codex also ran browser checks using Playwright and Chrome. Codex also implemented the Node API, SQLite storage and sync interface. The server and browser share the same deterministic matching code. No AI service runs during use.




