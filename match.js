function match(pool, limit = 3) {
  if (pool.length > 15) throw Error("Maximum 15 students");
  const fits = (a, b) =>
    pool[a].teach.toLowerCase() === pool[b].learn.toLowerCase();
  const choices = pool.map(() => []);
  function add(ids) {
    const days = pool[ids[0]].days.filter((d) =>
      ids.every((i) => pool[i].days.includes(d)),
    );
    if (days.length)
      choices[ids[0]].push({
        ids,
        days,
        mask: ids.reduce((m, i) => m | (1 << i), 0),
      });
  }
  // Anchor each cycle at its smallest index to avoid rotations.
  for (let i = 0; i < pool.length; i++)
    for (let j = i + 1; j < pool.length; j++) {
      if (!fits(i, j)) continue;
      if (fits(j, i)) add([i, j]);
      if (limit === 3)
        for (let k = i + 1; k < pool.length; k++)
          if (k !== j && fits(j, k) && fits(k, i)) add([i, j, k]);
    }
  const memo = new Map([[0, { count: 0, flex: 0, groups: [] }]]);
  function solve(mask) {
    if (memo.has(mask)) return memo.get(mask);
    const bit = mask & -mask;
    let best = solve(mask ^ bit);
    for (const g of choices[31 - Math.clz32(bit)]) {
      if ((mask & g.mask) !== g.mask) continue;
      const rest = solve(mask ^ g.mask);
      const count = rest.count + g.ids.length,
        flex = rest.flex + g.days.length * g.ids.length;
      if (count > best.count || (count === best.count && flex > best.flex))
        best = { count, flex, groups: [g, ...rest.groups] };
    }
    memo.set(mask, best);
    return best;
  }
  return solve((1 << pool.length) - 1);
}
if (typeof module !== "undefined") module.exports = match;
