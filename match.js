const skillNames = new Map([
  ["js", "javascript"],
  ["ts", "typescript"],
  ["py", "python"],
  ["maths", "math"],
  ["mathematics", "math"],
  ["bio", "biology"],
  ["chem", "chemistry"],
]);
function skill(text) {
  const name = text.trim().toLowerCase().replace(/\s+/g, " ");
  return skillNames.get(name) ?? name;
}
function match(pool, limit = 3) {
  if (pool.length > 100) throw Error("Maximum 100 students");
  const exact = pool.length <= 15;
  const offers = pool.map((s) => skill(s.teach)),
    needs = pool.map((s) => skill(s.learn));
  const choices = pool.map(() => []);
  function add(ids) {
    const shared = (key, defaults) =>
      (pool[ids[0]][key] ?? defaults)
        .filter((v) => ids.every((i) => (pool[i][key] ?? defaults).includes(v)))
        .sort((a, b) => a - b);
    const days = shared("days", []);
    if (!days.length) return;
    const hours = shared("hours", [16]);
    if (!hours.length) return;
    choices[ids[0]].push({
      ids,
      days,
      hours,
      wait: ids.reduce((n, i) => n + (pool[i].wait || 0), 0),
      flex: days.length * hours.length * ids.length,
    });
  }
  for (let i = 0; i < pool.length; i++)
    for (let j = i + 1; j < pool.length; j++) {
      if (offers[i] !== needs[j]) continue;
      if (offers[j] === needs[i]) add([i, j]);
      if (limit === 3)
        for (let k = i + 1; k < pool.length; k++)
          if (k !== j && offers[j] === needs[k] && offers[k] === needs[i])
            add([i, j, k]);
    }
  const empty = () => ({ count: 0, wait: 0, flex: 0, groups: [], exact });
  const better = (a, b) =>
    a.count - b.count || a.wait - b.wait || a.flex - b.flex;
  if (!exact) {
    // Include a pairs-only baseline so enabling trios cannot reduce coverage.
    const candidates = choices.flat();
    const degree = pool.map(() => 0);
    for (const g of candidates) for (const i of g.ids) degree[i]++;
    for (const g of candidates)
      g.rarity = Math.min(...g.ids.map((i) => degree[i]));
    function greedy(groups) {
      const plan = empty(),
        used = new Set();
      for (const g of groups) {
        if (g.ids.some((i) => used.has(i))) continue;
        g.ids.forEach((i) => used.add(i));
        plan.groups.push(g);
        plan.count += g.ids.length;
        plan.wait += g.wait;
        plan.flex += g.flex;
      }
      return plan;
    }
    const rank = (a, b) => b.wait - a.wait || b.flex - a.flex;
    const plans = [
      limit === 3
        ? match(pool, 2)
        : greedy(candidates.filter((g) => g.ids.length === 2).sort(rank)),
      greedy(candidates.sort((a, b) => a.rarity - b.rarity || rank(a, b))),
      greedy(
        candidates.sort((a, b) => b.ids.length - a.ids.length || rank(a, b)),
      ),
      greedy(candidates.sort(rank)),
    ];
    return plans.reduce((a, b) => (better(a, b) >= 0 ? a : b));
  }
  // The lowest remaining student either waits or joins one compatible group.
  const memo = new Map([[0, empty()]]);
  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask);
    const bit = mask & -mask;
    let best = solve(mask ^ bit);
    for (const g of choices[31 - Math.clz32(bit)]) {
      const bits = g.ids.reduce((m, i) => m | (1 << i), 0);
      if ((mask & bits) !== bits) continue;
      const rest = solve(mask ^ bits);
      const score = {
        count: rest.count + g.ids.length,
        wait: rest.wait + g.wait,
        flex: rest.flex + g.flex,
      };
      if (better(score, best) > 0)
        best = { ...score, groups: [g, ...rest.groups], exact };
    }
    memo.set(mask, best);
    return best;
  }
  return solve((1 << pool.length) - 1);
}
match.skill = skill;
match.nextRound = (pool, plan) => {
  const matched = new Set(plan.groups.flatMap((g) => g.ids));
  return pool.map((s, i) => ({
    ...s,
    wait: matched.has(i) ? 0 : Math.min(999, (s.wait || 0) + 1),
  }));
};
if (typeof module !== "undefined") module.exports = match;
