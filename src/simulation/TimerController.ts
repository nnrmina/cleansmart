import { ProcessConfig, StageTimers, SystemState } from '../types/simulation';
import { isActiveProcessState } from './StateMachine';

export function createInitialTimers(config: ProcessConfig): StageTimers {
  return {
    washRemaining: config.washDuration,
    washElapsed: 0,
    rinseRemaining: config.rinseDuration,
    rinseElapsed: 0,
    dryRemaining: config.dryDuration,
    dryElapsed: 0,
    cycleElapsed: 0,
    totalSimTime: 0,
    downtimeSeconds: 0,
    activeProductionSeconds: 0,
  };
}

export function resetCycleTimers(timers: StageTimers, config: ProcessConfig): StageTimers {
  return {
    ...timers,
    washRemaining: config.washDuration,
    washElapsed: 0,
    rinseRemaining: config.rinseDuration,
    rinseElapsed: 0,
    dryRemaining: config.dryDuration,
    dryElapsed: 0,
    cycleElapsed: 0,
  };
}

export interface TimerStepResult {
  timers: StageTimers;
  washFinished: boolean;
  rinseFinished: boolean;
  dryFinished: boolean;
}

export function stepTimers(
  timers: StageTimers,
  state: SystemState,
  config: ProcessConfig,
  dt: number
): TimerStepResult {
  const next: StageTimers = {
    ...timers,
    totalSimTime: timers.totalSimTime + dt,
  };

  let washFinished = false;
  let rinseFinished = false;
  let dryFinished = false;

  if (isActiveProcessState(state)) {
    next.cycleElapsed += dt;
    next.activeProductionSeconds += dt;
  } else if (state === 'ERROR' || state === 'EMERGENCY_STOP' || state === 'PAUSED') {
    next.downtimeSeconds += dt;
  }

  if (state === 'WASHING') {
    next.washElapsed = Math.min(config.washDuration, next.washElapsed + dt);
    next.washRemaining = Math.max(0, config.washDuration - next.washElapsed);
    if (next.washRemaining <= 0.0001) {
      next.washRemaining = 0;
      next.washElapsed = config.washDuration;
      washFinished = true;
    }
  } else if (state === 'RINSING') {
    next.rinseElapsed = Math.min(config.rinseDuration, next.rinseElapsed + dt);
    next.rinseRemaining = Math.max(0, config.rinseDuration - next.rinseElapsed);
    if (next.rinseRemaining <= 0.0001) {
      next.rinseRemaining = 0;
      next.rinseElapsed = config.rinseDuration;
      rinseFinished = true;
    }
  } else if (state === 'DRYING') {
    next.dryElapsed = Math.min(config.dryDuration, next.dryElapsed + dt);
    next.dryRemaining = Math.max(0, config.dryDuration - next.dryElapsed);
    if (next.dryRemaining <= 0.0001) {
      next.dryRemaining = 0;
      next.dryElapsed = config.dryDuration;
      dryFinished = true;
    }
  }

  return { timers: next, washFinished, rinseFinished, dryFinished };
}
