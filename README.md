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
  C --> D[Intersect weekdays]
  D --> E[Optimize disjoint groups]
  E --> F[Circle diagrams]
  E --> G[Text agenda]
~~~

[match.js](match.js) represents each remaining roster as a bit mask. Pick the lowest remaining student. Every valid plan either skips that student or uses exactly one compatible circle containing them. Recursively score each choice and cache the best result for that mask.

1. Maximize students included. Nobody appears twice.
2. Break ties by maximizing the sum of common weekday counts across matched students, giving more people backup days.
3. Keep the first equal result in traversal order. The same roster order gives reproducible results.

There are at most 32,768 roster masks at the 15-student cap. Candidate generation takes cubic time. The search has an exponential worst case. The cap keeps this a small-club tool. Equal scores can leave the same person waiting repeatedly. A future version could prioritize students who missed the last session.

## Run the full app

Use Node.js 24. No third-party runtime dependencies or build step.

~~~sh
npm start
~~~

Open http://127.0.0.1:3000. The local server prints a temporary organizer key in your terminal. Keep it private. Choose **Club sync → Save to club** to initialize the shared roster. On another browser or after a reload, choose **Load** before editing. The key clears when the dialog closes.

Run **npm test** for five optimizer tests and three API tests covering access control, validation, payload size and concurrent writes.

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
Skills use case-insensitive exact spelling. All groups start at 4 pm school time on their first common weekday. The planner assumes everyone is free for up to 30 minutes. It does not book rooms or send invitations. The sample demonstrates coverage, not measured learning outcomes. A useful pilot would compare attendance and completed teaching turns with pair-only sessions.

## Build credits and AI use

Created for the Cosmo Hacks student and community life theme. OpenAI Codex proposed the concept and generated the matching algorithm, interface, original SVG artwork, sample roster, tests and documentation. Codex also ran browser checks using Playwright and Chrome. Codex also implemented the Node API, SQLite storage and sync interface. The server and browser share the same deterministic matching code. No AI service runs during use.

