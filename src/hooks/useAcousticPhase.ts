import { useSyncExternalStore } from 'react';
import { acousticEngine } from '../audio/acousticEngine';
import type { AcousticPhase, PhaseEvent, SwitchType } from '../types/switch';

export interface AcousticPhaseSnapshot {
  currentPhase: AcousticPhase;
  recentEvents: PhaseEvent[];
  lastTriggerAt: number;
}

function getPhaseDwellMs(phase: AcousticPhase, switchType?: SwitchType): number {
  if (phase === 'idle') return 24;
  if (phase === 'pre-travel') return 10;
  if (phase === 'actuation') {
    if (switchType === 'clicky') return 28;
    if (switchType === 'tactile') return 20;
    return 10;
  }
  if (phase === 'bottom-out') return 24;
  return 34;
}

let snapshot: AcousticPhaseSnapshot = {
  currentPhase: 'idle',
  recentEvents: [],
  lastTriggerAt: 0,
};

const listeners = new Set<() => void>();
let unsubEngine: (() => void) | null = null;
let queueTimers: number[] = [];
let idleTimer: number | null = null;
let nextSlotTime = 0;
let manualHoldActive = false;

function emit() {
  for (const l of listeners) l();
}

function clearVisualTimers() {
  for (const id of queueTimers) window.clearTimeout(id);
  queueTimers = [];
  if (idleTimer !== null) {
    window.clearTimeout(idleTimer);
    idleTimer = null;
  }
}

export function setAcousticManualHold(active: boolean) {
  manualHoldActive = active;
  if (!active && idleTimer === null && snapshot.currentPhase !== 'idle') {
    idleTimer = window.setTimeout(() => {
      idleTimer = null;
      if (!manualHoldActive && snapshot.currentPhase !== 'idle') {
        snapshot = { ...snapshot, currentPhase: 'idle' };
        emit();
      }
    }, 95);
  }
}

export function resetAcousticVisualPhases() {
  manualHoldActive = false;
  clearVisualTimers();
  nextSlotTime = 0;
  if (snapshot.currentPhase !== 'idle') {
    snapshot = { ...snapshot, currentPhase: 'idle' };
    emit();
  }
}

function applyVisualPhase(evt: PhaseEvent) {
  const nowPerf = performance.now();
  const nextEvents = evt.phase !== 'idle' ? [evt, ...snapshot.recentEvents].slice(0, 12) : snapshot.recentEvents;
  snapshot = {
    currentPhase: evt.phase,
    recentEvents: nextEvents,
    lastTriggerAt: evt.phase !== 'idle' ? nowPerf : snapshot.lastTriggerAt,
  };
  emit();

  if (idleTimer !== null) {
    window.clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (evt.phase === 'top-out') {
    if (!manualHoldActive) {
      idleTimer = window.setTimeout(() => {
        idleTimer = null;
        snapshot = { ...snapshot, currentPhase: 'idle' };
        emit();
      }, 95);
    }
  } else if (evt.phase !== 'idle' && !manualHoldActive) {
    idleTimer = window.setTimeout(() => {
      idleTimer = null;
      snapshot = { ...snapshot, currentPhase: 'idle' };
      emit();
    }, 650);
  }
}

function handleEnginePhase(evt: PhaseEvent) {
  const now = performance.now();
  const dwell = getPhaseDwellMs(evt.phase, evt.switchType);
  if (evt.phase === 'pre-travel') {
    clearVisualTimers();
    nextSlotTime = now + dwell;
    applyVisualPhase(evt);
    return;
  }
  const scheduledAt = Math.max(now, nextSlotTime);
  const delay = Math.round(scheduledAt - now);
  nextSlotTime = scheduledAt + dwell;
  if (delay <= 8) {
    applyVisualPhase(evt);
  } else {
    const timerId = window.setTimeout(() => {
      queueTimers = queueTimers.filter((t) => t !== timerId);
      applyVisualPhase(evt);
    }, delay);
    queueTimers.push(timerId);
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== 'undefined') {
    unsubEngine = acousticEngine.subscribePhases(handleEnginePhase);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      unsubEngine?.();
      unsubEngine = null;
      clearVisualTimers();
    }
  };
}

function getSnapshot(): AcousticPhaseSnapshot {
  return snapshot;
}

export function useAcousticPhase(): AcousticPhaseSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
