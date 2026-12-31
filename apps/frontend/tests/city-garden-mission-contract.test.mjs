import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildings, blocked, bounds, districts, gardenSites} from '../public/game/city-map.mjs';
import {addLuxuryLandscape} from '../public/game/city-luxury.mjs';
import {answer, quests, readProgress, xp} from '../public/game/city-life.mjs';
import {narrativeStatus} from '../public/game/city-narrative.mjs';

const ids = buildings.map(b => b.id);

test('restoring quiz results requires a visit, just like answering in game', () => {
  for (const visited of [undefined, null, 'studio', []]) {
    const p = readProgress(JSON.stringify({visited, solved: ids}), ids);
    assert.equal(narrativeStatus(p).done, 0);
    assert.equal(xp(p), 0);
  }
  const p = readProgress(JSON.stringify({
    visited: ['studio', 'studio', 'unknown'],
    solved: ['museum', 'studio', 'studio', 'unknown'],
    inspected: ['museum:0', 'studio:0', 'studio:0']
  }), ids);
  assert.deepEqual(p, {visited: ['studio'], solved: ['studio'], inspected: ['studio:0']});
  assert.equal(answer(p, 'museum', quests.museum.correct), false);
  assert.equal(answer(p, 'studio', quests.studio.correct), true);
  assert.equal(xp(p), 115);
  assert.deepEqual(readProgress(JSON.stringify(p), ids), p);
});

test('pedestrian collision matches each rendered planter and leaves the path under foliage open', () => {
  const planters = [];
  addLuxuryLandscape({
    box() {}, quad() {}, tri() {},
    prism(x, y, z, radius, height) {
      if (y === .03 && height === .39) planters.push({x, z, radius});
    }
  }, districts, bounds);
  assert.equal(new Set(planters.map(p => [p.x, p.z].join(','))).size, 4 * gardenSites.length);
  for (const {x, z, radius} of planters) {
    // Probe along Z to avoid the adjacent lamps and kiosks.
    for (const direction of [-1, 1]) {
      for (const body of [.18, .65]) {
        const edge = z + direction * (radius + body);
        assert.equal(blocked(x, edge - direction * .01, body), true, 'inside at ' + [x, edge, body]);
        assert.equal(blocked(x, edge + direction * .01, body), false, 'outside at ' + [x, edge, body]);
      }
    }
  }
});

test('garden renderers do not directly import mission logic or publish gameplay events', () => {
  // Source-level tripwire for the current ES modules, not a sandbox.
  for (const name of ['biosphere', 'garden-botany', 'luxury', 'street-polish']) {
    const url = new URL('../public/game/city-' + name + '.mjs', import.meta.url);
    const source = readFileSync(url, 'utf8');
    assert.doesNotMatch(source, /['"\x60][^'"\x60\n]*\/city(?:-life|-narrative|-culture-missions|-active-journal)?\.mjs(?:[?#][^'"\x60\n]*)?['"\x60]/, name);
    assert.doesNotMatch(source, /\b(?:dispatchEvent|postMessage)\s*\(|\bculture-city-progress-v1\b/, name);
  }
});
