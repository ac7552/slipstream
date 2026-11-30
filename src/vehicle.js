// A placeholder car, so the page can be driven while the real vehicle engine is built. It moves like a toy:
// the throttle pushes with the engine's power, the brakes slow it at a fixed rate, drag and rolling
// resistance hold it back, and it turns exactly as the front wheels point, with no tyres, no grip limit and no
// sliding. The state carries the fields the page reads (wheel spin, loads, slip) so the real engine can drop in.
import { CAR, G, drag, rpmFromWheel, torqueAt } from "./car.js";

export const DT = 0.001; // s
const STEER_RATE = 1.2; // rad/s at the road wheels
const SHIFT_TIME = 0.04; // s
const UPSHIFT_RPM = 14200, DOWNSHIFT_RPM = 9000;
const BRAKE_DECEL = 40; // m/s^2 at full pedal
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function newCar({ x = 0, y = 0, heading = 0, speed = 0, gear = 1, auto = true } = {}) {
  const w = speed / CAR.wheelRadius;
  return {
    x, y, heading, vx: speed, vy: 0, r: 0, omega: [w, w, w, w], steer: 0, gear, auto, shiftTimer: 0, sinceShift: 1,
    rpm: CAR.idleRpm, ax: 0, ay: 0, t: 0,
    loads: [0, 0, 0, 0].map(() => (CAR.mass * G) / 4), slip: [0, 0, 0, 0], angle: [0, 0, 0, 0], force: [[0, 0], [0, 0], [0, 0], [0, 0]],
  };
}

export function shift(s, dir) {
  const g = clamp(s.gear + dir, 1, CAR.gears.length);
  if (g !== s.gear) { s.gear = g; s.shiftTimer = SHIFT_TIME; s.sinceShift = 0; }
}

// One step. input: { throttle 0..1, brake 0..1, steer -1..1 (left positive) }.
// surfaceAt(x, y): the ground under a point, { grip, rolling }; only its rolling resistance is used here.
export function step(s, input, dt = DT, surfaceAt = null) {
  const throttle = clamp(input.throttle || 0, 0, 1), brake = clamp(input.brake || 0, 0, 1);
  const target = clamp(input.steer || 0, -1, 1) * CAR.maxSteer;
  s.steer += clamp(target - s.steer, -STEER_RATE * dt, STEER_RATE * dt);
  if (s.shiftTimer > 0) s.shiftTimer -= dt;
  s.sinceShift += dt;

  const v = Math.max(0, s.vx), wheel = v / CAR.wheelRadius;
  if (s.auto && s.sinceShift > 0.25) {
    if (s.gear < CAR.gears.length && rpmFromWheel(wheel, s.gear) > UPSHIFT_RPM) shift(s, 1);
    else if (s.gear > 1 && rpmFromWheel(wheel, s.gear) < DOWNSHIFT_RPM) shift(s, -1);
  }
  s.rpm = Math.max(CAR.idleRpm, Math.min(CAR.limiterRpm, rpmFromWheel(wheel, s.gear)));
  if (s.gear === 1 && throttle > 0.02) s.rpm = Math.max(s.rpm, CAR.idleRpm + (CAR.launchRpm - CAR.idleRpm) * throttle);

  const push = s.shiftTimer > 0 ? 0 : (throttle * torqueAt(s.rpm) * CAR.gears[s.gear - 1] * CAR.efficiency) / CAR.wheelRadius;
  const rolling = surfaceAt ? surfaceAt(s.x, s.y).rolling : CAR.rollingResistance;
  const resist = drag(v) + (v > 0 ? rolling * CAR.mass * G : 0);
  const a = (push - resist) / CAR.mass - brake * BRAKE_DECEL;

  s.vx = Math.max(0, s.vx + a * dt);
  s.vy = 0;
  s.r = (s.vx * Math.tan(s.steer)) / CAR.wheelbase;
  s.heading += s.r * dt;
  s.x += s.vx * Math.cos(s.heading) * dt;
  s.y += s.vx * Math.sin(s.heading) * dt;
  s.ax = a;
  s.ay = s.vx * s.r;
  s.omega = s.omega.map(() => s.vx / CAR.wheelRadius);
  s.t += dt;
  return s;
}

export const speedKmh = (s) => Math.hypot(s.vx, s.vy) * 3.6;
