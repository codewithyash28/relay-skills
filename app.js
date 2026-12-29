const $ = (id) => document.getElementById(id);
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const samples = () =>
  [
    ["Maya", "Algebra", "Guitar", [0, 2]],
    ["Leo", "Python", "Algebra", [0, 3]],
    ["Zara", "Guitar", "Python", [0, 1]],
    ["Iris", "Spanish", "Sketching", [2, 3]],
    ["Noah", "Sketching", "Spanish", [2]],
    ["Aria", "Physics", "Writing", [1, 4]],
    ["Kai", "Writing", "Physics", [1]],
    ["Finn", "Chess", "Biology", [3]],
  ].map(([alias, teach, learn, days]) => ({ alias, teach, learn, days }));
let state = { pool: samples(), demo: true },
  limit = 3,
  page = 0,
  result,
  editing;
try {
  state = JSON.parse(localStorage.getItem("relay1")) || state;
} catch {}
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const colors = [
  "#c1aeff",
  "#ffb079",
  "#b1ecab",
  "#ffafc9",
  "#a2dbff",
  "#ffe38b",
];
function face(i) {
  const shape = [
    "M25 1A24 24 0 1 1 24.9 1",
    "M3 48Q-3 1 25 1T47 48Z",
    "M25 0L50 25 25 50 0 25Z",
    "M2 2H48V48H2Z",
  ][i % 4];
  return `<svg class="face" viewBox="0 0 50 50"><path fill="${colors[i % 6]}" d="${shape}"/><g stroke="#211f33" stroke-width="3" fill="none" stroke-linecap="round" transform="rotate(${i % 2 ? 8 : -8} 25 25)"><path d="M18 20v4m13-4v4M19 31q6 7 12 0"/>${i % 3 === 1 ? '<circle cx="18" cy="22" r="6"/><circle cx="31" cy="22" r="6"/>' : ""}</g></svg>`;
}
function diagram(ids) {
  const tri = ids.length === 3;
  const points = tri
    ? [
        [240, 48],
        [390, 210],
        [90, 210],
      ]
    : [
        [90, 145],
        [390, 145],
      ];
  const lines = tri
    ? ["M290 45Q392 47 390 162", "M340 213H141", "M90 162Q90 46 186 45"]
    : ["M90 96Q240 -10 390 96", "M340 173Q240 289 140 173"];
  const tags = tri
    ? [
        [386, 85],
        [240, 213],
        [94, 85],
      ]
    : [
        [240, 47],
        [240, 233],
      ];
  return `<svg class="map" viewBox="0 0 480 300" aria-hidden="true"><defs><marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5 0 10Z" fill="#ccc2ff"/></marker></defs>
 ${lines.map((d) => `<path d="${d}" stroke="#ccc2ff" stroke-width="3" fill="none" marker-end="url(#tip)"/>`).join("")}
 ${ids
   .map((i, j) => {
     const [x, y] = points[j],
       [a, b] = tags[j],
       s = state.pool[i];
     return `<g transform="translate(${x - 35} ${y - 35})">${face(i).replace('class="face"', 'width="70" height="70"')}</g><g text-anchor="middle" font-weight="600"><text x="${x}" y="${y + 59}" fill="white" font-size="${Math.min(21, 190 / s.alias.length)}">${esc(s.alias)}</text><rect x="${a - 66}" y="${b - 17}" width="132" height="34" rx="17" fill="#37344d" stroke="#625b83"/><text x="${a}" y="${b + 6}" fill="${colors[i % 6]}" font-size="${Math.min(17, 178 / s.teach.length)}">${esc(s.teach)}</text></g>`;
   })
   .join("")}</svg>`;
}
const hourLabel = (h) => (h % 12 || 12) + (h < 12 ? " am" : " pm");
function agenda({ ids, days, hours }) {
  return (
    weekdays[days[0]] +
    " · " +
    hourLabel(hours[0]) +
    " · " +
    ids.length * 10 +
    " min\n" +
    ids
      .map((id, j) => {
        const next = state.pool[ids[(j + 1) % ids.length]],
          s = state.pool[id];
        return (
          (hours[0] % 12 || 12) +
          ":" +
          String(j * 10).padStart(2, "0") +
          (hours[0] < 12 ? " am   " : " pm   ") +
          s.alias +
          " teaches " +
          s.teach +
          " to " +
          next.alias
        );
      })
      .join("\n")
  );
}
let plans = null,
  revision = 0;
function render() {
  const { pool, demo } = state;
  page = 0;
  // Reuse both plans until a roster edit, sync or completed round.
  plans ??= [match(pool, 2), match(pool)];
  const [pairs, flexible] = plans;
  result = limit === 2 ? pairs : flexible;
  const paired = new Set(pairs.groups.flatMap((g) => g.ids));
  const newlyMatched = new Map();
  for (const group of flexible.groups) {
    for (const id of group.ids) {
      if (!paired.has(id)) newlyMatched.set(pool[id], group);
    }
  }
  const preview = $("trioPreview");
  const gain = flexible.count - pairs.count;
  preview.hidden = limit !== 2 || gain <= 0 || !flexible.groups.some(g => g.ids.length === 3);
  if (!preview.hidden) {
    const first =
      flexible.groups.find(
        (g) => g.ids.length === 3 && g.ids.some((i) => !paired.has(i)),
      ) || flexible.groups.find((g) => g.ids.length === 3);
    const names = first.ids.map((i) => pool[i].alias);
    $("previewTitle").textContent =
      "Allow trios to match " +
      flexible.count +
      "/" +
      pool.length +
      " (+" +
      gain +
      ")";
    $("previewDetail").textContent =
      names.join(" → ") +
      " → " +
      names[0] +
      " · " +
      weekdays[first.days[0]] +
      " at " +
      hourLabel(first.hours[0]);
    const displaced = newlyMatched.size - gain;
    $("previewNote").textContent = displaced
      ? displaced + " currently paired would move to waiting."
      : "Everyone already paired stays matched.";
    $("tryTrios").onclick = () => {
      limit = 3;
      render();
      page = flexible.groups.indexOf(first);
      showGroup();
      $("all").focus({ preventScroll: true });
    };
  }
  $("status").textContent = demo ? "●  Sample club" : "●  My club";
  $("size").textContent = pool.length + "/100";
  $("reset").textContent = pool.length ? "Clear pool" : "Load sample";
  $("list").innerHTML = pool
    .map(
      (s, i) =>
        `<button class="row" data-id="${i}"><span class="person">${face(i)}<span>${esc(s.alias)}<em>${s.days.map((d) => weekdays[d]).join(" · ")}</em>${s.wait ? '<em class="priority">Waited ' + Number(s.wait) + (s.wait === 1 ? " round" : " rounds") + "</em>" : ""}</span></span><span>${esc(s.teach)}</span><span>${esc(s.learn)}</span>›</button>`,
    )
    .join("");
  $("add").disabled = pool.length >= 100;
  $("pairs").setAttribute("aria-pressed", limit === 2);
  $("all").setAttribute("aria-pressed", limit === 3);
  $("export").disabled = !result.count;
  const extra = result.count - pairs.count;
  $("summary").innerHTML =
    `<div><b>${result.count} / ${pool.length}</b> matched</div>${extra ? "<span>+" + extra + " vs pairs only</span>" : ""}`;
  $("metrics").textContent =
    result.groups.length +
    " circles · " +
    result.count * 10 +
    " teaching minutes · " +
    (result.exact ? "Exact match search" : "Fast search (approx.)");
  $("invite").disabled = $("round").disabled = !result.count;
  const waiting = pool.filter(
    (_, i) => !result.groups.some((g) => g.ids.includes(i)),
  );
  $("waiting").innerHTML = waiting.length
    ? "<b>Waiting · " +
      waiting.length +
      "</b>" +
      waiting
        .map((s) => {
          if (!preview.hidden && newlyMatched.has(s)) {
            const group = newlyMatched.get(s);
            return `<div class="hint"><b>${esc(s.alias)}</b> · With trios allowed, matches with ${group.ids
              .map((i) => pool[i])
              .filter((t) => t !== s)
              .map((t) => esc(t.alias))
              .join(" and ")}.</div>`;
          }
          const partner = pool.find(
            (t) =>
              skill(t.teach) === skill(s.learn) &&
              skill(t.learn) === skill(s.teach),
          );
          const days =
            s.days.map((d) => weekdays[d]).join(" or ") +
            " at " +
            (s.hours || [16]).map(hourLabel).join(" or ");
          const hint =
            partner &&
            (!partner.days.some((d) => s.days.includes(d)) ||
              !(partner.hours || [16]).some((h) =>
                (s.hours || [16]).includes(h),
              ))
              ? "Check if " +
                esc(partner.alias) +
                " can switch to " +
                days +
                "."
              : partner
                ? "A potential partner is in another circle. Check the group before changing it."
                : "Look for someone who teaches " +
                  esc(s.learn) +
                  " and wants " +
                  esc(s.teach) +
                  " on " +
                  days +
                  ".";
          return (
            '<div class="hint"><b>' + esc(s.alias) + "</b> · " + hint + "</div>"
          );
        })
        .join("")
    : pool.length
      ? "Everyone has a teaching partner."
      : "Add students or load the sample club.";
  showGroup();
}
function showGroup() {
  $("invite").textContent = "Copy invite";
  const groups = result.groups,
    g = groups[page];
  $("board").innerHTML = g
    ? `<div class="bar"><b>Circle ${page + 1} of ${groups.length}</b> ${weekdays[g.days[0]]} · ${hourLabel(g.hours[0])} · ${g.ids.length * 10} min ${groups.length > 1 ? '<div><button aria-label="Previous" id="prev">←</button> <button aria-label="Next" id="next">→</button></div>' : ""}</div>${diagram(g.ids)}<div id="agenda">${esc(agenda(g).split("\n").slice(1).join("\n")).replaceAll("\n", "<br>")}</div>`
    : "<h3>No circles yet</h3>Try two students with opposite skills and a shared day.";
  if (groups.length > 1)
    for (const id of ["next", "prev"])
      $(id).onclick = () => {
        page =
          (page + groups.length + (id === "next" ? 1 : -1)) % groups.length;
        showGroup();
      };
}
function save(remote = false) {
  if (!remote) {
    plans = null;
    $("syncState").textContent = $("syncBtn").hidden
      ? "Saved on this device"
      : "Local changes · not synced";
  }
  try {
    localStorage.setItem("relay1", JSON.stringify(state));
  } catch {
    $("syncState").textContent = "Storage unavailable";
    alert("Storage unavailable. Changes will last only until reload.");
  }
  render();
}
const form = $("editor");
function edit(i) {
  editing = i;
  const student = state.pool[i];
  $("heading").textContent = student ? "Edit student" : "Add student";
  $("remove").hidden = !student;
  $("error").textContent = "";
  for (const k of ["alias", "teach", "learn"])
    form.elements[k].value = student?.[k] || "";
  $("hours").innerHTML = Array.from({ length: 12 }, (_, j) => j + 8)
    .map(
      (h) =>
        `<label><input type="checkbox" value="${h}" ${(student?.hours || [16]).includes(h) ? "checked" : ""}>${hourLabel(h)}</label>`,
    )
    .join("");
  $("days").innerHTML = weekdays
    .map(
      (d, j) =>
        `<label><input type="checkbox" value="${j}" ${student?.days.includes(j) ? "checked" : ""}>${d}</label>`,
    )
    .join("");
  $("skills").innerHTML = [
    ...new Set(state.pool.flatMap((s) => [s.teach, s.learn])),
  ]
    .map((s) => '<option value="' + esc(s) + '"></option>')
    .join("");
  $("modal").showModal();
}
form.onsubmit = (e) => {
  e.preventDefault();
  const [alias, teach, learn] = ["alias", "teach", "learn"].map((k) =>
    form.elements[k].value.trim().replace(/\s+/g, " "),
  );
  const days = [...form.querySelectorAll("#days :checked")].map(
    (el) => +el.value,
  );
  const hours = [...form.querySelectorAll("#hours :checked")].map(
    (el) => +el.value,
  );
  if (!hours.length) return ($("error").textContent = "Choose a start time.");
  if (!alias || !teach || !learn || !days.length)
    return ($("error").textContent = "Fill every field and choose a weekday.");
  if (skill(teach) === skill(learn))
    return ($("error").textContent = "Choose two different skills.");
  if (
    state.pool.some(
      (s, i) => i !== editing && s.alias.toLowerCase() === alias.toLowerCase(),
    )
  )
    return ($("error").textContent = "Choose a unique alias.");
  state.pool[editing] = {
    alias,
    teach,
    learn,
    days,
    hours,
    wait: state.pool[editing]?.wait || 0,
  };
  $("modal").close();
  save();
};
$("remove").onclick = () => {
  state.pool.splice(editing, 1);
  $("modal").close();
  save();
};
$("cancel").onclick = () => $("modal").close();
$("list").onclick = (e) => edit(+e.target.closest("button").dataset.id);
$("help").onclick = () => $("guide").showModal();
$("add").onclick = () => edit(state.pool.length);
$("reset").onclick = () => {
  if (state.pool.length && !confirm("Clear all students in this browser?"))
    return;
  state = state.pool.length
    ? { pool: [], demo: false }
    : { pool: samples(), demo: true };
  save();
};
let reports = [];
try {
  reports = JSON.parse(localStorage.getItem("relayReports1")) || [];
} catch {}
let responses;
const labels = ["Absent", "Attended", "Helpful", "Not helpful"];
function counts() {
  const values = [...responses.values()];
  return {
    attended: values.filter((n) => n > 0).length,
    absent: values.filter((n) => n === 0).length,
    helpful: values.filter((n) => n === 2).length,
    answered: values.filter((n) => n >= 2).length,
    unknown: result.count - values.length,
  };
}
function summary(r) {
  return (
    r.attended +
    " attended · " +
    r.absent +
    " absent · " +
    r.unknown +
    " unknown · " +
    (r.answered
      ? r.helpful + "/" + r.answered + " found it helpful"
      : "No feedback")
  );
}
let feedbackPage = 0;
const circlesPerPage = 4;
function showFeedbackPage(index) {
  const groups = result.groups;
  const start = index * circlesPerPage;
  const end = Math.min(start + circlesPerPage, groups.length);
  feedbackPage = index;
  const rows = [];
  for (let j = start; j < end; j++) {
    for (const i of groups[j].ids) {
      const name = esc(state.pool[i].alias);
      const buttons = labels
        .map(
          (text, n) =>
            `<button data-id="${i}" data-value="${n}" aria-pressed="${responses.get(i) === n}">${text}</button>`,
        )
        .join("");
      rows.push(
        `<div class="response" role="group" aria-label="${name}"><b>${name}</b> · Circle ${j + 1}<br>${buttons}</div>`,
      );
    }
  }
  $("responses").innerHTML = rows.join("");
  $("responses").scrollTop = 0;
  $("feedbackNav").hidden = groups.length <= circlesPerPage;
  $("feedbackPrev").disabled = index === 0;
  $("feedbackNext").disabled = end === groups.length;
  $("feedbackRange").textContent =
    `Circles ${start + 1}–${end} of ${groups.length}`;
}
$("feedbackPrev").onclick = () => showFeedbackPage(feedbackPage - 1);
$("feedbackNext").onclick = () => showFeedbackPage(feedbackPage + 1);
$("round").onclick = () => {
  responses = new Map();
  $("roundLabel").textContent =
    (state.demo ? "Sample" : "Club") + " · " + result.count + " matched";
  showFeedbackPage(0);
  $("totals").textContent = summary(counts());
  $("feedback").showModal();
};
$("responses").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const i = +b.dataset.id,
    n = +b.dataset.value;
  if (responses.get(i) === n) responses.delete(i);
  else responses.set(i, n);
  for (const btn of b.parentElement.querySelectorAll("button"))
    btn.setAttribute("aria-pressed", responses.get(i) === +btn.dataset.value);
  $("totals").textContent = summary(counts());
};
$("back").onclick = () => $("feedback").close();
function persistReports() {
  try {
    localStorage.setItem("relayReports1", JSON.stringify(reports));
  } catch {
    alert("Report storage unavailable. Download your CSV before leaving.");
  }
}
$("complete").onclick = () => {
  reports.unshift({
    recordedUTC: new Date().toISOString(),
    source: state.demo ? "Sample" : "Club",
    mode: limit === 2 ? "Pairs" : "Trios allowed",
    students: state.pool.length,
    pairsOnly: match(state.pool, 2).count,
    matched: result.count,
    ...counts(),
  });
  reports = reports.slice(0, 50);
  persistReports();
  $("feedback").close();
  state.pool = match.nextRound(state.pool, result);
  save();
  $("reportBtn").textContent = "Round reports (" + reports.length + ")";
};
$("reportBtn").onclick = () => {
  $("reports").replaceChildren();
  for (const r of reports) {
    const row = document.createElement("div");
    row.className = "response";
    row.textContent = [
      r.source + " · " + new Date(r.recordedUTC).toLocaleString(),
      r.mode +
        " · " +
        r.matched +
        "/" +
        r.students +
        " matched · " +
        r.pairsOnly +
        " with pairs only",
      summary(r),
    ].join("\n");
    row.style.whiteSpace = "pre-line";
    $("reports").append(row);
  }
  if (!reports.length)
    $("reports").textContent = "Finish a round to see its report here.";
  $("clearReports").disabled = $("csv").disabled = !reports.length;
  $("history").showModal();
};
$("closeReports").onclick = () => $("history").close();
$("clearReports").onclick = () => {
  if (!confirm("Delete all round reports on this device?")) return;
  reports = [];
  persistReports();
  $("reportBtn").textContent = "Round reports";
  $("history").close();
};
$("csv").onclick = () => {
  const fields = Object.keys(reports[0]);
  const data = [
    fields.join(","),
    ...reports.map((r) => fields.map((f) => r[f]).join(",")),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "relay-rounds.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("invite").onclick = async () => {
  const message =
    "Relay · Circle " +
    (page + 1) +
    " · School local time\n" +
    agenda(result.groups[page]) +
    "\nPlease confirm if you can join. Bring one example to teach!";
  try {
    await navigator.clipboard.writeText(message);
    $("invite").textContent = "Invite copied ✓";
    setTimeout(() => ($("invite").textContent = "Copy invite"), 2000);
  } catch {
    $("message").value = message;
    $("manual").showModal();
    $("message").select();
  }
};
$("pairs").onclick = () => {
  limit = 2;
  render();
};
$("all").onclick = () => {
  limit = 3;
  render();
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "Relay · School local time\n\n" +
          result.groups
            .map((g, i) => "Circle " + (i + 1) + " · " + agenda(g))
            .join("\n\n"),
      ],
      { type: "text/plain" },
    ),
  );
  a.download = "relay-plan.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
render();

const sync = $("sync");
const offline = location.protocol === "file:";
$("syncBtn").onclick = () => {
  $("notice").textContent = offline
    ? "Open Relay with npm start to enable server sync."
    : "Your key is cleared when this window closes.";
  for (const id of ["loadClub", "pushClub", "key"]) $(id).disabled = offline;
  sync.showModal();
};
$("closeSync").onclick = () => sync.close();
sync.onclose = () => {
  $("key").value = "";
};
async function transfer(push) {
  const key = $("key").value.trim();
  if (!key) return ($("notice").textContent = "Enter the organizer key.");
  if (
    !confirm(
      push
        ? "Upload this roster to the club server?"
        : "Replace local changes with the server roster?",
    )
  )
    return;
  const buttons = sync.querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true));
  sync.oncancel = (e) => e.preventDefault();
  $("notice").textContent = "Connecting…";
  try {
    const res = await fetch("./api/club", {
      method: push ? "PUT" : "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: push ? JSON.stringify({ state, revision }) : undefined,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      $("notice").textContent =
        {
          401: "Check your organizer key.",
          409: "Another version exists. Local edits are safe. Export your agenda before loading the server version.",
          422: "Check student details and weekdays.",
        }[res.status] || "Sync unavailable. Run the Node server.";
      return;
    }
    const data = await res.json();
    if (!data.state)
      return ($("notice").textContent =
        "Server is empty. Save your local roster first.");
    revision = data.revision;
    state = data.state;
    plans = data.plans;
    $("syncState").textContent = "Synced · version " + revision;
    save(true);
    sync.close();
  } catch {
    $("notice").textContent =
      "Server unavailable. Check your connection and load to verify the latest version.";
  } finally {
    buttons.forEach((b) => (b.disabled = false));
    sync.oncancel = null;
  }
}
$("pushClub").onclick = () => transfer(true);
$("loadClub").onclick = () => transfer(false);

