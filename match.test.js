const match = require("./match");
const test = require("node:test"),
  assert = require("node:assert/strict");
const p = (teach, learn, days = [0]) => ({ teach, learn, days });
const trio = [p("a", "c"), p("b", "A"), p("c", "b")];
test("a third person closes an otherwise impossible swap", () => {
  assert.equal(match(trio, 2).count, 0);
  assert.deepEqual(match(trio).groups[0].ids, [0, 1, 2]);
});
test("pairwise overlap is insufficient", () =>
  assert.equal(
    match(trio.map((s, i) => ({ ...s, days: [i, (i + 1) % 3] }))).count,
    0,
  ));
test("skip tempting pair to include three", () =>
  assert.equal(match([trio[0], p("c", "a"), ...trio.slice(1)]).count, 3));
test("prefer flexible pair", () =>
  assert.deepEqual(
    match([p("a", "b", [0, 1]), p("b", "a"), p("b", "a", [0, 1])]).groups[0]
      .ids,
    [0, 2],
  ));
test("capacity and no duplicate assignments", () => {
  const r = match(Array.from({ length: 15 }, (_, i) => trio[i % 3]));
  assert.equal(new Set(r.groups.flatMap((g) => g.ids)).size, 15);
  assert.throws(() => match(Array(101)));
});

test("aliases match only at shared hours", () => {
  const pool = [
    { ...p("JS", "Maths"), hours: [14, 18] },
    { ...p("Mathematics", "JavaScript"), hours: [18] },
  ];
  assert.deepEqual(match(pool).groups[0].hours, [18]);
  pool[1].hours = [16];
  assert.equal(match(pool).count, 0);
});
test("waiting student gets next equal opportunity", () => {
  const pool = [p("a", "b"), p("b", "a"), p("b", "a")];
  const next = match.nextRound(pool, match(pool));
  assert.ok(match(next).groups[0].ids.includes(next.findIndex((s) => s.wait)));
});
test("100 students stay disjoint, trios preserve baseline", () => {
  const pool = Array.from({ length: 100 }, (_, i) => trio[i % 3]);
  const r = match(pool);
  assert.equal(r.exact, false);
  assert.equal(r.count, 99);
  assert.equal(new Set(r.groups.flatMap((g) => g.ids)).size, r.count);
  const mixed = pool.map((s, i) => (i % 5 ? s : p("c", "a")));
  assert.ok(match(mixed).count >= match(mixed, 2).count);
});
