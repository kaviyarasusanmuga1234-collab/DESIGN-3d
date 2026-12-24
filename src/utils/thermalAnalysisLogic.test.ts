import assert from 'node:assert/strict';
import test from 'node:test';
import type { BlueprintModel, PartOverride, SimulationConfig } from '../types/hololab';
import {
  computeThermalAnalysis,
  sampleThermalIronbowHex,
  sampleThermalIronbowRgb,
} from './thermalAnalysisLogic';

const SAMPLE_MODEL: BlueprintModel = {
  id: 'thermal-test-rig',
  name: 'Test Hypercar Assembly',
  tamilName: 'டெஸ்ட் ஹைப்பர்கார்',
  category: 'Vehicle',
  summary: 'Test model for thermal dissipation solver',
  tamilSummary: 'தெர்மல் டெஸ்ட்',
  wearAnchor: 'workbench',
  parts: [
    {
      id: 'engine',
      name: 'V10 Engine Block',
      tamilName: 'என்ஜின்',
      category: 'Powertrain',
      description: 'Core engine block',
      tamilDescription: 'என்ஜின்',
      specs: 'Aluminum-titanium V10',
      shape: 'engineBlock',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1.1, 0.8, 1.2],
      explodeOffset: [0, 0.6, 0],
      color: '#9aa4b2',
      metalness: 0.85,
      roughness: 0.3,
    },
    {
      id: 'heatsink',
      name: 'Copper Radiator Heatsink',
      tamilName: 'ஹீட்சிங்க்',
      category: 'Cooling',
      description: 'Active finned heatsink',
      tamilDescription: 'ஹீட்சிங்க்',
      specs: 'Copper alloy radiator fins',
      shape: 'heatsink',
      position: [0.45, 0.1, 0],
      rotation: [0, 0, 0],
      scale: [0.7, 0.5, 0.6],
      explodeOffset: [0.6, 0, 0],
      color: '#c87533',
      metalness: 0.9,
      roughness: 0.25,
    },
    {
      id: 'glass-panel',
      name: 'Rear Optical Glass Cover',
      tamilName: 'கண்ணாடி',
      category: 'Exterior',
      description: 'Insulating glass cover',
      tamilDescription: 'கண்ணாடி',
      specs: 'Tempered optical glass',
      shape: 'roundedPlate',
      position: [-1.8, 0.2, 0.9],
      rotation: [0, 0, 0],
      scale: [0.9, 0.15, 0.8],
      explodeOffset: [-0.8, 0.3, 0],
      color: '#cbd5e1',
      metalness: 0.1,
      roughness: 0.08,
    },
    {
      id: 'brake-front',
      name: 'Carbon-Ceramic Brake Disc',
      tamilName: 'பிரேக் டிஸ்க்',
      category: 'Braking',
      description: 'High-friction rotor',
      tamilDescription: 'பிரேக்',
      specs: 'Ventilated ceramic disc',
      shape: 'brakeDisc',
      position: [1.1, -0.35, 0.8],
      rotation: [0, 0, 0],
      scale: [0.5, 0.5, 0.2],
      explodeOffset: [0.9, -0.3, 0.4],
      color: '#52525b',
      metalness: 0.6,
      roughness: 0.4,
    },
  ],
};

test('returns standby ambient report when High-Speed thermal overlay is inactive', () => {
  const cfg: SimulationConfig = {
    mode: 'damage_test',
    speedKmh: 320,
    stressLevel: 0.8,
    circuitLoad: 0.7,
    thermalOverlay: false,
  };
  const report = computeThermalAnalysis(SAMPLE_MODEL, {}, cfg, 1.5);
  assert.equal(report.active, false);
  assert.equal(report.thermalStatus, 'STANDBY');
  assert.equal(report.peakTempC, report.ambientTempC);
  assert.equal(report.hotspots.length, 0);
});

test('high-speed thermal overlay generates hotspots and scales temperatures with speed', () => {
  const lowSpeedCfg: SimulationConfig = {
    mode: 'damage_test',
    speedKmh: 120,
    stressLevel: 0.5,
    circuitLoad: 0.7,
    thermalOverlay: true,
  };
  const highSpeedCfg: SimulationConfig = {
    ...lowSpeedCfg,
    speedKmh: 340,
    stressLevel: 0.85,
  };

  const lowReport = computeThermalAnalysis(SAMPLE_MODEL, {}, lowSpeedCfg, 0);
  const highReport = computeThermalAnalysis(SAMPLE_MODEL, {}, highSpeedCfg, 0);

  assert.equal(lowReport.active, true);
  assert.equal(highReport.active, true);
  assert.ok(highReport.peakTempC > lowReport.peakTempC + 150);
  assert.ok(highReport.totalDissipationW > lowReport.totalDissipationW);
  assert.equal(highReport.hotspots.length, 4);
  assert.equal(highReport.hotspots[0].partId, 'engine');
  assert.equal(highReport.thermalStatus, 'CRITICAL');
});

test('respects PartOverride material finish for thermal conductivity & dissipation', () => {
  const cfg: SimulationConfig = {
    mode: 'damage_test',
    speedKmh: 300,
    stressLevel: 0.7,
    circuitLoad: 0.7,
    thermalOverlay: true,
  };

  const glassOverrides: Record<string, PartOverride> = {
    'glass-panel': { finish: 'opticalGlass' },
  };
  const copperOverrides: Record<string, PartOverride> = {
    'glass-panel': { finish: 'copperCoil' },
  };

  const glassReport = computeThermalAnalysis(SAMPLE_MODEL, glassOverrides, cfg, 0);
  const copperReport = computeThermalAnalysis(SAMPLE_MODEL, copperOverrides, cfg, 0);

  assert.ok(
    copperReport.parts['glass-panel'].conductivity >
      glassReport.parts['glass-panel'].conductivity + 0.6
  );
  assert.ok(
    copperReport.parts['glass-panel'].heatFluxW > glassReport.parts['glass-panel'].heatFluxW
  );
});

test('FLIR Ironbow color ramp transitions smoothly from cool indigo to bright incandescent white', () => {
  const cold = sampleThermalIronbowRgb(0);
  const mid = sampleThermalIronbowRgb(0.58);
  const hot = sampleThermalIronbowRgb(1);

  // Cold has dominant blue, mid has high red/orange, hot is bright across all channels
  assert.ok(cold[2] > cold[0]);
  assert.ok(mid[0] > 0.85);
  assert.ok(hot[0] > 0.95 && hot[1] > 0.95 && hot[2] > 0.85);
  assert.match(sampleThermalIronbowHex(0.75), /^#[0-9a-f]{6}$/);
});
