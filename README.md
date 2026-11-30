# Slipstream

A racing car you drive from the cockpit or from behind: one modern open-wheel single-seater on one circuit, in
the browser. Both are made up. No AI, no photographs, no recorded sounds, nothing learned.

**Where it is now.** The circuit, the car's shape and its numbers, the cameras, timing, sound and display are
here. The car itself is a placeholder (`src/vehicle.js`): it has its engine's power and gearbox, drag and
rolling resistance, and brakes at a fixed rate, but no tyres. It turns exactly where its front wheels point and
never slides, so it corners at any speed. Making it drive like the real thing is the work ahead.

**Where it's going.** The core will be a vehicle engine stepped 1,000 times a second: four tyres with their own
slip and load, weight moving under braking and cornering, downforce, the driveline and the brakes, held to
reference tables with stated tolerances.

**Scale.** One car: 798 kg with the driver, about 750 kW, 3.6 m wheelbase, eight gears (`src/car.js`). One
circuit: 4,326 m, 13 m of asphalt, sampled every 2 m, flat (`src/track.js`).

## Run it

```bash
python3 -m http.server 8794
```

Open <http://localhost:8794/web/>. **Drive** puts you on the grid in the cockpit; wait for the five red lights
to go out.

| | |
|---|---|
| throttle, brake, steer | W S A D or the arrow keys, or a gamepad (right trigger, left trigger, left stick) |
| gears | E up, Q down (or the bumpers). Shifting by hand turns off the automatic box; G turns it back on |
| camera | C: cockpit, onboard (above the airbox), chase, trackside |
| back on track | R |
| sound, pause | M, Esc |

It needs no graphics card. Without one, the browser draws in software, so the page draws fewer pixels when
frames come slowly.

Tests need Node 22, and nothing else:

```bash
npm test
```

## What's here

1. **The circuit** (`src/track.js`). Straights and constant-radius corners, laid out like a surveyor's
   description, with the curvature eased so every corner has a transition. Two straights are sized by a
   direct solve so the lap closes exactly. Under each wheel: asphalt, kerb or grass, each with its own grip and
   rolling resistance. Barriers 22 m from the centre line stop a car that reaches them.
2. **The car's numbers** (`src/car.js`). Mass, wheelbase, weight split, centre of gravity height, track widths,
   wheel size and inertia, drag and downforce areas, aero balance, steering lock, roll stiffness split, brake
   torque and bias, a torque curve to 15,000 rpm, eight ratios and a limited-slip differential. Typical of the
   class; not any real team's car.
3. **The placeholder car** (`src/vehicle.js`), as above.
4. **The page** (`web/`). The car and circuit drawn with three.js. The cockpit camera sits at the driver's eyes,
   behind the halo and the steering wheel, and the driver's head moves with the car's acceleration. Lap and
   sector timing from the start lights, a running gap to your best lap, track limits, a minimap, and an engine
   note made from the firing frequency of a six-cylinder engine at the car's rpm.

`npm test` checks the circuit (it closes, turns once round and never comes near itself), finding a point on it,
the ground under each wheel, the barriers, and the placeholder car.

## Not done yet

- **The vehicle engine**: tyres, loads, weight transfer, downforce, the driveline and brakes, and the reference
  tables to check it against.
- **Driver aids**: traction control and ABS.
- **A racing line** and a lap time to aim for.
- **Other cars**, and the slipstream behind them.
- **Suspension**, tyre temperature and wear, elevation and camber.
- **Mirrors** show nothing.

## Layout

- `src/` the circuit, the car's numbers and the placeholder car, plain ES modules shared by the page and Node
- `web/` the page: `index.html`, `app.js` (loop, cameras, timing, display), `world.js` (the circuit you see),
  `car-model.js` (the car's shape), `sound.js`, `input.js`, `style.css`, vendored three.js
- `test/` `node --test`

Licence: MIT ([LICENSE](LICENSE)). Credits: [CREDITS.md](CREDITS.md).
