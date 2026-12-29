const test = require("node:test"),
  assert = require("node:assert/strict");
const create = require("./server");
const key = "x".repeat(40);
const state = {
  demo: false,
  pool: [
    { alias: "A", teach: "Art", learn: "Math", days: [1] },
    { alias: "B", teach: "Math", learn: "Art", days: [1] },
  ],
};
async function setup(t) {
  const server = create(":memory:", key);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  return (body, token = key, path = "/api/club") =>
    fetch("http://127.0.0.1:" + server.address().port + path, {
      method: body ? "PUT" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: body && JSON.stringify(body),
    });
}
test("private API and restricted static files", async (t) => {
  const call = await setup(t);
  assert.equal((await call(null, "wrong")).status, 401);
  assert.equal((await call(null, key, "/data/club.sqlite")).status, 404);
});
test("reject invalid or oversized rosters", async (t) => {
  const call = await setup(t);
  for (const pool of [
    [null],
    [{ ...state.pool[0], hours: [25] }],
    [{ ...state.pool[0], wait: -1 }],
    Array(101).fill(state.pool[0]),
    [state.pool[0], state.pool[0]],
    [{ ...state.pool[0], days: [8] }],
  ])
    assert.equal(
      (await call({ revision: 0, state: { ...state, pool } })).status,
      422,
    );
  assert.equal((await call({ x: "a".repeat(66000) })).status, 413);
});
test("concurrent writes preserve one revision and return both plans", async (t) => {
  const call = await setup(t);
  const writes = await Promise.all(
    [0, 1].map(() => call({ revision: 0, state })),
  );
  assert.deepEqual(writes.map((r) => r.status).sort(), [200, 409]);
  const saved = await (await call()).json();
  assert.deepEqual(saved.state, state);
  assert.equal(saved.revision, 1);
  assert.deepEqual(
    saved.plans.map((p) => p.count),
    [2, 2],
  );
});
