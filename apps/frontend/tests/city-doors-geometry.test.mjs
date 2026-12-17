// Door geometry context regression — load alongside culture-city suite.
// Ensures entrance door API is present for scenery evaluation (PR #755).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildings,
  entranceDoorPlane,
  entranceStyles,
  entranceStyle,
  entranceDoorOpening,
  entranceDoorNear,
  entranceDoorStep,
  crossedEntrance
} from '../public/game/city-map.mjs';
import * as life from '../public/game/city-life.mjs';

test('door API exports required by geometry evaluation ctx', () => {
  assert.equal(typeof entranceDoorPlane, 'function');
  assert.equal(typeof entranceStyle, 'function');
  assert.equal(typeof entranceDoorOpening, 'function');
  assert.equal(typeof entranceDoorNear, 'function');
  assert.equal(typeof entranceDoorStep, 'function');
  assert.equal(typeof crossedEntrance, 'function');
  assert.deepEqual(
    Object.keys(entranceStyles).sort(),
    ['artistic', 'futuristic', 'gothic', 'industrial', 'medieval', 'modern', 'monumental', 'portal'].sort()
  );
});

test('animated facade doors open by proximity and direct crossing enters without a portal', () => {
  assert.equal(buildings.length, 48);
  assert.equal(Object.keys(life.placePrograms).length, 48);
  for (const b of buildings) {
    const kind = entranceStyle(b);
    assert(entranceStyles[kind], b.id + ' missing style');
    const plane = entranceDoorPlane(b);
    assert(Number.isFinite(plane));
    assert(plane < b.door.z);
    assert(entranceDoorNear(b, { x: b.door.x, z: b.door.z }));
    assert(!entranceDoorNear(b, { x: b.door.x + 8, z: b.door.z + 8 }));
    const sec = entranceStyles[kind].seconds;
    assert.equal(entranceDoorOpening(0, sec, true, false, sec), 1);
    assert.equal(entranceDoorOpening(1, sec, false, false, sec), 0);
    assert.equal(entranceDoorOpening(0, 1, true, true), 1);
    const from = { x: b.door.x, z: b.door.z + 0.4 };
    const toward = { x: b.door.x, z: b.door.z - 1.6 };
    const blockedStep = entranceDoorStep(b, from, toward, 0);
    assert(
      blockedStep.z >= entranceDoorPlane(b) + 0.65 - 0.02 ||
        Math.abs(blockedStep.x - b.door.x) > 0.7
    );
    assert.equal(entranceDoorStep(b, from, toward, 1).z, toward.z);
  }
  const sample = buildings.find((b) => b.id === 'studio') || buildings[0];
  const entered = crossedEntrance(
    { x: sample.door.x, z: sample.door.z + 0.2 },
    { x: sample.door.x, z: sample.door.z - 1.4 }
  );
  assert.equal(entered?.id, sample.id);
  assert.equal(
    crossedEntrance(
      { x: sample.door.x + 3, z: sample.door.z + 0.2 },
      { x: sample.door.x + 3, z: sample.door.z - 1.4 }
    ),
    null
  );
});
