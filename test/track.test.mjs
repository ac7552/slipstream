import assert from "node:assert/strict";
import { test } from "node:test";
import { CAR } from "../src/car.js";
import { newCar, shift, step } from "../src/vehicle.js";
import { CIRCUIT, HALF_WIDTH, RUNOFF, STEP, SURFACES, barrier, buildTrack, locate, surfaceAt } from "../src/track.js";

const close = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b} (tolerance ${tol})`);

test("the circuit closes on itself, turns once round, and never comes near itself", () => {
  const t = buildTrack();
  close(t.heading[t.n - 1] + t.curvature[t.n - 1] * STEP, -2 * Math.PI, 1e-9, "total turn (clockwise)");
  const end = t.points[t.n - 1], h = t.heading[t.n - 1] + t.curvature[t.n - 1] * STEP;
  close(Math.hypot(end[0] + STEP * Math.cos(h), end[1] + STEP * Math.sin(h)), 0, 0.05, "gap at the start line");
  for (const L of t.openStraights) assert.ok(L > 100, `open straight ${L} m`);
  close(t.length, 4326, 2, "lap length");
  // Parts of the lap more than 300 m apart along it stay further apart than both run-off areas.
  for (let i = 0; i < t.n; i += 5) for (let j = i + 150; j < t.n; j += 5) {
    if (t.n - (j - i) < 150) continue;
    const d = Math.hypot(t.points[i][0] - t.points[j][0], t.points[i][1] - t.points[j][1]);
    assert.ok(d > 2 * RUNOFF + 20, `${i * STEP} m and ${j * STEP} m are ${d.toFixed(1)} m apart`);
  }
  assert.equal(CIRCUIT.filter((s) => s[0] === "straight" && s[1] === null).length, 2, "two open straights");
});

test("locating a point finds the right sample, distance along the lap and offset", () => {
  const t = buildTrack();
  const h = t.heading[700], p = t.points[700];
  const loc = locate(t, p[0] - 3 * Math.sin(h), p[1] + 3 * Math.cos(h));
  assert.equal(loc.i, 700);
  close(loc.s, 1400, 0.01, "distance along the lap");
  close(loc.lateral, 3, 0.001, "3 m to the left");
  assert.equal(locate(t, p[0], p[1], 690).i, 700, "the same with a hint");
});

test("the ground: asphalt on the track, kerbs only at corners, grass beyond", () => {
  const t = buildTrack();
  const inCorner = t.corner.indexOf(true), onStraight = t.corner.indexOf(false);
  assert.equal(surfaceAt(t, { i: inCorner, lateral: HALF_WIDTH - 0.5 }), SURFACES.track);
  assert.equal(surfaceAt(t, { i: inCorner, lateral: -(HALF_WIDTH + 0.5) }), SURFACES.kerb);
  assert.equal(surfaceAt(t, { i: onStraight, lateral: HALF_WIDTH + 0.5 }), SURFACES.grass);
  assert.equal(surfaceAt(t, { i: inCorner, lateral: HALF_WIDTH + 5 }), SURFACES.grass);
});

test("the barrier stops a car that reaches it and keeps it on the track side", () => {
  const t = buildTrack();
  const i = 100, h = t.heading[i], p = t.points[i];
  const s = newCar({ x: p[0] - Math.sin(h) * (RUNOFF + 1), y: p[1] + Math.cos(h) * (RUNOFF + 1), heading: h + 0.3, speed: 60 });
  const hit = barrier(t, s);
  assert.ok(hit.hit, "a hit");
  assert.ok(Math.abs(locate(t, s.x, s.y).lateral) < RUNOFF, "back inside");
  assert.ok(Math.hypot(s.vx, s.vy) < 60 * 0.31, "most of the speed gone");
  assert.equal(barrier(t, newCar({ x: p[0], y: p[1], heading: h })).hit, false, "no hit on the track");
});

test("the placeholder car: still at rest, faster with throttle, stopped by the brakes, and shifts", () => {
  const s = newCar();
  for (let k = 0; k < 2000; k++) step(s, { throttle: 0, brake: 0, steer: 0 });
  assert.equal(s.x, 0, "no creep");
  for (let k = 0; k < 5000; k++) step(s, { throttle: 1, brake: 0, steer: 0 });
  assert.ok(s.vx > 30 && s.gear > 1, "accelerates and shifts up");
  for (let k = 0; k < 5000; k++) step(s, { throttle: 0, brake: 1, steer: 0 });
  assert.equal(s.vx, 0, "stopped");
  const m = newCar({ auto: false });
  shift(m, 1); assert.equal(m.gear, 2);
  for (let k = 0; k < 10; k++) shift(m, 1);
  assert.equal(m.gear, CAR.gears.length, "no gear past the top");
});
