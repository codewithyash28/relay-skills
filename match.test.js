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
  assert.throws(() => match(Array(16)));
});
