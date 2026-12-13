import { SimulationEngine } from './SimulationEngine';
import { ActuatorState } from '../types/simulation';

export interface ValidationCaseResult {
  id: number;
  name: string;
  passed: boolean;
  durationMs: number;
  details: string;
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function assertActuatorSafetyInvariants(actuators: ActuatorState, state: string): void {
  // Incompatible actuators must NEVER operate simultaneously
  assert(
    !(actuators.washingPump && actuators.rinsingValve),
    `Interlock violation in ${state}: washingPump and rinsingValve active simultaneously!`
  );
  assert(
    !(actuators.heatingElement && !actuators.dryingFan),
    `Thermal interlock violation in ${state}: heatingElement active without dryingFan!`
  );
  assert(
    !(
      actuators.conveyorMotor &&
      (actuators.washingPump || actuators.rinsingValve || actuators.heatingElement)
    ),
    `Motion interlock violation in ${state}: conveyorMotor active during stationary chamber operation!`
  );
}

function stepSeconds(engine: SimulationEngine, seconds: number, dt = 0.1): void {
  const steps = Math.ceil(seconds / dt);
  for (let i = 0; i < steps; i++) {
    engine.step(dt);
    const snap = engine.getSnapshot();
    assertActuatorSafetyInvariants(snap.actuators, snap.state);
  }
}

function advanceUntilState(
  engine: SimulationEngine,
  targetState: string,
  maxSeconds = 60,
  dt = 0.1
): void {
  const maxSteps = Math.ceil(maxSeconds / dt);
  for (let i = 0; i < maxSteps; i++) {
    const snap = engine.getSnapshot();
    assertActuatorSafetyInvariants(snap.actuators, snap.state);
    if (snap.state === targetState) return;
    engine.step(dt);
  }
  const finalSnap = engine.getSnapshot();
  throw new Error(
    `Timed out after ${maxSeconds}s waiting for state ${targetState} (current: ${finalSnap.state})`
  );
}

export const ENGINEERING_VALIDATION_TESTS: Array<{
  id: number;
  name: string;
  run: () => string;
}> = [
  {
    id: 1,
    name: 'Normal İstehsal Dövrü və Çıxışda Sayğac',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1, simulationSpeed: 1 });
      assert(engine.start(), 'Engine failed to start from IDLE');

      advanceUntilState(engine, 'WASHING', 10);
      assert(engine.getSnapshot().stats.processedParts === 0, 'Counter incremented prematurely during WASHING');

      advanceUntilState(engine, 'RINSING', 20);
      assert(engine.getSnapshot().stats.processedParts === 0, 'Counter incremented prematurely during RINSING');

      advanceUntilState(engine, 'DRYING', 15);
      assert(engine.getSnapshot().stats.processedParts === 0, 'Counter incremented prematurely during DRYING');

      advanceUntilState(engine, 'UNLOADING', 15);
      assert(engine.getSnapshot().stats.processedParts === 0, 'Counter incremented before unload finished');

      advanceUntilState(engine, 'COMPLETED', 15);
      const snap = engine.getSnapshot();
      assert(snap.stats.processedParts === 1, `Expected 1 processed part, got ${snap.stats.processedParts}`);
      assert(snap.stats.successfulCycles === 1, 'Expected 1 successful cycle');
      const part = snap.parts[0];
      assert(part.cleanliness === 100 && part.wetness === 0, 'Finished part must be 100% clean and 0% wet');
      return `1 detal ${snap.stats.averageCycleDuration.toFixed(1)} san ərzində tamamlandı; təmizlik 100%, nəmlik 0%.`;
    },
  },
  {
    id: 2,
    name: 'Mərhələ Taymer Keçidləri (10s / 6s / 8s = 24s)',
    run: () => {
      const engine = new SimulationEngine({
        targetPartCount: 1,
        washDuration: 10,
        rinseDuration: 6,
        dryDuration: 8,
        simulationSpeed: 1,
      });
      engine.start();
      advanceUntilState(engine, 'COMPLETED', 50);
      const rec = engine.getSnapshot().stats.history[0];
      assert(Math.abs(rec.washTime - 10) < 0.25, `Wash time mismatch: ${rec.washTime}`);
      assert(Math.abs(rec.rinseTime - 6) < 0.25, `Rinse time mismatch: ${rec.rinseTime}`);
      assert(Math.abs(rec.dryTime - 8) < 0.25, `Dry time mismatch: ${rec.dryTime}`);
      const procTotal = rec.washTime + rec.rinseTime + rec.dryTime;
      assert(Math.abs(procTotal - 24) < 0.35, `Expected 24s total processing time, got ${procTotal}`);
      return `Təsdiqləndi: Yuma=${rec.washTime.toFixed(1)}s, Yaxalama=${rec.rinseTime.toFixed(1)}s, Qurutma=${rec.dryTime.toFixed(1)}s (Cəmi ${procTotal.toFixed(1)}s).`;
    },
  },
  {
    id: 3,
    name: 'Fasilə (Pause) və Davam (Resume) Dəqiqliyi',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1 });
      engine.start();
      advanceUntilState(engine, 'WASHING', 10);
      stepSeconds(engine, 4.0);

      const beforePause = engine.getSnapshot();
      assert(engine.pause(), 'Failed to pause during WASHING');
      stepSeconds(engine, 5.0);

      const whilePaused = engine.getSnapshot();
      assert(whilePaused.state === 'PAUSED', 'Expected PAUSED state');
      assert(!whilePaused.actuators.washingPump, 'Washing pump must turn OFF while PAUSED');
      assert(
        Math.abs(whilePaused.timers.washRemaining - beforePause.timers.washRemaining) < 0.01,
        'Wash timer must not advance while PAUSED'
      );

      assert(engine.resume(), 'Failed to resume from PAUSED');
      assert(engine.getSnapshot().state === 'WASHING', 'Expected resume back into WASHING');
      advanceUntilState(engine, 'COMPLETED', 45);
      assert(engine.getSnapshot().stats.processedParts === 1, 'Resumed cycle did not complete');
      return `${beforePause.timers.washRemaining.toFixed(1)} san qalmış fasilə verildi, 5 san saxlanıldı və davam edib tamamlandı.`;
    },
  },
  {
    id: 4,
    name: 'Nəzarətli Dayandırma (Natamam Detalı Saymır)',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 2 });
      engine.start();
      advanceUntilState(engine, 'RINSING', 30);
      assert(engine.stop(), 'Controlled stop failed');
      const snap = engine.getSnapshot();
      assert(snap.state === 'IDLE', `Expected IDLE after stop, got ${snap.state}`);
      assert(!snap.actuators.rinsingValve && !snap.actuators.conveyorMotor, 'Actuators must be OFF after stop');
      assert(snap.stats.processedParts === 0, 'Incomplete stopped part must not increment processed count');
      return 'Nəzarətli dayandırma bütün mexanizmləri söndürdü və sayğacı artırmadan GÖZLƏMƏDƏ rejiminə qayıtdı.';
    },
  },
  {
    id: 5,
    name: 'Təcili Dayanma (E-Stop) və Sərt Təhlükəsizlik Kilidi',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1 });
      engine.start();
      advanceUntilState(engine, 'DRYING', 40);
      assert(engine.getSnapshot().actuators.heatingElement, 'Heater should be active during DRYING');

      engine.triggerEmergencyStop();
      const snap = engine.getSnapshot();
      assert(snap.state === 'EMERGENCY_STOP', 'Expected EMERGENCY_STOP state');
      assert(
        !snap.actuators.heatingElement &&
          !snap.actuators.dryingFan &&
          !snap.actuators.conveyorMotor &&
          !snap.actuators.washingPump &&
          !snap.actuators.rinsingValve,
        'All process actuators must be OFF during E-Stop'
      );
      assert(snap.actuators.alarmSystem && snap.actuators.warningLight === 'RED', 'Alarm & RED light must activate');
      assert(!engine.start(), 'START must be blocked while E-Stop is active');
      assert(!engine.reset(), 'RESET must be blocked until E-Stop latch is released');

      assert(engine.releaseEmergencyStop(), 'Release E-Stop failed');
      assert(engine.reset(), 'Reset after releasing E-Stop failed');
      assert(engine.getSnapshot().state === 'IDLE', 'Expected IDLE after E-Stop release + reset');
      return 'E-Stop bütün qurğuları dərhal söndürdü, təhlükəli başlamanı blokladı və kilid açıldıqdan sonra bərpa olundu.';
    },
  },
  {
    id: 6,
    name: 'Aşağı Su Səviyyəsi (Quru İşləmə Qoruması)',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1 });
      engine.start();
      advanceUntilState(engine, 'WASHING', 10);
      engine.injectFault('lowWaterLevel');
      const snap = engine.getSnapshot();
      assert(snap.state === 'ERROR', `Expected ERROR on low water, got ${snap.state}`);
      assert(!snap.actuators.washingPump, 'Wash pump must shut off immediately on low water');
      assert(snap.sensors.waterLevel.status === 'FAULT', 'Water level sensor must show FAULT');
      assert(snap.stats.failedCycles === 1, 'Aborted washing cycle must increment failedCycles');
      return `Su səviyyəsi ${snap.metrics.waterLevel.toFixed(1)}%-ə düşdü, nasos dərhal dayandı, XƏTA qeydə alındı.`;
    },
  },
  {
    id: 7,
    name: 'Qızdırıcının Həddən Artıq Qızma Qoruması',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1 });
      engine.start();
      advanceUntilState(engine, 'DRYING', 40);
      engine.injectFault('heaterOverheating');
      const snap = engine.getSnapshot();
      assert(snap.state === 'ERROR', `Expected ERROR on overheat, got ${snap.state}`);
      assert(!snap.actuators.heatingElement, 'Heating element MUST immediately turn OFF on overheat');
      assert(snap.sensors.dryTemp.status === 'FAULT', 'Drying temp sensor must report FAULT');
      return `Termal kəsmə ${snap.metrics.dryTemp.toFixed(1)}°C-də işə düşdü; qızdırıcı dərhal söndürüldü.`;
    },
  },
  {
    id: 8,
    name: 'Detal Yoxluğu Aşkarlanması (Başlamanı Bloklayır)',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1 });
      engine.injectFault('missingComponent');
      const started = engine.start();
      const snap = engine.getSnapshot();
      assert(!started, 'Cycle start must be refused when component is missing');
      assert(snap.state === 'ERROR', `Expected ERROR state, got ${snap.state}`);
      assert(snap.sensors.partPresence.status === 'FAULT', 'Part presence sensor must indicate FAULT');
      assert(!snap.actuators.conveyorMotor, 'Conveyor motor must remain OFF');
      return 'Detal olmadığı üçün konveyerin başlaması bloklandı və S01 sensoru XƏTA göstərdi.';
    },
  },
  {
    id: 9,
    name: 'Mexanizm Nasazlığı (Fan Dayananda Qızdırıcı Kəsilir)',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1 });
      engine.start();
      advanceUntilState(engine, 'DRYING', 40);
      assert(engine.getSnapshot().actuators.heatingElement, 'Heater should be ON before fan failure');

      engine.injectFault('fanFailure');
      const snap = engine.getSnapshot();
      assert(snap.state === 'ERROR', 'Fan failure during DRYING must trip ERROR');
      assert(!snap.actuators.dryingFan, 'Failed fan must be OFF');
      assert(!snap.actuators.heatingElement, 'Heater MUST be de-energized when drying fan fails');
      return 'Fan dayandıqda təhlükəsizlik kilidi dərhal qızdırıcının enerjisini kəsdi.';
    },
  },
  {
    id: 10,
    name: 'Xətadan Sonra Sıfırlama və Tam Bərpa Dövrü',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1 });
      engine.start();
      advanceUntilState(engine, 'WASHING', 10);
      engine.injectFault('washingPumpFailure');
      assert(engine.getSnapshot().state === 'ERROR', 'Expected ERROR after pump failure');
      assert(!engine.start(), 'START must be blocked while in ERROR');

      engine.acknowledgeFaults();
      assert(engine.reset(), 'PLC reset from ERROR failed');
      assert(engine.getSnapshot().state === 'IDLE', 'Expected IDLE after reset');

      assert(engine.start(), 'Failed to start fresh recovery cycle after reset');
      advanceUntilState(engine, 'COMPLETED', 50);
      const snap = engine.getSnapshot();
      assert(snap.stats.failedCycles === 1 && snap.stats.successfulCycles === 1, 'Expected 1 fail + 1 success');
      return 'Nasos xətası təsdiqlənib sıfırlandıqdan sonra növbəti istehsal dövrü tam uğurla başa çatdı.';
    },
  },
  {
    id: 11,
    name: 'Paralel Axın Rejimi (3 Kamera Eyni Anda İşləyir)',
    run: () => {
      const engine = new SimulationEngine({
        targetPartCount: 3,
        operationMode: 'PARALLEL',
        washDuration: 6,
        rinseDuration: 4,
        dryDuration: 5,
        simulationSpeed: 1,
      });
      assert(engine.start(), 'Parallel mode failed to start');
      let sawConcurrentStations = false;
      for (let i = 0; i < 800; i++) {
        engine.step(0.1);
        const snap = engine.getSnapshot();
        // Thermal & motion interlocks must STILL hold in parallel mode
        assert(!(snap.actuators.heatingElement && !snap.actuators.dryingFan), 'Thermal interlock violated in parallel mode');
        assert(
          !(snap.actuators.conveyorMotor && (snap.actuators.washingPump || snap.actuators.rinsingValve || snap.actuators.heatingElement)),
          'Motion interlock violated in parallel mode'
        );
        if (snap.actuators.washingPump && snap.actuators.rinsingValve && snap.actuators.heatingElement) {
          sawConcurrentStations = true;
        }
        if (snap.state === 'COMPLETED') break;
      }
      const finalSnap = engine.getSnapshot();
      assert(finalSnap.state === 'COMPLETED', `Parallel batch did not complete (state: ${finalSnap.state})`);
      assert(sawConcurrentStations, 'Expected all 3 chambers to run concurrently in parallel mode');
      assert(finalSnap.stats.processedParts === 3, `Expected 3 parts processed, got ${finalSnap.stats.processedParts}`);
      assert(finalSnap.stats.qcPassedCount === 3, 'All 3 parallel parts should pass QC scan');
      return '3 detal eyni anda 3 kamerada emal olundu, QC skanerdən 3/3 keçdi və bütün təhlükəsizlik kilidləri qorundu.';
    },
  },
  {
    id: 12,
    name: 'Enerji (kWh), Su Sərfi (L), OEE və QC Lazer Skaneri',
    run: () => {
      const engine = new SimulationEngine({ targetPartCount: 1, simulationSpeed: 1 });
      engine.start();
      advanceUntilState(engine, 'COMPLETED', 60);
      const snap = engine.getSnapshot();
      assert(snap.metrics.energy.totalEnergyKwh > 0, 'Energy kWh should be > 0');
      assert(snap.metrics.energy.totalWaterLiters > 0, 'Water liters should be > 0');
      assert(snap.metrics.energy.estimatedCostAzn > 0, 'Cost AZN should be > 0');
      assert(snap.metrics.lastQcScan !== null && snap.metrics.lastQcScan.passed, 'QC scanner must record passing scan');
      assert(snap.stats.oee.oeePct > 50, `Expected healthy OEE, got ${snap.stats.oee.oeePct}`);
      return `Enerji: ${snap.metrics.energy.totalEnergyKwh.toFixed(4)} kWh, Su: ${snap.metrics.energy.totalWaterLiters.toFixed(1)} L, OEE: ${snap.stats.oee.oeePct.toFixed(1)}%, QC: KEÇDİ.`;
    },
  },
];

export function runAllValidationTests(): ValidationCaseResult[] {
  return ENGINEERING_VALIDATION_TESTS.map((test) => {
    const t0 = performance.now();
    try {
      const details = test.run();
      return {
        id: test.id,
        name: test.name,
        passed: true,
        durationMs: performance.now() - t0,
        details,
      };
    } catch (err) {
      return {
        id: test.id,
        name: test.name,
        passed: false,
        durationMs: performance.now() - t0,
        details: err instanceof Error ? err.message : String(err),
      };
    }
  });
}
