// node --test tools/checkout.test.mjs   (run after node tools/build.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const core = createRequire(import.meta.url)('../assets/checkout-core.js');

function value(dart) {
  if (dart === 'Bull') return 50;
  if (dart === '25') return 25;
  const n = Number(dart.slice(1));
  assert.ok(n >= 1 && n <= 20, dart);
  return { S: 1, D: 2, T: 3 }[dart[0]] * n;
}
const isDouble = (dart) => dart === 'Bull' || dart[0] === 'D';

test('every route adds up and ends on a double', () => {
  for (const [n, routes] of Object.entries(core.TABLE)) {
    for (const r of routes) {
      assert.ok(r.length >= 1 && r.length <= 3, `${n}: ${r}`);
      assert.equal(r.reduce((s, d) => s + value(d), 0), Number(n), `${n}: ${r}`);
      assert.ok(isDouble(r[r.length - 1]), `${n} must end on a double: ${r}`);
    }
  }
});

test('2 to 170 are all there except the seven bogeys', () => {
  for (let n = 2; n <= 170; n++) {
    assert.equal(n in core.TABLE, !core.BOGEYS.includes(n), String(n));
  }
});

test('answers for the cases the page has to get right', () => {
  assert.deepEqual(core.answer(170, 3).routes[0], ['T20', 'T20', 'Bull']);
  assert.deepEqual(core.answer(121, 3).routes[0], ['T20', 'T11', 'D14']);
  assert.equal(core.answer(170, 2).kind, 'noFinish');
  assert.deepEqual(core.answer(100, 2).routes[0], ['T20', 'D20']);
  assert.deepEqual(core.answer(50, 1).routes[0], ['Bull']);
  assert.equal(core.answer(159, 3).kind, 'bogey');
  assert.equal(core.answer(159, 2).kind, 'noFinish');
  assert.equal(core.answer(171, 3).kind, 'over');
  assert.equal(core.answer(1, 3).kind, 'one');
  assert.equal(core.answer(NaN, 3).kind, 'empty');
  assert.equal(core.answer(0, 3).kind, 'empty');
});

test('with fewer darts only routes that fit are offered', () => {
  for (const d of [1, 2]) {
    for (let n = 2; n <= 170; n++) {
      const a = core.answer(n, d);
      if (a.kind === 'checkout') for (const r of a.routes) assert.ok(r.length <= d, `${n}/${d}: ${r}`);
    }
  }
});

test('set-up advice is a score the darts in hand can make, leaving a good double', () => {
  // One dart, 57 left: a single 17 leaves 40, not the outer bull for 32.
  assert.deepEqual(core.leave(57, 1), { score: 17, leave: 40 });
  // One dart, 52 left: single 20 leaves 32.
  assert.deepEqual(core.leave(52, 1), { score: 20, leave: 32 });
  // One dart, 91 left: no single works, T17 (51) leaves 40.
  assert.deepEqual(core.leave(91, 1), { score: 51, leave: 40 });
  for (const d of [1, 2]) {
    for (let n = 2; n <= 170; n++) {
      const a = core.answer(n, d);
      if (a.kind !== 'noFinish' || !a.leave) continue;
      assert.equal(a.leave.score + a.leave.leave, n);
      assert.ok(a.leave.score > 0 && a.leave.score <= 60, `${n}/${d}`);
      assert.ok(core.answer(a.leave.leave, 3).kind === 'checkout');
    }
  }
});
