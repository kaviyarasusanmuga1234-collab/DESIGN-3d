import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_MODELS } from '../data/presetModels';
import {
  buildCircuitBusLinks,
  computeSimulationTelemetry,
  DEFAULT_SIMULATION_CONFIG,
} from './simulationLogic';

test('computeSimulationTelemetry produces valid aerodynamic drag and downforce in airflow mode', () => {
  const model = PRESET_MODELS[0];
  const lowSpeed = computeSimulationTelemetry(model, {
    ...DEFAULT_SIMULATION_CONFIG,
    mode: 'airflow',
    speedKmh: 80,
  });
  const highSpeed = computeSimulationTelemetry(model, {
    ...DEFAULT_SIMULATION_CONFIG,
    mode: 'airflow',
    speedKmh: 280,
  });

  assert.equal(highSpeed.mode, 'airflow');
  assert.ok(highSpeed.dragForceN > lowSpeed.dragForceN * 8);
  assert.ok(highSpeed.downforceN > lowSpeed.downforceN);
  assert.ok(highSpeed.dragCoefficient > 0.2 && highSpeed.dragCoefficient < 0.8);
});

test('computeSimulationTelemetry fractures high-exposure parts under extreme high-speed damage test', () => {
  const model = PRESET_MODELS[0];
  const calm = computeSimulationTelemetry(model, {
    ...DEFAULT_SIMULATION_CONFIG,
    mode: 'damage_test',
    speedKmh: 60,
    stressLevel: 0.2,
  });
  const extreme = computeSimulationTelemetry(model, {
    ...DEFAULT_SIMULATION_CONFIG,
    mode: 'damage_test',
    speedKmh: 340,
    stressLevel: 0.92,
  });

  assert.equal(calm.fracturedPartIds.length, 0);
  assert.ok(extreme.fracturedPartIds.length > 0);
  assert.ok(extreme.structuralIntegrityPct < calm.structuralIntegrityPct);
  assert.ok(extreme.peakTempC > 400);
  assert.ok(extreme.failureWarning !== null);
});

test('buildCircuitBusLinks connects power rail and processor to peripheral components', () => {
  const smartphone = PRESET_MODELS[0];
  const links = buildCircuitBusLinks(smartphone);
  assert.ok(links.length >= 3);
  assert.equal(links[0].busName, 'PMIC Power Rail');

  const chipTelemetry = computeSimulationTelemetry(smartphone, {
    ...DEFAULT_SIMULATION_CONFIG,
    mode: 'chip_test',
    circuitLoad: 0.85,
  });
  assert.ok(chipTelemetry.processorClockGhz > 3.0);
  assert.ok(chipTelemetry.powerDrawW > 10);
  assert.ok(chipTelemetry.circuitLinks.length >= 3);
});
