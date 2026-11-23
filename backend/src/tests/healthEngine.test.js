import test from 'node:test';
import assert from 'node:assert';
import {
  evaluateBrakeHealth,
  evaluateTyreHealth,
  evaluateBatteryHealth,
  evaluateEngineHealth,
  calculateVehicleHealth,
} from '../engines/healthEngine.js';
import { evaluateCriticalSafety } from '../engines/safetyEngine.js';

test('Health Engine: uninspected component returns score null and is not treated as 100%', () => {
  const result = evaluateBrakeHealth(null);
  assert.strictEqual(result.score, null);
  assert.strictEqual(result.status, 'NOT_INSPECTED');
  assert.strictEqual(result.inspected, false);
});

test('Health Engine: calculates brake health deterministically from mm pad thickness', () => {
  const goodBrakes = evaluateBrakeHealth({ padThicknessMm: 8.0, discCondition: 'Smooth' });
  assert.strictEqual(goodBrakes.score, 100);
  assert.strictEqual(goodBrakes.status, 'GOOD');

  const wornBrakes = evaluateBrakeHealth({ padThicknessMm: 1.8, discCondition: 'Smooth' });
  assert.strictEqual(wornBrakes.status, 'CRITICAL');
  assert.ok(wornBrakes.score < 50);
});

test('Health Engine: partial inspection displays proper coverage and ignores uninspected systems', () => {
  const componentScores = {
    BRAKES: { score: 80, inspected: true },
    TYRES: { score: 90, inspected: true },
    BATTERY: { score: null, inspected: false },
    ENGINE: { score: null, inspected: false },
    SUSPENSION: { score: null, inspected: false },
    TRANSMISSION: { score: null, inspected: false },
    COOLING_SYSTEM: { score: null, inspected: false },
    ELECTRICAL_SYSTEM: { score: null, inspected: false },
  };

  const overall = calculateVehicleHealth(componentScores);
  assert.strictEqual(overall.inspectedCount, 2);
  assert.strictEqual(overall.coveragePct, 25); // 2 of 8 = 25%
  assert.ok(overall.overallHealth >= 80);
});

test('Safety Engine: critical hazard detected independently of overall health score', () => {
  const rawReadings = {
    brakes: { padThicknessMm: 1.5, discCondition: 'Scored' },
    tyres: { hasBulgeOrCrack: true, treadDepthMm: 3.5 },
  };

  const alerts = evaluateCriticalSafety('veh-1', 'insp-1', rawReadings);
  assert.strictEqual(alerts.length, 2);
  assert.strictEqual(alerts[0].component, 'BRAKES');
  assert.strictEqual(alerts[1].component, 'TYRES');
  assert.strictEqual(alerts[1].severity, 'CRITICAL');
});
