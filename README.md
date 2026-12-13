# SmartClean 3D — Interactive Industrial Digital Twin Simulation

**SmartClean 3D** is an interactive 3D industrial digital twin simulating an automated miniature parts-cleaning production line with three sequential technological stages:

1. **High-Pressure Washing** (default `10s` @ `40°C`)
2. **Clean Water Rinsing** (default `6s` @ `25°C`)
3. **Hot-Air Drying** (default `8s` @ `60°C`)

Built for live university-level engineering demonstrations and technical presentations, the application combines a real-time 3D WebGL factory environment with a deterministic PLC-style Finite State Machine (FSM), 13 virtual sensors, 8 safety-interlocked actuators, 9 injectable fault scenarios, Recharts analytics, CSV export, and an automated 10-case engineering validation suite.

---

## Key Features

- **Realistic 3D Industrial Factory (Three.js + React Three Fiber + Drei)**
  - Five physical sections along a unified coordinate system: Input Conveyor, Washing Chamber, Rinsing Chamber, Drying Chamber, and Output Conveyor.
  - Brushed stainless steel enclosures, transparent glass inspection doors with chrome handles, moving cleated conveyor belt with 34 rotating rollers, machined metal workpieces (`flange`, `housing`, `gear`) whose surface cleanliness/wetness/warmth evolve dynamically.
  - Distinct instanced particle effects for high-pressure washing jets, fine-mist clean water rinsing, and swirling hot-air drying streams alongside twin rotating industrial ventilation fans and glowing heating elements.
  - External process water tank with live liquid height, centrifugal pump, solenoid valve coil indicators, electrical control cabinet (`MCC-01`) with 3-tier Andon stack light, interactive 3D Emergency Stop pedestal, and 13 visual sensors with toggleable photoelectric beams.
  - Smoothly interpolated camera presets (`Overview`, `Top`, `Front`, `Side`, `Washing`, `Rinsing`, `Drying`) plus hover tooltips and clickable equipment technical specs.

- **Deterministic Automation Engine & PLC Interlocks**
  - 12-state Finite State Machine: `IDLE`, `LOADING`, `WASHING`, `TRANSFER_TO_RINSE`, `RINSING`, `TRANSFER_TO_DRY`, `DRYING`, `UNLOADING`, `COMPLETED`, `PAUSED`, `ERROR`, `EMERGENCY_STOP`.
  - Centralized simulation clock with adjustable speeds (`0.5x`, `1x`, `2x`, `5x`), decoupled from React rendering.
  - Hard safety interlocks guaranteeing incompatible actuators never run simultaneously (e.g., washing pump and rinsing valve are mutually exclusive; heating elements cannot energize without active drying fans and valid thermal telemetry; E-Stop de-energizes all process actuators immediately).

- **Industrial SCADA / HMI Dashboard**
  - Operator console (`START`, `PAUSE`, `RESUME`, `STOP`, `RESET`, `EMERGENCY STOP` + Latch Release) and configurable recipe timers, batch size (`1–10` parts), and conveyor speed.
  - Real-time telemetry sidebar displaying water tank level, station temperatures, belt speed, 13 live sensors (`ACTIVE`, `INACTIVE`, `WARNING`, `FAULT`), and 8 actuators.
  - Bottom SCADA workbench with 5 views: **Process Timeline & Timers**, **Production Analytics** (Recharts + CSV export), **Fault & Failure Lab** (9 injectable failure modes), **Event Log** (filterable by `INFO`/`SUCCESS`/`WARNING`/`ERROR` + CSV export), and **Test Results** (live 10-test engineering validation suite).

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide React
- **3D Engine:** Three.js, React Three Fiber, Drei
- **State Management:** Zustand
- **Analytics:** Recharts
- **Testing:** Vitest

---

## Project Architecture

```text
src/
├── components/
│   ├── factory/
│   │   ├── FactoryScene.tsx          # Canvas, lighting, offline environment, CameraRig, HUD
│   │   ├── FactoryInfrastructure.tsx # Floor, safety markings, columns, MCC-01 cabinet, E-Stop
│   │   ├── FactoryMaterials.ts       # Industrial PBR palette & procedural conveyor belt texture
│   │   ├── Conveyor.tsx              # Moving belt, 34 rotating rollers, VFD drive motor M-001
│   │   ├── MetalPart.tsx             # Machined flange/housing/gear parts with live surface states
│   │   ├── WashingChamber.tsx        # Chamber 1, 6 brass nozzles, tank TK-101, pump P-101
│   │   ├── RinsingChamber.tsx        # Chamber 2, 4 stainless nozzles, solenoid valve SV-201
│   │   ├── DryingChamber.tsx         # Chamber 3, glowing heating coils HT-301, recirculation ducts
│   │   ├── IndustrialFan.tsx         # Rotating 6-blade industrial ventilation blowers FN-301
│   │   ├── WaterSpray.tsx            # InstancedMesh wash jets, rinse mist, and hot-air streams
│   │   └── SensorVisual.tsx          # 13 physical 3D sensor housings, status LEDs, laser beams
│   └── dashboard/
│       ├── Header.tsx                # Top SCADA status bar, clock, batch counters, PLC status
│       ├── ControlPanel.tsx          # Operator pushbuttons, E-Stop, speed & recipe controls
│       ├── TelemetrySidebar.tsx      # Water level, temps, belt speed + Sensor/Actuator panels
│       ├── SensorPanel.tsx           # Live 13-sensor status table
│       ├── ActuatorPanel.tsx         # Live 8-actuator status table
│       ├── TimerPanel.tsx            # 5-stage pipeline tracker & stage countdown progress bars
│       ├── StatisticsPanel.tsx       # Recharts analytics, KPIs, cycle history, CSV export
│       ├── FaultPanel.tsx            # 9-fault injection lab & incident recovery controls
│       ├── EventLog.tsx              # Filterable timestamped process event log + CSV export
│       └── ValidationPanel.tsx       # In-app 10-case automated engineering test results page
├── simulation/
│   ├── SimulationEngine.ts           # Deterministic centralized digital twin controller
│   ├── StateMachine.ts               # 12-state FSM transitions & stage descriptors
│   ├── TimerController.ts            # Stage countdowns, cycle elapsed, production & downtime clocks
│   ├── ConveyorController.ts         # Smooth kinematics, roller rotation, batch staging
│   ├── SensorController.ts           # Real position/telemetry evaluation for all 13 sensors
│   ├── ActuatorController.ts         # Interlocked actuator output solver
│   ├── FaultManager.ts               # 9-fault catalog, blocking checks, incident records
│   ├── validationSuite.ts            # Shared 10-case engineering validation suite
│   └── SimulationEngine.test.ts      # Vitest test runner wrapper
├── store/
│   └── simulationStore.ts            # Zustand store bridging engine snapshots & UI state
├── types/
│   └── simulation.ts                 # Complete TypeScript domain types & station coordinates
└── utils/
    ├── calculations.ts               # Time formatting, math helpers, OEE/efficiency calculations
    └── exportCSV.ts                  # RFC-compliant CSV export for statistics and event logs
```

---

## Installation & Execution

### Prerequisites
- Node.js 18+ and npm 9+

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```
Open the local URL shown in the terminal (default `http://localhost:5173`).

### Run Automated Engineering Tests
```bash
npm test
```

### Build for Production
```bash
npm run build
npm run preview
```

---

## Engineering Validation Coverage

Both `npm test` (Vitest) and the in-app **Test Results (10)** tab execute the same live simulation test suite verifying:
1. Normal production cycle & strict post-unload production counting
2. Stage timer transitions (`10s` wash + `6s` rinse + `8s` dry = `24s`)
3. Pause and resume progress preservation
4. Controlled stop without premature part counting
5. Emergency stop override, actuator cutoff, and latch release/reset recovery
6. Low water level dry-run protection
7. Heater overheating thermal cutoff protection
8. Missing component start blocking
9. Fan failure → heating element thermal interlock & actuator mutual exclusion
10. Fault acknowledgement, PLC reset, and full recovery cycle
