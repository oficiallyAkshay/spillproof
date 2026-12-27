// One group of ways of the planted-leak table: the push check and the commit check, each cell printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WAYS, KIND_NAMES, cells, commitCell, table } from './matrix.mjs';

export function runGroup(group) {
  test(`push table, ${group.join(', ')}: every kind is caught at the place of its way, and the push without the plant passes`, () => {
    const results = {}; const missed = [];
    for (const way of group) {
      const r = cells(way);
      for (const kind of KIND_NAMES) { results[`${way}/${kind}`] = r[kind]; if (r[kind].state === 'missed') missed.push(`${way}/${kind}: ${r[kind].why}`); }
    }
    const count = (s) => Object.values(results).filter((r) => r.state === s).length;
    console.log(`${table(results, group)}\ncaught ${count('caught')}, cannot ${count('cannot')}, missed ${count('missed')}`);
    assert.deepEqual(missed, []);
    for (const way of group) assert.ok(KIND_NAMES.some((k) => results[`${way}/${k}`].state === 'caught'), `${way} caught nothing`);
  });

  test(`commit check, ${group.join(', ')}: each way it reads is caught with file and line; the others say why not`, () => {
    const missed = []; let caught = 0;
    for (const way of group) {
      if (!WAYS[way].commit) { assert.ok(WAYS[way].commitWhy, `${way} has no reason`); continue; }
      for (const kind of KIND_NAMES) {
        const r = commitCell(way, kind);
        if (r.state === 'missed') missed.push(`${way}/${kind}: ${r.why}`); else if (r.state === 'caught') caught++;
      }
    }
    console.log(`commit check: caught ${caught}, missed ${missed.length}`);
    assert.deepEqual(missed, []);
  });
}
