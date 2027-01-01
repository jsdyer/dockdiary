import assert from 'node:assert/strict';
import test from 'node:test';
import {compareRides} from '../web/mobi.mjs';

test('Vancouver e-bike example charges one extra unlock and the same pass rate', () => {
  assert.deepEqual(compareRides('ebike', 20, 20), {
    total: 40, pay: {one: 1848, two: 2058, difference: 210},
    pass: {one: 1218, two: 1218, difference: 0},
  });
  assert.deepEqual(compareRides('ebike', 1, 39, false), {
    total: 40, pay: {one: 1760, two: 1960, difference: 200},
    pass: {one: 1160, two: 1160, difference: 0},
  });
});

test('Monthly classic allowance restarts for each completed ride, including uneven legs', () => {
  assert.deepEqual(compareRides('classic', 20, 20, false), {
    total: 40, pay: {one: 1285, two: 1410, difference: 125},
    pass: {one: 290, two: 0, difference: -290},
  });
  assert.equal(compareRides('classic', 10, 20).pass.one, 0);
  assert.equal(compareRides('classic', 30, 1, false).pass.one, 29);
  assert.equal(compareRides('classic', 30, 30).pass.two, 0);
  assert.equal(compareRides('classic', 20, 20).pass.one, 305);
  assert.equal(compareRides('classic', 40, 35, false).pass.two, 15 * 29);
});

test('Comparison requires one continuous rental within the operator limit and two valid legs', () => {
  assert.equal(compareRides('classic', 950, 10).total, 960);
  for (const bad of [0, -1, 2.25, Infinity, NaN, '10', 951]) {
    assert.throws(() => compareRides('ebike', bad, 10), RangeError);
    assert.throws(() => compareRides('ebike', 10, bad), RangeError);
  }
  assert.throws(() => compareRides('scooter', 20, 20), RangeError);
});
