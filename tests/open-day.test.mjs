import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceQuest, readQuest, openDayMissions} from '../lib/campus/open-day.ts';
import {entrances} from '../lib/campus/walk-math.mjs';

test('Open Day advances in route order and duplicate completions never earn another stamp', () => {
  assert.equal(advanceQuest(0, 'library'), 0);
  assert.equal(advanceQuest(0, 'hall'), 1);
  assert.equal(advanceQuest(1, 'hall'), 1);
  assert.equal(advanceQuest(1, 'library'), 2);
  assert.equal(advanceQuest(2, 'canteen'), 3);
  assert.equal(advanceQuest(3, 'canteen'), 3);
});

test('saved quest progress accepts only valid checkpoints and targets have campus entrances', () => {
  for (const saved of ['0', '1', '2', '3']) assert.equal(readQuest(saved), Number(saved));
  for (const broken of [null, '', '04', '-1', '4', '2.5', 'hall']) assert.equal(readQuest(broken), null);
  assert.equal(new Set(openDayMissions.map(mission => mission.placeId)).size, 3);
  for (const mission of openDayMissions) assert.ok(entrances.some(entrance => entrance.id === mission.placeId));
});
