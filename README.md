# Motor Noise & RPM Filter Calculator

Motor noise and RPM filter calculator for Betaflight: harmonics from KV, battery and prop, RPM filter coverage, aliasing check, eRPM to RPM and CLI lines.

This is the maths behind the free [Motor Noise & RPM Filter Calculator](https://fpvdrone.racing/tools/motor-noise-filter-calculator) on fpvdrone.racing, published as plain TypeScript with tests so anyone can read it, check it and reuse it. Results are available in English and Romanian.

**Use it online:** <https://fpvdrone.racing/tools/motor-noise-filter-calculator>

## Estimates only

This calculator estimates where motor noise sits from KV, voltage and a load factor. Real RPM depends on the propeller, battery sag and airspeed. Use it as a starting point, confirm with a blackbox log, and check motor temperature after a short hover whenever you change filters. We accept no liability for damage that follows from using this result.

- The calculator does not suggest lowpass cutoffs and never tells you to turn a filter off. A wrong change there can overheat motors.
- Frame resonance, worn bearings, bent shafts and prop wash are not included.
- Names and defaults are read from the source code of Betaflight 2026.12.2. The RPM filter settings are the same in 4.5.2; other versions can differ. INAV and ArduPilot are not covered.
- The limits of 100, 150 and 250 Hz in the warnings are working values of this calculator.

Any app built on this code should show this note and the limitations next to the result, as the site does. The report returns both.

## Use it

The package is not on npm. Clone and build:

```sh
git clone https://github.com/fpvdroneracing/motor-noise-filter-calculator.git
cd motor-noise-filter-calculator
npm install
npm run build
node examples/run.mjs
```

`examples/run.mjs`:

```js
import { erpmLine, noiseReport } from "../dist/index.js";

const r = noiseReport({ kv: 1950, cells: 6, loop: 3200 });
for (const line of [r.tableHead, ...r.table]) console.log(line.join(" | "));
console.log("");
for (const row of r.rows) console.log(`${row.label}: ${row.value}`);
console.log("");
for (const c of r.checks) console.log(`- ${c.text}`);
console.log(`\n${r.cliTitle}\n${r.cli}`);
console.log(`\n257985 eRPM with 14 poles: ${erpmLine(257985, 14).text}`);
console.log(`\n${r.estimate} ${r.disclaimer}`);
```

Output:

```
Harmonic | At idle, Hz | At 40% throttle, Hz | At max, Hz | RPM filter follows it | Status
1× (fundamental) | 50 | 276 | 614 | Yes | OK
2× | 100 | 551 | 1,229 | Yes | OK
3× · blade pass | 150 | 827 | 1,843 | Yes | ALIAS, max at 1,357 Hz

No-load RPM: 49,140
Max RPM: 36,855
Idle RPM: 3,000
eRPM at max: 257,985
DShot telemetry value at max (eRPM / 100): 2,580

- RPM filter is on. The base settings are in the CLI block below.
- At idle the fundamental is below 100 Hz, where the RPM filter does not act. The notch starts at 6,000 RPM and reaches full strength at 9,000 RPM. This is normal for most builds.
- Warning: The top of 3× goes above the Nyquist limit of 1,600 Hz. At max RPM it is reflected to about 1357 Hz, where the notch does not look for it. A higher PID loop rate moves the limit up, if your gyro and flight controller support it.

CLI for Betaflight 2026.12
set dshot_bidir = ON
set motor_poles = 14
set rpm_filter_harmonics = 3
save

257985 eRPM with 14 poles: 36,855 RPM = 614 Hz

Estimate only. Confirm with a blackbox log and check motor temperature after any filter change. This calculator estimates where motor noise sits from KV, voltage and a load factor. Real RPM depends on the propeller, battery sag and airspeed. Use it as a starting point, confirm with a blackbox log, and check motor temperature after a short hover whenever you change filters. We accept no liability for damage that follows from using this result.
```

`noiseReport(input, locale)` returns the table of harmonics, the values, the checks, the CLI lines, the limitations and the note. Missing fields take the defaults of the page, a 5-inch quad on 6S. If a field is not valid, `ok` is `false` and `fields` says what to fix.

| Field | Meaning |
|---|---|
| `kv`, `cells`, `cellV` | Motor KV, cells in series, volts per cell (4.2) |
| `load` | Share of the no-load RPM reached with a prop, 0.5–0.95 (0.75) |
| `maxRpm` | Max RPM from a log or a thrust test. Replaces KV, cells and load |
| `idle` | Idle RPM (3000) |
| `blades`, `poles` | Prop blades, 2–6 (3) and motor poles (14) |
| `loop` | PID loop rate: 8000, 4000, 3200, 2000 or 1600 Hz (4000) |
| `rpmFilter`, `harmonics` | RPM filter on or off (on) and its harmonics, 1–3 (3) |
| `throttle` | Throttle marker, 0–100% (40) |

The calculator never suggests raising a filter cutoff or switching a filter off. Betaflight names and defaults are in [`src/bf-defaults.ts`](src/bf-defaults.ts), read from the firmware source.

## How it works

### How to read the chart

- **Blue bars**: the range of each harmonic from idle to max RPM. A filled bar is followed by the RPM filter, an outlined bar is not.
- **Hatched part**: noise above the Nyquist limit. The dashed mark shows where noise at max RPM appears after reflection.
- **White triangle**: the frequency at the chosen throttle. RPM does not grow evenly with throttle on a real motor, so read it as approximate.
- **Grey strips**: the control band up to 100 Hz (a working value of this calculator) and the default cutoff ranges of the first D-term and gyro lowpass filters in Betaflight 2026.12.

### Where motor noise comes from

A motor and prop that are slightly out of balance shake the frame once per turn. At 30 000 RPM that is 500 times per second, or 500 Hz. This is the fundamental, 1×.

The same motor also makes noise at two and three times that frequency. Each blade adds a push of its own, so a three-blade prop is felt at 3×. The calculator marks that harmonic as blade pass.

Max RPM is KV × cells × cell voltage × load factor. The load factor is the share of no-load RPM the motor reaches with a prop. The default of 0.75 is on the high side, so the bars show the upper limit. If you have a thrust test or a log, enter max RPM directly.

### RPM filter basics

With bidirectional DShot the ESC reports the speed of every motor, and Betaflight puts narrow notches exactly on the noise. It needs the right pole count: with a wrong number the notches sit at the wrong frequency.

The notch does not act below 100 Hz (rpm_filter_min_hz) and fades in up to 150 Hz. That is 6000 and 9000 RPM for the fundamental. Many quads idle below that, and it is normal.

The filter also stops following a motor above 48% of the PID loop rate: 3840 Hz at 8 kHz, 1920 Hz at 4 kHz.

### Aliasing explained

Filters see the gyro signal at the PID loop rate. Anything above half that rate, the Nyquist limit, folds back and looks like a lower frequency. At 3.2 kHz a 1843 Hz harmonic appears at 1357 Hz.

It becomes a problem when the noise reaches the loop rate itself, because it then folds back close to 0 Hz, where the controller works. Small motors with very high KV can get there with the third harmonic.

Betaflight filters the gyro before it reduces the rate, so part of this noise is removed earlier. The calculator shows the worst case.

Sources:

- [Betaflight 2026.12.2: RPM filter code](https://github.com/betaflight/betaflight/blob/2026.12.2/src/main/flight/rpm_filter.c)
- [Betaflight 2026.12.2: RPM filter defaults](https://github.com/betaflight/betaflight/blob/2026.12.2/src/main/pg/rpm_filter.c)
- [Betaflight 2026.12.2: gyro filter defaults](https://github.com/betaflight/betaflight/blob/2026.12.2/src/main/sensors/gyro.h)
- [Betaflight 2026.12.2: D-term filter defaults](https://github.com/betaflight/betaflight/blob/2026.12.2/src/main/flight/pid.h)
- [Mini Quad Test Bench: motor test data](https://www.miniquadtestbench.com/)

## How the numbers are checked

```sh
npm test
```

- `src/motor-noise.test.ts` checks the formulas, the limits of the RPM filter and the aliasing cases.
- `test/site.test.ts` compares the package with the live calculator: the fixture file holds what fpvdrone.racing showed for 6 inputs in each language, and the package must return the same lines.

## Related

All nine calculators, an MCP server for AI assistants and a Chrome extension live in [fpv-calculators](https://github.com/fpvdroneracing/fpv-calculators). The other tools on their own:

- [ND Filter Calculator for Drone Video](https://github.com/fpvdroneracing/nd-filter-calculator)
- [GSD Calculator for Drone Mapping](https://github.com/fpvdroneracing/gsd-calculator)
- [FPV Range Calculator](https://github.com/fpvdroneracing/fpv-range-calculator)
- [Drone Flight Time Calculator](https://github.com/fpvdroneracing/drone-flight-time-calculator)
- [Motor KV Calculator: KV to RPM and Tip Speed](https://github.com/fpvdroneracing/motor-kv-calculator)
- [LiPo Battery Calculator](https://github.com/fpvdroneracing/lipo-battery-calculator)
- [Thrust-to-Weight Ratio Calculator for Drones](https://github.com/fpvdroneracing/thrust-to-weight-calculator)
- [FPV Frequency & IMD Calculator](https://github.com/fpvdroneracing/fpv-imd-calculator)
- [FPV Line of Sight Map](https://github.com/fpvdroneracing/fpv-line-of-sight)

## Privacy

The code runs where you run it. It makes no network requests, reads no files and stores nothing.

## Licence

[MIT](LICENSE)
