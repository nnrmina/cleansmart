# SmartClean 3D — Industrial SCADA / HMI Digital Twin Simulation

**SmartClean 3D** is an interactive 3D industrial digital twin and professional SCADA/HMI operator workstation simulating a miniature automated parts-cleaning production line with three sequential or parallel processing stages:

1. **Yuma / Washing** (`P-101`, `TK-101` — default `10 s` @ `40 °C`)
2. **Durulama / Rinsing** (`SV-201`, `TK-201` — default `6 s` @ `25 °C`)
3. **Qurutma / Drying** (`FN-301`, `HT-301` — default `8 s` @ `60 °C`)

> **Live Demo (GitHub Pages):** `https://nnrmina.github.io/cleansmart/` *(auto-deployed via GitHub Actions on every push to `main`)*

---

## Core Capabilities

### 1. Realistic 3D Industrial Factory (Three.js + React Three Fiber + Drei)
- **5 Physical Sections:** Input Conveyor + 6-Axis Robot Loader (`RB-01`), Washing Chamber (`P-101` + `TK-101`), Rinsing Chamber (`SV-201` + `TK-201`), Drying Chamber (`FN-301` + `HT-301`), and Output Conveyor + Optical Laser Quality Control Scanner (`QC-401`) with 3D Reject Bin.
- **Interactive Hinged Safety Doors:** Click any chamber's chrome inspection door handle (or toggle via the HUD) to swing the door open — triggering real PLC door-interlock protection.
- **Dynamic Process Visuals:** Moving cleated conveyor belt with 34 rotating rollers (`M-001`), machined alloy parts (`flange`, `housing`, `gear`) whose surface cleanliness/wetness/warmth evolve dynamically, instanced pressurized wash jets, fine clean-water rinse mist, swirling hot-air convection particles, rising steam wisps, spinning industrial fans, and glowing heating coils.
- **13 Visual 3D Sensors & Electrical Cabinet (`MCC-01`):** Toggleable photoelectric sensor beams, 3-tier Andon stack warning light, clickable 3D Emergency Stop pedestal, 7 smooth camera presets, hover readouts, and clickable equipment technical specs.

### 2. Deterministic Automation Engine & Safety Interlocks
- **12-State Finite State Machine:** `IDLE`, `LOADING`, `WASHING`, `TRANSFER_TO_RINSE`, `RINSING`, `TRANSFER_TO_DRY`, `DRYING`, `UNLOADING`, `COMPLETED`, `PAUSED`, `ERROR`, `EMERGENCY_STOP`.
- **Dual Line Modes:** Standard **Sequential (`SEQ 1x`)** mode and high-throughput **Parallel (`PAR 3x`)** mode running all 3 chambers concurrently.
- **Hard PLC Interlocks:** Mutual exclusion between `P-101` and `SV-201` in sequential mode; thermal interlock cutting `HT-301` if `FN-301` stalls, `S12` fails/sticks, or temp reaches `90 °C`; dry-run pump protection below `20%` water level; inspection door interlocks; and hardwired `E-STOP` override.

### 3. Professional Industrial SCADA / HMI Workstation
- **Industrial Graphite Design System (`#171C22` / `#222A32` / `#262F38` / `#394550`):** Compact Siemens WinCC-style operator workstation with bilingual **`AZ | EN`** toggle and zero decorative clutter.
- **11 Bottom Process Workbench Modules:**
  1. **Process Overview:** 5-stage pipeline tracker & stage countdown/elapsed timers.
  2. **Live Trends:** Real-time Recharts graphs of 8 live engine metrics (`°C`, `%`, `bar`, `L/min`, `m³/h`) with `30s`/`60s`/`120s`/`300s` windows.
  3. **P&ID Schematic:** Animated live SVG pipe/vessel flow diagram — click any station to focus the 3D camera.
  4. **Recipe Management:** Built-in & custom recipes (save, load, duplicate, delete) with strict safety parameter validation.
  5. **Sensor Diagnostics:** 13-channel health monitoring (`NORMAL`, `SIGNAL_LOSS`, `STUCK_SIGNAL`, `OUT_OF_RANGE`, `DELAYED_SIGNAL`) directly coupled to safety logic.
  6. **Maintenance Dashboard:** Operating hours, activations, fault counts, and service recommendations for `P-101`, `SV-201`, `M-001`, `FN-301`, `HT-301`, explicitly separating simulated runtime schedules (`[SIM]`) from live PLC fault diagnostics (`[PLC]`).
  7. **Persistent Production History:** Detailed table (serial, recipe, stage durations, peak temps, cleanliness, wetness, cycle duration, status, fault reason) saved in `localStorage` with CSV export.
  8. **Analytics & OEE:** Live `OEE` (`Availability × Performance × Quality`), power (`kW`), energy (`kWh`), water (`L`), estimated cost (`AZN`), `CO₂`, Recharts charts, CSV exports, and printable **PDF Engineering Report**.
  9. **Fault Diagnostics Lab:** 9 injectable failure scenarios + `QC-401` Reject Test + Alarm acknowledgement & PLC reset.
  10. **Event Log:** Filterable timestamped process log with CSV export.
  11. **Engineering Validation Suite:** All **22 automated tests** runnable directly inside the browser.
- **Procedural Web Audio Sound Engine:** 100% offline synthesized conveyor, spray, fan, QC chime, and fault siren audio.
- **Guided Presentation Tour & Keyboard Shortcuts:**
  - `Space` — Start / Pause / Resume
  - `Esc` — Emergency Stop (or close Operator Info modal)
  - `1`–`7` — Camera Presets (`Overview`, `Washing`, `Rinsing`, `Drying`, `Top`, `Front`, `Side`)

---

## Installation & Execution

```bash
# Install dependencies
npm install

# Run local development server (http://localhost:5173/)
npm run dev

# Run all 22 automated engineering validation tests (Vitest)
npm test

# Type-check and build optimized production bundle
npm run build
```

---

## Automated Engineering Validation (`22 / 22` Tests)

Both `npm test` and the in-app **Tests (22)** tab verify:
1. Normal production cycle & strict post-unload counting
2. Stage timer transitions (`10 s` + `6 s` + `8 s` = `24 s`)
3. Pause & resume progress preservation
4. Controlled stop without counting incomplete parts
5. Emergency stop override & latch release recovery
6. Low water level dry-run protection
7. Heater overheating (`>90 °C`) thermal cutoff
8. Missing component start blocking
9. Fan failure → heater thermal safety interlock
10. Fault acknowledgement, PLC reset & full recovery cycle
11. Parallel 3-chamber concurrent processing mode
12. Energy (`kWh`), water (`L`), OEE & QC laser scanner telemetry
13. Recipe validation, save, select & duplicate
14. Live temperature & process trend telemetry buffer
15. Water consumption & tank level depletion accuracy
16. Sensor `SIGNAL_LOSS` & `OUT_OF_RANGE` safety trips
17. Sensor `STUCK_SIGNAL` freeze detection & shutdown
18. Invalid/unsafe configuration rejection
19. Production history `localStorage` persistence across reload
20. Maintenance operating-hour, fault & service-reset counters
21. 3D chamber inspection door safety interlock
22. `QC-401` rejected part diversion to 3D Reject Bin
