import type {
  CornerDeformTuple,
  DrawnObject3D,
  HandDrawFinishType,
  HandDrawPrimitiveType,
  PartAnimationType,
  PcbBoardVariant,
  Vec3Tuple,
} from '../types/hololab';

export type HardwareImageKey =
  | 'esp32'
  | 'rpi5'
  | 'arduino'
  | 'stm32'
  | 'breadboard'
  | 'ultrasonic'
  | 'oled'
  | 'dht'
  | 'pir'
  | 'mq2'
  | 'servo'
  | 'relay'
  | 'motorFan'
  | 'soil'
  | 'resistor'
  | 'capacitor'
  | 'mosfet'
  | 'led'
  | 'inductor'
  | 'usb';

export function resolveHardwareImageKey(
  name: string,
  category: string,
  pcbVariant?: PcbBoardVariant
): HardwareImageKey {
  const n = name.toLowerCase();
  const c = category.toLowerCase();
  if (pcbVariant === 'esp32' || n.includes('esp32') || n.includes('esp8266') || n.includes('nodemcu')) return 'esp32';
  if (pcbVariant === 'rpi5' || n.includes('raspberry') || n.includes('rpi')) return 'rpi5';
  if (pcbVariant === 'arduino' || n.includes('arduino') || n.includes('uno') || n.includes('nano') || n.includes('mega')) return 'arduino';
  if (pcbVariant === 'stm32' || n.includes('stm32') || n.includes('bluepill') || n.includes('cortex')) return 'stm32';
  if (n.includes('breadboard') || n.includes('jumper') || n.includes('wire') || n.includes('trace') || c === 'wires' || c === 'routing') return 'breadboard';
  if (n.includes('hc-sr04') || n.includes('ultrasonic') || n.includes('vl53') || n.includes('laser') || n.includes('tof')) return 'ultrasonic';
  if (n.includes('dht') || n.includes('bme') || n.includes('bmp') || n.includes('temp') || n.includes('humid') || n.includes('ds18b20') || n.includes('ntc') || n.includes('thermistor') || n.includes('baro')) return 'dht';
  if (n.includes('pir') || n.includes('motion') || n.includes('hc-sr501') || n.includes('max30102') || n.includes('pulse')) return 'pir';
  if (n.includes('mq-') || n.includes('mq2') || n.includes('mq135') || n.includes('gas') || n.includes('smoke') || n.includes('sound') || n.includes('ky-038') || n.includes('flame') || n.includes('piezo') || n.includes('vibration')) return 'mq2';
  if (n.includes('soil') || n.includes('moisture') || n.includes('rain') || n.includes('water') || n.includes('ir ') || n.includes('obstacle') || n.includes('ldr') || n.includes('hall') || n.includes('touch') || n.includes('tcs') || n.includes('load') || n.includes('hx711') || n.includes('fsr') || n.includes('pressure')) return 'soil';
  if (n.includes('mpu6050') || n.includes('gps') || n.includes('neo-6m') || n.includes('rfid') || n.includes('rc522') || n.includes('rotary') || n.includes('ky-040') || n.includes('joystick') || n.includes('ky-023')) return 'stm32';
  if (n.includes('oled') || n.includes('ssd1306') || n.includes('lcd') || n.includes('display') || c === 'displays') return 'oled';
  if (n.includes('servo') || n.includes('sg90') || n.includes('actuator')) return 'servo';
  if (n.includes('fan') || n.includes('motor') || n.includes('cooler') || n.includes('turbine') || c === 'fans' || c === 'motors') return 'motorFan';
  if (n.includes('relay') || n.includes('switch') || n.includes('fuse') || c === 'switches') return 'relay';
  if (n.includes('led') || n.includes('rgb') || c === 'leds') return 'led';
  if (n.includes('resistor') || n.includes('potentiometer') || n.includes('ohm')) return 'resistor';
  if (n.includes('capacitor') || n.includes('cap ') || n.includes('battery') || n.includes('cell')) return 'capacitor';
  if (n.includes('inductor') || n.includes('coil') || n.includes('antenna') || n.includes('via')) return 'inductor';
  if (n.includes('usb') || n.includes('header') || n.includes('connector') || n.includes('port') || n.includes('mounting') || c === 'connectors') return 'usb';
  if (n.includes('mosfet') || n.includes('ldo') || n.includes('regulator') || n.includes('mcu') || n.includes('qfn') || n.includes('diode') || n.includes('crystal') || n.includes('heatsink') || n.includes('shield') || c === 'semis' || c === 'ics' || c === 'thermal') return 'mosfet';
  if (c === 'sensors') return 'ultrasonic';
  return 'esp32';
}

export interface MegaCatalogItem {
  id: string;
  name: string;
  category: string;
  shape: HandDrawPrimitiveType;
  color: string;
  colorB?: string;
  scale: Vec3Tuple;
  rotation?: Vec3Tuple;
  bendAngleDeg?: number;
  cornerDeforms?: CornerDeformTuple;
  surfaceText?: string;
  monogram?: string;
  seed?: number;
  shapeSignature?: string;
  finish: HandDrawFinishType;
  pcbVariant?: PcbBoardVariant;
  imageKey?: HardwareImageKey;
  description: string;
  source?: string;
  spec?: string;
  thumbId: string;
}

export interface MegaColorSwatch {
  id: string;
  name: string;
  family: string;
  hex: string;
  hexB?: string; // Present when this is a dual-color merge/blend swatch
  isMerge: boolean;
}

export interface MegaAnimationPreset {
  id: string;
  name: string;
  category: 'Rotate' | 'Loop' | 'Float' | 'Pulse' | 'Wave' | 'Effect';
  animType: PartAnimationType;
  speed: number;
  amplitude: number;
  direction: 1 | -1;
  loopMode: 'infinite' | 'pingpong' | 'burst';
  badge: string;
}

export interface EceFirmwareTemplate {
  id: string;
  label: string;
  board: 'esp32' | 'raspberry_pi' | 'arduino' | 'breadboard';
  language: 'MicroPython' | 'Arduino C++' | 'Python GPIO' | 'Netlist';
  simAnim: PartAnimationType;
  simColor: string;
  code: string;
}

export const ECE_FIRMWARE_TEMPLATES: readonly EceFirmwareTemplate[] = [
  {
    id: 'esp32_blink_wifi',
    label: 'ESP32 LED Blink + WiFi',
    board: 'esp32',
    language: 'MicroPython',
    simAnim: 'pulseGlow',
    simColor: '#22c55e',
    code: `from machine import Pin\nimport time, network\nled = Pin(2, Pin.OUT)\nwlan = network.WLAN(network.STA_IF)\nwlan.active(True)\nwhile True:\n    led.value(1); time.sleep(0.35)\n    led.value(0); time.sleep(0.35)`,
  },
  {
    id: 'esp32_fan_pwm',
    label: 'ESP32 Smart Fan PWM',
    board: 'esp32',
    language: 'Arduino C++',
    simAnim: 'spinZ',
    simColor: '#38bdf8',
    code: `const int FAN_PIN = 18;\nvoid setup() {\n  ledcAttach(FAN_PIN, 25000, 8);\n}\nvoid loop() {\n  for (int d = 80; d <= 255; d += 15) {\n    ledcWrite(FAN_PIN, d);\n    delay(120);\n  }\n}`,
  },
  {
    id: 'rpi5_gpio_sensor',
    label: 'Raspberry Pi 5 GPIO + Fan',
    board: 'raspberry_pi',
    language: 'Python GPIO',
    simAnim: 'spinY',
    simColor: '#10b981',
    code: `import RPi.GPIO as GPIO, time\nGPIO.setmode(GPIO.BCM)\nGPIO.setup(18, GPIO.OUT)\npwm = GPIO.PWM(18, 1000)\npwm.start(65)\nwhile True:\n    print("TEMP=42.3C FAN=65%")\n    time.sleep(1.0)`,
  },
  {
    id: 'arduino_servo_sweep',
    label: 'Arduino Servo Sweep',
    board: 'arduino',
    language: 'Arduino C++',
    simAnim: 'bounce',
    simColor: '#f59e0b',
    code: `#include <Servo.h>\nServo s;\nvoid setup() { s.attach(9); }\nvoid loop() {\n  for (int a=0; a<=180; a+=5) { s.write(a); delay(15); }\n  for (int a=180; a>=0; a-=5) { s.write(a); delay(15); }\n}`,
  },
  {
    id: 'breadboard_led_chase',
    label: 'Breadboard 4-LED Chase',
    board: 'breadboard',
    language: 'Netlist',
    simAnim: 'orbit',
    simColor: '#ef4444',
    code: `NET VCC 5V -> BB.POS_RAIL\nNET GND 0V -> BB.NEG_RAIL\nWIRE ESP32.IO2  -> R1(220R) -> LED1(RED) -> GND\nWIRE ESP32.IO4  -> R2(220R) -> LED2(GRN) -> GND\nWIRE ESP32.IO16 -> R3(220R) -> LED3(BLU) -> GND`,
  },
];

/** Blend two hex colors smoothly by ratio t (0..1). */
export function blendTwoHexColors(hexA: string, hexB: string, t = 0.5): string {
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    return [
      parseInt(full.slice(0, 2), 16) || 0,
      parseInt(full.slice(2, 4), 16) || 0,
      parseInt(full.slice(4, 6), 16) || 0,
    ];
  };
  const ratio = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r1 + (r2 - r1) * ratio)}${toHex(g1 + (g2 - g1) * ratio)}${toHex(b1 + (b2 - b1) * ratio)}`;
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0, g = 0, b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const hex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

// =========================================================================
// 1. 500+ COLORS & DUAL-COLOR MERGE SWATCHES (540 entries)
// =========================================================================
const COLOR_FAMILIES: ReadonlyArray<{ name: string; hue: number }> = [
  { name: 'Ruby', hue: 0 },
  { name: 'Crimson', hue: 12 },
  { name: 'Coral', hue: 24 },
  { name: 'Amber', hue: 38 },
  { name: 'Gold', hue: 48 },
  { name: 'Lemon', hue: 58 },
  { name: 'Lime', hue: 82 },
  { name: 'Emerald', hue: 138 },
  { name: 'Mint', hue: 162 },
  { name: 'Teal', hue: 178 },
  { name: 'Cyan', hue: 192 },
  { name: 'Sky', hue: 205 },
  { name: 'Cobalt', hue: 222 },
  { name: 'Indigo', hue: 244 },
  { name: 'Violet', hue: 268 },
  { name: 'Amethyst', hue: 286 },
  { name: 'Magenta', hue: 312 },
  { name: 'Rose', hue: 340 },
];

const CURATED_MERGE_PAIRS: ReadonlyArray<{ name: string; a: string; b: string }> = [
  { name: 'Red + Green Merge', a: '#ef4444', b: '#22c55e' },
  { name: 'Red + Gold Lava', a: '#ef4444', b: '#f59e0b' },
  { name: 'Cyan + Violet Neon', a: '#06b6d4', b: '#8b5cf6' },
  { name: 'Ocean + Mint Wave', a: '#0284c7', b: '#34d399' },
  { name: 'Rose + Indigo Dusk', a: '#f43f5e', b: '#4f46e5' },
  { name: 'Lime + Teal Pulse', a: '#84cc16', b: '#14b8a6' },
  { name: 'Sunset + Pink Glow', a: '#fb923c', b: '#ec4899' },
  { name: 'Gold + Emerald Royal', a: '#eab308', b: '#10b981' },
  { name: 'Blue + Red Cyber', a: '#3b82f6', b: '#ef4444' },
  { name: 'White + Cyan Ice', a: '#f8fafc', b: '#38bdf8' },
  { name: 'Black + Gold Stealth', a: '#0f172a', b: '#f59e0b' },
  { name: 'Violet + Orange Heat', a: '#7c3aed', b: '#f97316' },
];

export const MEGA_COLORS_CATALOG: readonly MegaColorSwatch[] = (() => {
  const out: MegaColorSwatch[] = [];
  // Explicit popular merge pairs first
  CURATED_MERGE_PAIRS.forEach((p, idx) => {
    out.push({
      id: `merge-curated-${idx}`,
      name: p.name,
      family: 'Merge',
      hex: p.a,
      hexB: p.b,
      isMerge: true,
    });
  });

  // 18 families × 24 shade variations = 432 solid colors
  const sats = [92, 72, 52];
  const lights = [22, 32, 42, 50, 58, 66, 74, 84];
  let i = 0;
  for (const fam of COLOR_FAMILIES) {
    for (const s of sats) {
      for (const l of lights) {
        out.push({
          id: `col-${fam.name.toLowerCase()}-${i++}`,
          name: `${fam.name} ${s}/${l}`,
          family: fam.name,
          hex: hslToHex(fam.hue, s, l),
          isMerge: false,
        });
      }
    }
  }

  // Neutrals & Metallics (24)
  for (let n = 0; n < 24; n++) {
    const l = Math.round((n / 23) * 96);
    out.push({
      id: `col-neutral-${n}`,
      name: `Slate Tone ${l}%`,
      family: 'Neutral',
      hex: hslToHex(220, 12, l),
      isMerge: false,
    });
  }

  // Procedural dual-color merges (72 more merges -> total 540!)
  for (let a = 0; a < 9; a++) {
    for (let b = 0; b < 8; b++) {
      const famA = COLOR_FAMILIES[a * 2];
      const famB = COLOR_FAMILIES[(a * 2 + b + 3) % COLOR_FAMILIES.length];
      out.push({
        id: `merge-proc-${a}-${b}`,
        name: `${famA.name} × ${famB.name}`,
        family: 'Merge',
        hex: hslToHex(famA.hue, 88, 52),
        hexB: hslToHex(famB.hue, 88, 52),
        isMerge: true,
      });
    }
  }
  return out;
})();

// =========================================================================
// 2. 500+ 3D ELEMENTS (528 entries: Box, Wire, Pipe, Gears, Shapes, Tech)
// =========================================================================
const ELEMENT_BASE_SPECS: ReadonlyArray<{
  prefix: string;
  cat: string;
  shape: HandDrawPrimitiveType;
  thumb: string;
  color: string;
  scale: Vec3Tuple;
}> = [
  { prefix: 'Cube Box', cat: 'Boxes', shape: 'box', thumb: 'cube', color: '#38bdf8', scale: [0.8, 0.8, 0.8] },
  { prefix: 'Chamfer Box', cat: 'Boxes', shape: 'chamferCube', thumb: 'cube', color: '#60a5fa', scale: [0.9, 0.7, 0.8] },
  { prefix: 'Wire Conduit', cat: 'Wires', shape: 'line3d', thumb: 'line_straight', color: '#ef4444', scale: [1.1, 0.14, 0.14] },
  { prefix: 'Flex Wire Curve', cat: 'Wires', shape: 'sCurvePipe', thumb: 'freehand_line', color: '#22c55e', scale: [1.1, 0.35, 0.35] },
  { prefix: 'Coiled Wire', cat: 'Wires', shape: 'coilPipe', thumb: 'torus', color: '#f59e0b', scale: [0.7, 0.9, 0.7] },
  { prefix: 'Elbow Pipe', cat: 'Pipes', shape: 'elbowPipe', thumb: 'curved_line', color: '#94a3b8', scale: [0.9, 0.9, 0.4] },
  { prefix: 'T-Junction Pipe', cat: 'Pipes', shape: 'tPipe', thumb: 'empty_obj', color: '#64748b', scale: [1.0, 0.8, 0.4] },
  { prefix: 'Cylinder Drum', cat: 'Primitives', shape: 'cylinder', thumb: 'cylinder', color: '#06b6d4', scale: [0.65, 1.0, 0.65] },
  { prefix: 'UV Sphere Orb', cat: 'Primitives', shape: 'sphere', thumb: 'uv_sphere', color: '#8b5cf6', scale: [0.8, 0.8, 0.8] },
  { prefix: 'Cone Spire', cat: 'Primitives', shape: 'cone', thumb: 'cone', color: '#a855f7', scale: [0.7, 1.1, 0.7] },
  { prefix: 'Torus Ring', cat: 'Primitives', shape: 'torus', thumb: 'torus', color: '#ec4899', scale: [0.9, 0.9, 0.35] },
  { prefix: 'Pyramid Peak', cat: 'Primitives', shape: 'pyramid', thumb: 'pyramid', color: '#fbbf24', scale: [0.85, 0.95, 0.85] },
  { prefix: 'L-Bracket Mount', cat: 'Structure', shape: 'lBracket', thumb: 'rectangle', color: '#cbd5e1', scale: [0.9, 0.8, 0.35] },
  { prefix: 'Steel Beam', cat: 'Structure', shape: 'rectBeam', thumb: 'rectangle', color: '#64748b', scale: [1.5, 0.3, 0.3] },
  { prefix: 'Truss Bar', cat: 'Structure', shape: 'trussBar', thumb: 'grids', color: '#94a3b8', scale: [1.6, 0.4, 0.4] },
  { prefix: 'Slotted Plate', cat: 'Structure', shape: 'slottedPlate', thumb: 'plane', color: '#475569', scale: [1.2, 0.14, 0.8] },
  { prefix: 'Spur Gear', cat: 'Mechanical', shape: 'spurGear', thumb: 'patterns', color: '#eab308', scale: [0.9, 0.9, 0.25] },
  { prefix: 'Ball Bearing', cat: 'Mechanical', shape: 'ballBearing', thumb: 'circle', color: '#e2e8f0', scale: [0.85, 0.85, 0.28] },
  { prefix: 'Hex Bolt', cat: 'Mechanical', shape: 'hexBolt', thumb: 'polygon', color: '#94a3b8', scale: [0.45, 0.85, 0.45] },
  { prefix: 'Turbine Rotor', cat: 'Mechanical', shape: 'turbineRotor', thumb: 'patterns', color: '#0ea5e9', scale: [1.1, 1.1, 0.32] },
  { prefix: 'Frame Border', cat: 'Design', shape: 'rectFrame', thumb: 'frames', color: '#c4b5fd', scale: [1.2, 0.9, 0.16] },
  { prefix: 'Star Badge', cat: 'Design', shape: 'star5', thumb: 'star', color: '#facc15', scale: [0.9, 0.9, 0.2] },
  { prefix: 'Diamond Gem', cat: 'Design', shape: 'diamondGem', thumb: 'decorative', color: '#22d3ee', scale: [0.7, 0.95, 0.7] },
  { prefix: 'Arrow Pointer', cat: 'Design', shape: 'arrow3d', thumb: 'arrow_line', color: '#34d399', scale: [1.1, 0.4, 0.25] },
];

const VARIANT_STYLES = [
  'Standard', 'Mini', 'Wide', 'Heavy', 'Pro', 'Hollow', 'Slim', 'Tall', 'Dual', 'Reinforced',
  'Flex', 'Studio', 'Mk-II', 'Neon', 'Titanium', 'Carbon', 'Matte', 'Chrome', 'Modular', 'Nano',
  'Long', 'Corner',
];

const FINISH_CYCLE: readonly HandDrawFinishType[] = ['metallic', 'glossy', 'matte', 'neon'];

export const MEGA_ELEMENTS_CATALOG: readonly MegaCatalogItem[] = (() => {
  const out: MegaCatalogItem[] = [];
  let idx = 0;
  for (let bIdx = 0; bIdx < ELEMENT_BASE_SPECS.length; bIdx++) {
    const base = ELEMENT_BASE_SPECS[bIdx];
    for (let v = 0; v < VARIANT_STYLES.length; v++) {
      const st = VARIANT_STYLES[v];
      const seed = idx * 13 + bIdx * 31 + v * 7 + 5;
      // Guarantee distinct width/height/depth proportions for every single element
      const fx = 0.55 + ((seed * 17) % 95) / 100; // 0.55..1.49
      const fy = 0.45 + ((seed * 23) % 105) / 100; // 0.45..1.49
      const fz = 0.35 + ((seed * 29) % 100) / 100; // 0.35..1.34
      const scale: Vec3Tuple = [
        Number((base.scale[0] * fx).toFixed(2)),
        Number((base.scale[1] * fy).toFixed(2)),
        Number((base.scale[2] * fz).toFixed(2)),
      ];
      // Clean upright orientation so the spawned 3D mesh matches its 1:1 icon silhouette immediately!
      const rot: Vec3Tuple = [0, Number((((seed * 19) % 40 - 20) * (Math.PI / 180)).toFixed(3)), 0];
      const hue = (idx * 37 + bIdx * 19) % 360;
      const colA = hslToHex(hue, 78 + (v % 20), 50 + (bIdx % 14));
      const colB = hslToHex((hue + 65 + (v * 13) % 90) % 360, 82, 42);
      const shapeSignature = `${base.shape}|s${seed}|${scale.join('x')}`;
      out.push({
        id: `el-${idx++}`,
        name: `${st} ${base.prefix}`,
        category: base.cat,
        shape: base.shape,
        color: colA,
        colorB: colB,
        scale,
        rotation: rot,
        seed,
        shapeSignature,
        finish: FINISH_CYCLE[idx % FINISH_CYCLE.length],
        description: `${st} ${base.prefix} (${base.cat}) — exact 1:1 3D shape matching its icon.`,
        thumbId: base.thumb,
      });
    }
  }
  return out; // 24 * 22 = 528 elements with exact 1:1 icon-to-mesh fidelity!
})();

// =========================================================================
// 3. 500+ ANIMATIONS & LOOP EFFECTS (520 entries)
// =========================================================================
const ANIM_BASES: ReadonlyArray<{
  label: string;
  cat: MegaAnimationPreset['category'];
  type: PartAnimationType;
}> = [
  { label: 'Turntable Spin Y', cat: 'Rotate', type: 'spinY' },
  { label: 'Flip Roll X', cat: 'Rotate', type: 'spinX' },
  { label: 'Propeller Spin Z', cat: 'Rotate', type: 'spinZ' },
  { label: '360° Orbital Loop', cat: 'Loop', type: 'orbit' },
  { label: 'Zero-G Hover Float', cat: 'Float', type: 'bounce' },
  { label: 'Heartbeat Glow Pulse', cat: 'Pulse', type: 'pulseGlow' },
  { label: 'Gyro Tilt Spin', cat: 'Rotate', type: 'spinY' },
  { label: 'Fan Blade Loop', cat: 'Loop', type: 'spinZ' },
  { label: 'Spring Wave Bounce', cat: 'Wave', type: 'bounce' },
  { label: 'Energy Core Strobe', cat: 'Effect', type: 'pulseGlow' },
  { label: 'Satellite Drift', cat: 'Loop', type: 'orbit' },
  { label: 'Showcase Turntable', cat: 'Rotate', type: 'spinY' },
  { label: 'Pendulum Harmonic', cat: 'Wave', type: 'spinZ' },
  { label: 'Levitate Breathe', cat: 'Float', type: 'bounce' },
  { label: 'Neon Beacon Flash', cat: 'Effect', type: 'pulseGlow' },
  { label: 'Helix Spiral Loop', cat: 'Loop', type: 'orbit' },
  { label: 'Flip Card Showcase', cat: 'Rotate', type: 'spinX' },
  { label: 'Dynamo Whirl', cat: 'Rotate', type: 'spinZ' },
  { label: 'Sonar Ripple Glow', cat: 'Pulse', type: 'pulseGlow' },
  { label: 'Buoyant Bobbing', cat: 'Float', type: 'bounce' },
];

const ANIM_SPEEDS: ReadonlyArray<{ label: string; speed: number; dir: 1 | -1 }> = [
  { label: '0.25x Ultra Slow', speed: 0.25, dir: 1 },
  { label: '0.5x Smooth', speed: 0.5, dir: 1 },
  { label: '0.75x Calm', speed: 0.75, dir: 1 },
  { label: '1.0x Normal', speed: 1.0, dir: 1 },
  { label: '1.5x Dynamic', speed: 1.5, dir: 1 },
  { label: '2.0x Fast', speed: 2.0, dir: 1 },
  { label: '3.0x Turbo', speed: 3.0, dir: 1 },
  { label: '4.0x Hyper', speed: 4.0, dir: 1 },
  { label: '0.5x Rev', speed: 0.5, dir: -1 },
  { label: '1.0x Rev', speed: 1.0, dir: -1 },
  { label: '1.8x Rev', speed: 1.8, dir: -1 },
  { label: '2.5x Rev', speed: 2.5, dir: -1 },
  { label: 'Ping-Pong Soft', speed: 0.9, dir: 1 },
  { label: 'Ping-Pong Fast', speed: 1.7, dir: 1 },
  { label: 'Burst Pulse', speed: 2.2, dir: 1 },
  { label: 'Cinematic Drift', speed: 0.35, dir: 1 },
  { label: 'Showroom Loop', speed: 0.65, dir: 1 },
  { label: 'Arcade Bounce', speed: 1.35, dir: 1 },
  { label: 'Quantum Shimmer', speed: 2.8, dir: -1 },
  { label: 'Eco Idle', speed: 0.4, dir: 1 },
  { label: 'Sync Beat 90', speed: 1.15, dir: 1 },
  { label: 'Sync Beat 120', speed: 1.6, dir: 1 },
  { label: 'Sync Beat 140', speed: 2.1, dir: 1 },
  { label: 'Reverse Hover', speed: 1.25, dir: -1 },
  { label: 'Precision Step', speed: 0.85, dir: 1 },
  { label: 'Power Ramp', speed: 2.4, dir: 1 },
];

export const MEGA_ANIMATIONS_CATALOG: readonly MegaAnimationPreset[] = (() => {
  const out: MegaAnimationPreset[] = [];
  let idx = 0;
  for (const base of ANIM_BASES) {
    for (const sp of ANIM_SPEEDS) {
      out.push({
        id: `anim-${idx++}`,
        name: `${base.label} · ${sp.label}`,
        category: base.cat,
        animType: base.type,
        speed: sp.speed,
        amplitude: base.cat === 'Float' ? 0.25 : 0.45,
        direction: sp.dir,
        loopMode: sp.label.includes('Ping-Pong') ? 'pingpong' : sp.label.includes('Burst') ? 'burst' : 'infinite',
        badge: `${sp.dir > 0 ? '↻' : '↺'} ${sp.speed}x`,
      });
    }
  }
  return out; // 20 * 26 = 520 animations!
})();

// =========================================================================
// 4. 500+ PCB BOARD PARTS (520 entries)
// =========================================================================
const PCB_PART_BASES: ReadonlyArray<{
  name: string;
  cat: string;
  shape: HandDrawPrimitiveType;
  thumb: string;
  color: string;
  scale: Vec3Tuple;
}> = [
  { name: 'SMD Resistor', cat: 'Passives', shape: 'box', thumb: 'rectangle', color: '#1e293b', scale: [0.35, 0.1, 0.18] },
  { name: 'MLCC Capacitor', cat: 'Passives', shape: 'box', thumb: 'square', color: '#b45309', scale: [0.3, 0.12, 0.2] },
  { name: 'Electrolytic Cap', cat: 'Passives', shape: 'capacitorCan', thumb: 'cylinder', color: '#0284c7', scale: [0.32, 0.55, 0.32] },
  { name: 'Power Inductor', cat: 'Passives', shape: 'inductorCoil', thumb: 'torus', color: '#64748b', scale: [0.42, 0.26, 0.42] },
  { name: 'Schottky Diode', cat: 'Semis', shape: 'cylinder', thumb: 'cylinder', color: '#0f172a', scale: [0.42, 0.18, 0.18] },
  { name: 'SMD LED 0805', cat: 'LEDs', shape: 'ledDiode', thumb: 'light_obj', color: '#22c55e', scale: [0.28, 0.28, 0.28] },
  { name: 'MOSFET TO-220', cat: 'Semis', shape: 'microchipIc', thumb: 'rectangle', color: '#334155', scale: [0.55, 0.48, 0.22] },
  { name: 'LDO Regulator', cat: 'Power', shape: 'microchipIc', thumb: 'square', color: '#0f172a', scale: [0.48, 0.18, 0.32] },
  { name: 'MCU QFN Package', cat: 'ICs', shape: 'microchipIc', thumb: 'square', color: '#111827', scale: [0.65, 0.16, 0.65] },
  { name: 'Crystal Oscillator', cat: 'Timing', shape: 'capsule', thumb: 'gradients', color: '#cbd5e1', scale: [0.44, 0.18, 0.24] },
  { name: 'Pin Header Strip', cat: 'Connectors', shape: 'rectBeam', thumb: 'grids', color: '#eab308', scale: [0.95, 0.28, 0.18] },
  { name: 'USB-C Port', cat: 'Connectors', shape: 'usbConnector', thumb: 'rectangle', color: '#94a3b8', scale: [0.55, 0.22, 0.42] },
  { name: 'Copper Trace', cat: 'Routing', shape: 'line3d', thumb: 'line_straight', color: '#f59e0b', scale: [1.1, 0.05, 0.08] },
  { name: 'Thermal Via Pad', cat: 'Routing', shape: 'discRing', thumb: 'circle', color: '#d97706', scale: [0.26, 0.08, 0.26] },
  { name: 'FR4 Substrate Tile', cat: 'Boards', shape: 'pcbBoard', thumb: 'plane', color: '#15803d', scale: [1.5, 0.14, 1.1] },
  { name: 'Heatsink Fin', cat: 'Thermal', shape: 'heatsinkFin', thumb: 'grids', color: '#64748b', scale: [0.7, 0.42, 0.7] },
  { name: 'Reset Tact Switch', cat: 'IO', shape: 'box', thumb: 'square', color: '#f8fafc', scale: [0.3, 0.2, 0.3] },
  { name: 'Resettable Fuse', cat: 'Power', shape: 'box', thumb: 'rectangle', color: '#10b981', scale: [0.35, 0.14, 0.22] },
  { name: 'RF Shield Can', cat: 'RF', shape: 'rectFrame', thumb: 'frames', color: '#e2e8f0', scale: [0.85, 0.22, 0.85] },
  { name: 'Mounting Hole', cat: 'Mechanical', shape: 'torus', thumb: 'circle', color: '#fbbf24', scale: [0.32, 0.32, 0.08] },
];

const PCB_RATINGS = [
  '0402', '0603', '0805', '1206', '1Ω', '10Ω', '100Ω', '220Ω', '330Ω', '1kΩ',
  '4.7kΩ', '10kΩ', '100kΩ', '100nF', '1µF', '10µF', '100µF', '470µF', '3.3V', '5V',
  '12V', '24V', '1A', '2A', '5A', 'Pro',
];

export const MEGA_PCB_PARTS_CATALOG: readonly MegaCatalogItem[] = (() => {
  const out: MegaCatalogItem[] = [];
  let idx = 0;
  for (const base of PCB_PART_BASES) {
    for (const r of PCB_RATINGS) {
      const fullName = `${base.name} (${r})`;
      const pcbVariant: PcbBoardVariant | undefined = base.shape === 'pcbBoard' ? 'custom' : undefined;
      out.push({
        id: `pcb-${idx++}`,
        name: fullName,
        category: base.cat,
        shape: base.shape,
        color: base.color,
        scale: base.scale,
        finish: base.cat === 'LEDs' ? 'neon' : base.cat === 'Routing' ? 'metallic' : 'matte',
        pcbVariant,
        imageKey: resolveHardwareImageKey(fullName, base.cat, pcbVariant),
        description: `PCB footprint ${base.name} rated ${r} — drag onto board or click to add.`,
        source: 'KiCad / Open-Source PCB Lib',
        spec: r,
        thumbId: base.thumb,
      });
    }
  }
  return out; // 20 * 26 = 520 PCB parts!
})();

// =========================================================================
// 5. 550+ ELECTRICAL, PCB & REAL SENSORS ECE COMPONENTS
// =========================================================================
const ECE_CORE_FIRST: readonly MegaCatalogItem[] = [
  { id: 'ece-core-esp32', name: 'ESP32-WROOM-32 DevKit', category: 'MCU', shape: 'pcbBoard', pcbVariant: 'esp32', imageKey: 'esp32', color: '#0f172a', scale: [1.55, 0.34, 0.84], finish: 'matte', description: 'Wi-Fi + BLE 38-pin microcontroller — supports MicroPython/Arduino firmware.', source: 'Espressif Open-Source', spec: '3.3V · 240MHz', thumbId: 'graphics_3d' },
  { id: 'ece-core-rpi5', name: 'Raspberry Pi 5 (8GB)', category: 'SBC', shape: 'pcbBoard', pcbVariant: 'rpi5', imageKey: 'rpi5', color: '#15803d', scale: [1.9, 0.38, 1.25], finish: 'matte', description: 'Quad-core ARM64 SBC with 40-pin GPIO — supports Python GPIO code.', source: 'Raspberry Pi Hardware', spec: '5V 5A USB-C', thumbId: 'grids' },
  { id: 'ece-core-arduino', name: 'Arduino Uno R3', category: 'MCU', shape: 'pcbBoard', pcbVariant: 'arduino', imageKey: 'arduino', color: '#0284c7', scale: [1.7, 0.34, 1.18], finish: 'matte', description: 'ATmega328P prototyping board for PWM, servos, and sensors.', source: 'Arduino Open-Source', spec: '5V · 16MHz', thumbId: 'graphics_3d' },
  { id: 'ece-core-stm32', name: 'STM32F103 BluePill', category: 'MCU', shape: 'pcbBoard', pcbVariant: 'stm32', imageKey: 'stm32', color: '#1d4ed8', scale: [1.3, 0.28, 0.65], finish: 'matte', description: 'ARM Cortex-M3 72MHz industrial control board.', source: 'ST Open Hardware', spec: '3.3V · 72MHz', thumbId: 'rectangle' },
  { id: 'ece-core-breadboard', name: 'Breadboard 830-Tie', category: 'Boards', shape: 'slottedPlate', imageKey: 'breadboard', color: '#f1f5f9', scale: [2.0, 0.22, 0.9], finish: 'matte', description: 'Solderless prototyping breadboard with power rails & tie points.', source: 'Open-Source ECE', spec: '830 pts', thumbId: 'grids' },
  { id: 'ece-core-oled', name: 'OLED SSD1306 0.96"', category: 'Displays', shape: 'rectFrame', imageKey: 'oled', color: '#0ea5e9', scale: [0.95, 0.68, 0.18], finish: 'glossy', description: 'I2C 128×64 monochrome OLED display module.', source: 'Open-Source ECE', spec: 'I2C · 3.3–5V', thumbId: 'frames' },
  { id: 'ece-core-servo', name: 'SG90 Micro Servo', category: 'Motors', shape: 'box', imageKey: 'servo', color: '#2563eb', scale: [0.78, 0.56, 0.42], finish: 'glossy', description: '9g 180° PWM rotary servo actuator with horn arm.', source: 'Open-Source ECE', spec: '5V · 1.8kg·cm', thumbId: 'cube' },
  { id: 'ece-core-relay', name: '5V 1-Ch Relay Module', category: 'Switches', shape: 'box', imageKey: 'relay', color: '#0284c7', scale: [0.85, 0.55, 0.62], finish: 'glossy', description: 'Opto-isolated 10A 250VAC Songle relay switching board.', source: 'Open-Source ECE', spec: '5V · 10A', thumbId: 'rectangle' },
  { id: 'ece-core-fan', name: '12V Brushless Cooling Fan', category: 'Fans', shape: 'turbineRotor', imageKey: 'motorFan', color: '#334155', scale: [1.0, 1.0, 0.3], finish: 'matte', description: 'Compact 4010 brushless DC fan & rotor.', source: 'Open-Source ECE', spec: '12V · PWM', thumbId: 'patterns' },
  // === 30 REAL NAMED SENSORS ===
  { id: 'sns-hcsr04', name: 'HC-SR04 Ultrasonic Sensor', category: 'Sensors', shape: 'sensorLens', imageKey: 'ultrasonic', color: '#1d4ed8', scale: [1.1, 0.52, 0.44], finish: 'metallic', description: 'Dual-transducer ultrasonic distance rangefinder (2cm–400cm).', spec: '5V · Trig/Echo', thumbId: 'camera_obj' },
  { id: 'sns-dht11', name: 'DHT11 Temp & Humidity Sensor', category: 'Sensors', shape: 'box', imageKey: 'dht', color: '#38bdf8', scale: [0.58, 0.72, 0.3], finish: 'matte', description: 'Basic digital temperature & relative humidity sensor.', spec: '3.3–5V · 1-Wire', thumbId: 'grids' },
  { id: 'sns-dht22', name: 'DHT22 AM2302 Sensor', category: 'Sensors', shape: 'box', imageKey: 'dht', color: '#f1f5f9', scale: [0.62, 0.85, 0.34], finish: 'matte', description: 'High-accuracy calibrated temp & humidity sensor (-40..80°C).', spec: '3.3–5V · ±0.5°C', thumbId: 'grids' },
  { id: 'sns-bme280', name: 'BME280 Environmental Sensor', category: 'Sensors', shape: 'pcbBoard', pcbVariant: 'custom', imageKey: 'dht', color: '#6d28d9', scale: [0.55, 0.14, 0.48], finish: 'matte', description: 'I2C/SPI temperature, humidity & barometric pressure breakout.', spec: '3.3V · I2C', thumbId: 'square' },
  { id: 'sns-bmp280', name: 'BMP280 Pressure Sensor', category: 'Sensors', shape: 'pcbBoard', pcbVariant: 'custom', imageKey: 'dht', color: '#1d4ed8', scale: [0.55, 0.14, 0.46], finish: 'matte', description: 'Precision digital barometric pressure & altitude sensor.', spec: '3.3V · ±1hPa', thumbId: 'square' },
  { id: 'sns-mpu6050', name: 'MPU6050 6-Axis IMU Gyro', category: 'Sensors', shape: 'pcbBoard', pcbVariant: 'stm32', imageKey: 'stm32', color: '#1e3a8a', scale: [0.68, 0.16, 0.54], finish: 'matte', description: '3-axis accelerometer + 3-axis gyroscope motion module.', spec: 'I2C · 16-bit', thumbId: 'rectangle' },
  { id: 'sns-pir', name: 'PIR HC-SR501 Motion Sensor', category: 'Sensors', shape: 'domeRoof', imageKey: 'pir', color: '#f8fafc', scale: [0.9, 0.65, 0.9], finish: 'matte', description: 'Passive infrared human motion detector with Fresnel dome.', spec: '5V · 7m range', thumbId: 'illustrations' },
  { id: 'sns-mq2', name: 'MQ-2 Gas & Smoke Sensor', category: 'Sensors', shape: 'capacitorCan', imageKey: 'mq2', color: '#94a3b8', scale: [0.62, 0.72, 0.62], finish: 'metallic', description: 'LPG, methane, smoke & combustible gas mesh detector.', spec: '5V · Analog', thumbId: 'cylinder' },
  { id: 'sns-mq135', name: 'MQ-135 Air Quality Sensor', category: 'Sensors', shape: 'capacitorCan', imageKey: 'mq2', color: '#64748b', scale: [0.64, 0.76, 0.64], finish: 'metallic', description: 'CO2, NH3, NOx, benzene & indoor air quality sensor.', spec: '5V · Analog', thumbId: 'cylinder' },
  { id: 'sns-soil', name: 'Soil Moisture Sensor Probe', category: 'Sensors', shape: 'slottedPlate', imageKey: 'soil', color: '#d97706', scale: [0.5, 0.12, 1.3], finish: 'metallic', description: 'Forked gold-plated resistive soil moisture detector.', spec: '3.3–5V · AO/DO', thumbId: 'plane' },
  { id: 'sns-ldr', name: 'LDR Photoresistor Module', category: 'Sensors', shape: 'discRing', imageKey: 'soil', color: '#f59e0b', scale: [0.55, 0.2, 0.55], finish: 'glossy', description: 'Ambient light intensity cadmium-sulfide sensor module.', spec: '3.3–5V · Analog', thumbId: 'circle' },
  { id: 'sns-ir', name: 'IR Obstacle Sensor FC-51', category: 'Sensors', shape: 'sensorLens', imageKey: 'soil', color: '#1e293b', scale: [0.75, 0.28, 0.45], finish: 'matte', description: 'Dual IR emitter/photodiode proximity obstacle avoidance.', spec: '3.3–5V · Digital', thumbId: 'camera_obj' },
  { id: 'sns-flame', name: 'Flame IR Fire Sensor', category: 'Sensors', shape: 'ledDiode', imageKey: 'mq2', color: '#111827', scale: [0.35, 0.52, 0.35], finish: 'glossy', description: '760–1100nm infrared flame & fire detection receiver.', spec: '3.3–5V · AO/DO', thumbId: 'light_obj' },
  { id: 'sns-rain', name: 'Raindrop Weather Sensor', category: 'Sensors', shape: 'slottedPlate', imageKey: 'soil', color: '#2563eb', scale: [0.95, 0.1, 1.15], finish: 'metallic', description: 'Nickel-plated raindrop surface conductance detector pad.', spec: '5V · AO/DO', thumbId: 'grids' },
  { id: 'sns-hall', name: 'Hall Effect A3144 Magnetic', category: 'Sensors', shape: 'microchipIc', imageKey: 'soil', color: '#0f172a', scale: [0.42, 0.4, 0.22], finish: 'matte', description: 'Non-contact magnetic field RPM & proximity switch.', spec: '4.5–24V · Digital', thumbId: 'square' },
  { id: 'sns-sound', name: 'Sound Mic Sensor KY-038', category: 'Sensors', shape: 'cylinder', imageKey: 'mq2', color: '#cbd5e1', scale: [0.5, 0.32, 0.5], finish: 'metallic', description: 'High-sensitivity electret microphone clap/noise detector.', spec: '5V · AO/DO', thumbId: 'cylinder' },
  { id: 'sns-max30102', name: 'MAX30102 Heart Rate Sensor', category: 'Sensors', shape: 'pcbBoard', pcbVariant: 'custom', imageKey: 'pir', color: '#0f172a', scale: [0.55, 0.14, 0.45], finish: 'glossy', description: 'Optical pulse oximeter & SpO2 biometric sensor module.', spec: 'I2C · 1.8–3.3V', thumbId: 'square' },
  { id: 'sns-tcs3200', name: 'TCS3200 RGB Color Sensor', category: 'Sensors', shape: 'rectFrame', imageKey: 'soil', color: '#0284c7', scale: [0.78, 0.3, 0.78], finish: 'glossy', description: 'Programmable photodiode color frequency detector with LEDs.', spec: '3–5V · Freq Out', thumbId: 'frames' },
  { id: 'sns-water', name: 'Water Level Depth Sensor', category: 'Sensors', shape: 'slottedPlate', imageKey: 'soil', color: '#ef4444', scale: [0.52, 0.1, 1.28], finish: 'metallic', description: 'Exposed parallel trace liquid level height sensor.', spec: '3.3–5V · Analog', thumbId: 'plane' },
  { id: 'sns-hx711', name: 'Load Cell HX711 Weight', category: 'Sensors', shape: 'rectBeam', imageKey: 'soil', color: '#94a3b8', scale: [1.3, 0.25, 0.32], finish: 'metallic', description: '24-bit ADC strain gauge bridge amplifier for weight scales.', spec: '5V · 5kg Bar', thumbId: 'rectangle' },
  { id: 'sns-ds18b20', name: 'DS18B20 Waterproof Probe', category: 'Sensors', shape: 'capsule', imageKey: 'dht', color: '#cbd5e1', scale: [0.24, 0.95, 0.24], finish: 'metallic', description: 'Stainless steel 1-Wire digital temperature probe (-55..125°C).', spec: '3–5.5V · 1-Wire', thumbId: 'cylinder' },
  { id: 'sns-gps', name: 'GPS NEO-6M Satellite Module', category: 'Sensors', shape: 'pcbBoard', pcbVariant: 'stm32', imageKey: 'stm32', color: '#1d4ed8', scale: [0.9, 0.22, 0.72], finish: 'matte', description: 'Ceramic patch antenna UART satellite positioning receiver.', spec: '3.3–5V · UART', thumbId: 'graphics_3d' },
  { id: 'sns-rfid', name: 'RFID RC522 13.56MHz Reader', category: 'Sensors', shape: 'pcbBoard', pcbVariant: 'stm32', imageKey: 'stm32', color: '#1e40af', scale: [1.15, 0.16, 0.85], finish: 'matte', description: 'Contactless Mifare NFC card reader & SPI coil board.', spec: '3.3V · SPI', thumbId: 'rectangle' },
  { id: 'sns-touch', name: 'Touch Sensor TTP223 Pad', category: 'Sensors', shape: 'slottedPlate', imageKey: 'soil', color: '#dc2626', scale: [0.46, 0.1, 0.46], finish: 'glossy', description: 'Capacitive single-key digital touch switch module.', spec: '2–5.5V · Digital', thumbId: 'square' },
  { id: 'sns-rotary', name: 'Rotary Encoder KY-040', category: 'Sensors', shape: 'hexBolt', imageKey: 'stm32', color: '#94a3b8', scale: [0.55, 0.65, 0.55], finish: 'metallic', description: '360° incremental knob encoder with push button switch.', spec: '5V · 20 pulses', thumbId: 'cylinder' },
  { id: 'sns-joystick', name: 'Joystick KY-023 Dual-Axis', category: 'Sensors', shape: 'cone', imageKey: 'stm32', color: '#1e293b', scale: [0.78, 0.68, 0.78], finish: 'matte', description: 'PS2-style X/Y analog potentiometer thumbstick with SW.', spec: '5V · 2-Axis', thumbId: 'cone' },
  { id: 'sns-vl53', name: 'VL53L0X Laser ToF Sensor', category: 'Sensors', shape: 'sensorLens', imageKey: 'ultrasonic', color: '#6b21a8', scale: [0.62, 0.18, 0.45], finish: 'glossy', description: 'Time-of-flight laser ranging distance sensor up to 2m.', spec: 'I2C · 940nm', thumbId: 'camera_obj' },
  { id: 'sns-ntc', name: 'NTC 10K Thermistor Sensor', category: 'Sensors', shape: 'sphere', imageKey: 'dht', color: '#0f172a', scale: [0.35, 0.35, 0.35], finish: 'glossy', description: 'Negative temperature coefficient analog bead resistor.', spec: '10kΩ @ 25°C', thumbId: 'uv_sphere' },
  { id: 'sns-fsr', name: 'FSR-402 Force Pressure Pad', category: 'Sensors', shape: 'discRing', imageKey: 'soil', color: '#334155', scale: [0.6, 0.08, 0.95], finish: 'matte', description: 'Flexible polymer thick-film force sensitive resistor.', spec: '0.1–10kg', thumbId: 'circle' },
  { id: 'sns-piezo', name: 'Piezo Vibration SW-420', category: 'Sensors', shape: 'cylinder', imageKey: 'mq2', color: '#eab308', scale: [0.55, 0.14, 0.55], finish: 'metallic', description: 'Brass piezoelectric shock, knock & vibration detector.', spec: '3.3–5V · DO', thumbId: 'circle' },
  { id: 'ece-core-wire-red', name: 'Jumper Wire (Red 5V)', category: 'Wires', shape: 'sCurvePipe', imageKey: 'breadboard', color: '#ef4444', scale: [1.2, 0.28, 0.22], finish: 'glossy', description: 'Flexible Dupont jumper wire for VCC / 5V rail connections.', source: 'Open-Source ECE', spec: 'AWG24 · M-M', thumbId: 'freehand_line' },
  { id: 'ece-core-wire-blk', name: 'Jumper Wire (Black GND)', category: 'Wires', shape: 'sCurvePipe', imageKey: 'breadboard', color: '#334155', scale: [1.2, 0.28, 0.22], finish: 'matte', description: 'Flexible Dupont ground wire for GND return paths.', source: 'Open-Source ECE', spec: 'AWG24 · M-M', thumbId: 'freehand_line' },
  { id: 'ece-core-wire-grn', name: 'Jumper Wire (Green Data)', category: 'Wires', shape: 'sCurvePipe', imageKey: 'breadboard', color: '#22c55e', scale: [1.2, 0.28, 0.22], finish: 'glossy', description: 'Signal jumper wire for I2C/SPI/GPIO lines.', source: 'Open-Source ECE', spec: 'AWG24 · M-F', thumbId: 'freehand_line' },
];

const ECE_FAMILIES: ReadonlyArray<{
  name: string;
  cat: string;
  shape: HandDrawPrimitiveType;
  thumb: string;
  color: string;
  scale: Vec3Tuple;
  pcbVariant?: PcbBoardVariant;
}> = [
  { name: 'ESP32 Module', cat: 'MCU', shape: 'pcbBoard', pcbVariant: 'esp32', thumb: 'graphics_3d', color: '#0f172a', scale: [1.4, 0.3, 0.8] },
  { name: 'Raspberry Pi Board', cat: 'SBC', shape: 'pcbBoard', pcbVariant: 'rpi5', thumb: 'grids', color: '#15803d', scale: [1.7, 0.34, 1.1] },
  { name: 'Breadboard Rail', cat: 'Boards', shape: 'slottedPlate', thumb: 'grids', color: '#e2e8f0', scale: [1.6, 0.2, 0.78] },
  { name: 'Wire Harness', cat: 'Wires', shape: 'sCurvePipe', thumb: 'freehand_line', color: '#ef4444', scale: [1.15, 0.25, 0.2] },
  { name: 'Ultrasonic Sensor', cat: 'Sensors', shape: 'sensorLens', thumb: 'camera_obj', color: '#1d4ed8', scale: [0.95, 0.45, 0.4] },
  { name: 'OLED Display', cat: 'Displays', shape: 'rectFrame', thumb: 'frames', color: '#0ea5e9', scale: [0.85, 0.58, 0.16] },
  { name: 'DC Brushless Motor', cat: 'Motors', shape: 'cylinder', thumb: 'cylinder', color: '#64748b', scale: [0.65, 0.75, 0.65] },
  { name: 'Servo Actuator', cat: 'Motors', shape: 'box', thumb: 'cube', color: '#2563eb', scale: [0.7, 0.55, 0.38] },
  { name: 'Cooling Fan 12V', cat: 'Fans', shape: 'turbineRotor', thumb: 'patterns', color: '#334155', scale: [1.0, 1.0, 0.26] },
  { name: 'Li-Ion Battery Cell', cat: 'Power', shape: 'batteryCell', thumb: 'cylinder', color: '#16a34a', scale: [0.42, 0.95, 0.42] },
  { name: 'Solar Panel Array', cat: 'Power', shape: 'solarPanel', thumb: 'plane', color: '#1e3a8a', scale: [1.4, 0.12, 0.95] },
  { name: 'Relay Module', cat: 'Switches', shape: 'box', thumb: 'rectangle', color: '#0284c7', scale: [0.75, 0.48, 0.55] },
  { name: 'LED Indicator', cat: 'LEDs', shape: 'ledDiode', thumb: 'light_obj', color: '#22c55e', scale: [0.32, 0.48, 0.32] },
  { name: 'Antenna Mast', cat: 'RF', shape: 'antennaMast', thumb: 'arrow_line', color: '#94a3b8', scale: [0.3, 1.2, 0.3] },
  { name: 'Capacitor Bank', cat: 'Passives', shape: 'capacitorCan', thumb: 'cylinder', color: '#0369a1', scale: [0.45, 0.7, 0.45] },
  { name: 'USB Power Module', cat: 'Power', shape: 'usbConnector', thumb: 'rectangle', color: '#475569', scale: [0.6, 0.28, 0.48] },
];

const ECE_EDITIONS = [
  'v1', 'v2', 'Pro', 'Mini', '3.3V', '5V', '12V', '24V', '48V', 'I2C', 'SPI', 'UART',
  'CAN', 'PWM', 'USB-C', 'WiFi', 'BLE', 'LoRa', 'Zigbee', 'PoE', 'Industrial', 'Low-Power',
  'High-Current', 'Shielded', 'Dual', 'Waterproof', 'Smart', 'AI-Edge', 'RGB', 'Auto',
  'Solar', 'Lab-Kit',
];

export const MEGA_ECE_CATALOG: readonly MegaCatalogItem[] = (() => {
  const out: MegaCatalogItem[] = [...ECE_CORE_FIRST];
  let idx = 0;
  for (const fam of ECE_FAMILIES) {
    for (const ed of ECE_EDITIONS) {
      const fullName = `${fam.name} ${ed}`;
      out.push({
        id: `ece-${idx++}`,
        name: fullName,
        category: fam.cat,
        shape: fam.shape,
        pcbVariant: fam.pcbVariant,
        imageKey: resolveHardwareImageKey(fullName, fam.cat, fam.pcbVariant),
        color: fam.cat === 'LEDs' || fam.cat === 'Wires' ? hslToHex((idx * 47) % 360, 84, 52) : fam.color,
        scale: fam.scale,
        finish: fam.cat === 'LEDs' ? 'neon' : 'metallic',
        description: `Open-source ECE component: ${fam.name} (${ed}) with firmware & wiring support.`,
        source: 'KiCad / Open-Source GitHub',
        spec: ed,
        thumbId: fam.thumb,
      });
    }
  }
  return out; // 42 core + 16*32 = 554 real ECE, PCB & sensor components!
})();

// =========================================================================
// 6. 500+ PHOTOS / FANS / APPLIANCES / REAL-WORLD OBJECTS (520 entries)
// =========================================================================
const OBJECT_FAMILIES: ReadonlyArray<{
  name: string;
  cat: string;
  shape: HandDrawPrimitiveType;
  thumb: string;
  color: string;
  scale: Vec3Tuple;
}> = [
  { name: 'Ceiling Fan', cat: 'Fans', shape: 'turbineRotor', thumb: 'patterns', color: '#e2e8f0', scale: [1.8, 0.3, 1.8] },
  { name: 'Desk Table Fan', cat: 'Fans', shape: 'propellerBlade', thumb: 'patterns', color: '#38bdf8', scale: [1.0, 1.2, 0.5] },
  { name: 'Exhaust Fan', cat: 'Fans', shape: 'turbineRotor', thumb: 'circle', color: '#475569', scale: [1.1, 1.1, 0.32] },
  { name: 'Jet Turbine', cat: 'Aero', shape: 'thrusterNozzle', thumb: 'cylinder', color: '#64748b', scale: [1.1, 1.1, 1.5] },
  { name: 'Studio Camera', cat: 'Photo', shape: 'box', thumb: 'camera_obj', color: '#1e293b', scale: [0.9, 0.65, 0.55] },
  { name: 'Ring Light', cat: 'Photo', shape: 'torus', thumb: 'light_obj', color: '#fef08a', scale: [1.2, 1.2, 0.14] },
  { name: 'Speaker Tower', cat: 'Audio', shape: 'rectBeam', thumb: 'rectangle', color: '#0f172a', scale: [0.55, 1.5, 0.55] },
  { name: 'Smart Display', cat: 'Tech', shape: 'rectFrame', thumb: 'frames', color: '#0ea5e9', scale: [1.6, 0.95, 0.14] },
  { name: 'Drone Airframe', cat: 'Aero', shape: 'crossPipe', thumb: 'empty_obj', color: '#334155', scale: [1.5, 0.35, 1.5] },
  { name: 'Alloy Wheel', cat: 'Vehicles', shape: 'alloyWheel', thumb: 'circle', color: '#94a3b8', scale: [1.0, 1.0, 0.42] },
  { name: 'Sports Spoiler', cat: 'Vehicles', shape: 'spoilerWing', thumb: 'plane', color: '#ef4444', scale: [1.6, 0.35, 0.45] },
  { name: 'Dome Lamp', cat: 'Home', shape: 'domeRoof', thumb: 'illustrations', color: '#fbbf24', scale: [0.9, 0.65, 0.9] },
  { name: 'Arch Window', cat: 'Home', shape: 'archway', thumb: 'frames', color: '#cbd5e1', scale: [1.2, 1.6, 0.25] },
  { name: 'Column Pillar', cat: 'Home', shape: 'romanColumn', thumb: 'cylinder', color: '#e2e8f0', scale: [0.55, 1.8, 0.55] },
  { name: 'Spiral Stair', cat: 'Home', shape: 'spiralStairs', thumb: 'curved_line', color: '#94a3b8', scale: [1.2, 1.8, 1.2] },
  { name: 'Radar Dish', cat: 'Tech', shape: 'radarDish', thumb: 'illustrations', color: '#e2e8f0', scale: [1.2, 1.0, 1.2] },
  { name: 'Rocket Nosecone', cat: 'Aero', shape: 'rocketNose', thumb: 'cone', color: '#f8fafc', scale: [0.7, 1.5, 0.7] },
  { name: 'Gear Flywheel', cat: 'Industry', shape: 'flywheel', thumb: 'patterns', color: '#64748b', scale: [1.1, 1.1, 0.28] },
  { name: 'Solar Collector', cat: 'Energy', shape: 'solarPanel', thumb: 'plane', color: '#1d4ed8', scale: [1.5, 0.14, 1.0] },
  { name: 'Shield Emblem', cat: 'Icons', shape: 'shieldCrest', thumb: 'icons', color: '#8b5cf6', scale: [0.95, 1.15, 0.22] },
];

const OBJECT_EDITIONS = [
  'Classic', 'Modern', 'Pro', 'Studio', 'White', 'Black', 'Steel', 'Gold', 'Copper', 'Neon',
  'Matte', 'Chrome', 'Compact', 'Large', 'Aero', 'Turbo', 'Quiet', 'Smart', 'Solar', 'LED',
  'Vintage', 'Minimal', 'Heavy', 'Eco', 'Sport', 'Luxury',
];

export const MEGA_OBJECTS_CATALOG: readonly MegaCatalogItem[] = (() => {
  const out: MegaCatalogItem[] = [];
  let idx = 0;
  for (const fam of OBJECT_FAMILIES) {
    for (const ed of OBJECT_EDITIONS) {
      out.push({
        id: `obj-${idx++}`,
        name: `${ed} ${fam.name}`,
        category: fam.cat,
        shape: fam.shape,
        color:
          ed === 'White' ? '#f8fafc'
          : ed === 'Black' ? '#1e293b'
          : ed === 'Gold' ? '#eab308'
          : ed === 'Copper' ? '#d97706'
          : ed === 'Neon' ? '#22d3ee'
          : fam.color,
        scale: fam.scale,
        finish: ed === 'Neon' ? 'neon' : ed === 'Matte' ? 'matte' : ed === 'Chrome' ? 'metallic' : 'glossy',
        description: `${ed} ${fam.name} (${fam.cat}) 3D asset — drag to drop into scene.`,
        thumbId: fam.thumb,
      });
    }
  }
  return out; // 20 * 26 = 520 objects/fans/photos!
})();

// =========================================================================
// 7. CODING INPUT DSL PARSER (for ALL Builders!)
// =========================================================================
export interface ParsedCodeBuildResult {
  objects: DrawnObject3D[];
  colorsMerged?: [string, string];
  animType?: PartAnimationType;
  logs: string[];
}

function makeObj(
  name: string,
  shape: HandDrawPrimitiveType,
  position: Vec3Tuple,
  scale: Vec3Tuple,
  color: string,
  finish: HandDrawFinishType = 'metallic',
  pcbVariant?: PcbBoardVariant
): DrawnObject3D {
  return {
    id: `code-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    shape,
    position,
    rotation: [0, 0, 0],
    scale,
    uniformScale: 1,
    color,
    finish,
    createdAt: Date.now(),
    pcbVariant,
    linePoints:
      shape === 'line3d' || shape === 'sCurvePipe'
        ? [
            [position[0] - 0.65, position[1], position[2]],
            [position[0], position[1] + 0.18, position[2] + 0.1],
            [position[0] + 0.65, position[1], position[2]],
          ]
        : undefined,
    lineRadius: shape === 'line3d' || shape === 'sCurvePipe' ? 0.04 : undefined,
  };
}

/**
 * Parses user-typed DSL or JSON code lines in ANY builder panel to spawn real 3D parts.
 * Examples:
 *  - `esp32` / `rpi5` / `arduino` / `breadboard`
 *  - `box 1.2x0.8x0.4 #ef4444`
 *  - `wire #22c55e`
 *  - `fan 5blade #38bdf8`
 *  - `pcb 80x60`
 *  - `merge #ef4444 #22c55e`
 *  - `animate spinY`
 */
export function parseComponentCodeInput(rawCode: string): ParsedCodeBuildResult {
  const objects: DrawnObject3D[] = [];
  const logs: string[] = [];
  let colorsMerged: [string, string] | undefined;
  let animType: PartAnimationType | undefined;

  const lines = rawCode
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('//') && !l.startsWith('#'));

  if (rawCode.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawCode) as {
        name?: string;
        shape?: HandDrawPrimitiveType;
        color?: string;
        scale?: Vec3Tuple;
        position?: Vec3Tuple;
        pcbVariant?: PcbBoardVariant;
      };
      objects.push(
        makeObj(
          parsed.name || 'JSON Component',
          parsed.shape || 'box',
          parsed.position || [0, 0.5, 0],
          parsed.scale || [1, 1, 1],
          parsed.color || '#38bdf8',
          'metallic',
          parsed.pcbVariant
        )
      );
      logs.push(`Parsed JSON object: ${parsed.name || parsed.shape || 'box'}`);
      return { objects, logs };
    } catch {
      logs.push('Invalid JSON syntax — fell back to DSL parser.');
    }
  }

  lines.forEach((line, idx) => {
    const lower = line.toLowerCase();
    const hexMatches = line.match(/#[0-9a-fA-F]{6}/g) ?? [];
    const color = hexMatches[0] || (lower.includes('red') ? '#ef4444' : lower.includes('green') ? '#22c55e' : lower.includes('blue') ? '#3b82f6' : lower.includes('gold') || lower.includes('yellow') ? '#f59e0b' : '#38bdf8');
    const dimMatch = lower.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)(?:\s*x\s*(\d+(?:\.\d+)?))?/);
    const sx = dimMatch ? Math.max(0.15, Math.min(4, parseFloat(dimMatch[1]))) : 0.9;
    const sy = dimMatch ? Math.max(0.15, Math.min(4, parseFloat(dimMatch[2]))) : 0.6;
    const sz = dimMatch && dimMatch[3] ? Math.max(0.15, Math.min(4, parseFloat(dimMatch[3]))) : 0.9;
    const ox = (idx % 4) * 0.85 - 0.85;
    const oy = 0.45 + Math.floor(idx / 4) * 0.45;

    if (lower.startsWith('merge') && hexMatches.length >= 2 && hexMatches[0] && hexMatches[1]) {
      const m0 = hexMatches[0];
      const m1 = hexMatches[1];
      colorsMerged = [m0, m1];
      logs.push(`Merged colors ${m0} + ${m1}`);
    } else if (lower.includes('red') && lower.includes('green') && lower.includes('merge')) {
      colorsMerged = ['#ef4444', '#22c55e'];
      logs.push('Merged Red + Green.');
    } else if (lower.startsWith('animate') || lower.startsWith('anim ')) {
      if (lower.includes('spinx')) animType = 'spinX';
      else if (lower.includes('spinz')) animType = 'spinZ';
      else if (lower.includes('orbit')) animType = 'orbit';
      else if (lower.includes('bounce') || lower.includes('float')) animType = 'bounce';
      else if (lower.includes('pulse') || lower.includes('glow')) animType = 'pulseGlow';
      else animType = 'spinY';
      logs.push(`Set animation loop: ${animType}`);
    } else if (lower.includes('esp32')) {
      objects.push(makeObj('ESP32-WROOM-32', 'pcbBoard', [ox, oy, 0], [1.55, 0.34, 0.84], '#0f172a', 'matte', 'esp32'));
      logs.push('Built ESP32-WROOM-32 DevKit.');
    } else if (lower.includes('raspberry') || lower.includes('rpi')) {
      objects.push(makeObj('Raspberry Pi 5', 'pcbBoard', [ox, oy, 0], [1.9, 0.38, 1.25], '#15803d', 'matte', 'rpi5'));
      logs.push('Built Raspberry Pi 5 SBC.');
    } else if (lower.includes('arduino')) {
      objects.push(makeObj('Arduino Uno R3', 'pcbBoard', [ox, oy, 0], [1.7, 0.34, 1.18], '#0284c7', 'matte', 'arduino'));
      logs.push('Built Arduino Uno R3.');
    } else if (lower.includes('breadboard')) {
      objects.push(makeObj('Breadboard 830', 'slottedPlate', [ox, oy, 0], [2.0, 0.22, 0.9], '#f1f5f9', 'matte'));
      logs.push('Built Solderless Breadboard.');
    } else if (lower.includes('wire') || lower.includes('jumper')) {
      objects.push(makeObj('Jumper Wire', 'sCurvePipe', [ox, oy + 0.15, 0.2], [1.2, 0.22, 0.22], color, 'glossy'));
      logs.push(`Added Wire (${color}).`);
    } else if (lower.includes('fan')) {
      objects.push(makeObj('Cooling Fan Rotor', 'turbineRotor', [ox, oy + 0.2, 0], [1.2, 1.2, 0.3], color, 'metallic'));
      logs.push('Built Cooling Fan rotor.');
    } else if (lower.includes('led')) {
      objects.push(makeObj('LED Diode', 'ledDiode', [ox, oy + 0.1, 0], [0.32, 0.5, 0.32], color, 'neon'));
      logs.push(`Added LED (${color}).`);
    } else if (lower.includes('pcb') || lower.includes('board')) {
      objects.push(makeObj('Custom FR4 PCB', 'pcbBoard', [ox, oy, 0], [Math.min(2.8, sx > 10 ? sx / 40 : sx), 0.16, Math.min(2.2, sy > 10 ? sy / 40 : sy)], '#15803d', 'matte', 'custom'));
      logs.push('Built Custom FR4 PCB.');
    } else if (lower.includes('sphere') || lower.includes('ball')) {
      objects.push(makeObj('Sphere', 'sphere', [ox, oy, 0], [sx, sy, sz], color, 'glossy'));
      logs.push('Added Sphere.');
    } else if (lower.includes('cone')) {
      objects.push(makeObj('Cone', 'cone', [ox, oy, 0], [sx, sy, sz], color, 'glossy'));
      logs.push('Added Cone.');
    } else if (lower.includes('cylinder')) {
      objects.push(makeObj('Cylinder', 'cylinder', [ox, oy, 0], [sx, sy, sz], color, 'metallic'));
      logs.push('Added Cylinder.');
    } else if (lower.includes('torus') || lower.includes('ring')) {
      objects.push(makeObj('Torus Ring', 'torus', [ox, oy, 0], [sx, sy, 0.35], color, 'glossy'));
      logs.push('Added Torus Ring.');
    } else if (lower.includes('box') || lower.includes('cube')) {
      objects.push(makeObj('Box', 'box', [ox, oy, 0], [sx, sy, sz], color, 'glossy'));
      logs.push(`Added Box ${sx}×${sy}×${sz}.`);
    } else {
      objects.push(makeObj(line.slice(0, 24), 'box', [ox, oy, 0], [0.85, 0.55, 0.85], color, 'metallic'));
      logs.push(`Created "${line.slice(0, 24)}" as 3D block.`);
    }
  });

  return { objects, colorsMerged, animType, logs };
}

// =========================================================================
// 8. AI PCB BOARD BUILDER (English & Tamil prompts -> full 3D PCB assembly)
// =========================================================================
export interface AiPcbBuildOutput {
  title: string;
  objects: DrawnObject3D[];
  netlistCode: string;
  summary: string;
}

export function buildAiPcbBoard(prompt: string): AiPcbBuildOutput {
  const lower = prompt.toLowerCase();
  const isPi = /(raspberry|rpi|pi 5|ராஸ்பெரி)/.test(lower);
  const isArduino = /(arduino|uno|ஆர்டுயினோ)/.test(lower);
  const wantFan = /(fan|motor|cooling|ஃபேன்|மோட்டார்)/.test(lower);
  const wantBreadboard = /(breadboard|bb|பிரெட்போர்டு)/.test(lower);
  const wantOled = /(oled|display|screen|டிஸ்பிளே)/.test(lower);
  const wantSensor = /(sensor|temp|dht|ultrasonic|சென்சார்)/.test(lower);
  const wantRelay = /(relay|switch|ரிலே)/.test(lower);

  const mcuName = isPi ? 'Raspberry Pi 5' : isArduino ? 'Arduino Uno R3' : 'ESP32-WROOM-32';
  const mcuVariant: PcbBoardVariant = isPi ? 'rpi5' : isArduino ? 'arduino' : 'esp32';
  const mcuColor = isPi ? '#15803d' : isArduino ? '#0284c7' : '#0f172a';

  const objects: DrawnObject3D[] = [
    makeObj('FR4 Base PCB (4-Layer)', 'pcbBoard', [0, 0.25, 0], [2.8, 0.14, 1.9], '#14532d', 'matte', 'custom'),
    makeObj(mcuName, 'pcbBoard', [-0.6, 0.42, 0], [1.45, 0.3, 0.85], mcuColor, 'matte', mcuVariant),
    makeObj('Power Cap 470uF', 'capacitorCan', [0.85, 0.56, -0.55], [0.28, 0.46, 0.28], '#0284c7', 'metallic'),
    makeObj('Status LED Green', 'ledDiode', [0.95, 0.44, 0.55], [0.24, 0.36, 0.24], '#22c55e', 'neon'),
    makeObj('Status LED Red', 'ledDiode', [0.65, 0.44, 0.55], [0.24, 0.36, 0.24], '#ef4444', 'neon'),
    makeObj('USB-C Power Port', 'usbConnector', [-1.28, 0.4, 0], [0.35, 0.22, 0.42], '#94a3b8', 'metallic'),
    makeObj('VCC Bus Wire (Red)', 'sCurvePipe', [0.15, 0.52, -0.35], [1.0, 0.12, 0.12], '#ef4444', 'glossy'),
    makeObj('Signal Trace (Green)', 'sCurvePipe', [0.15, 0.52, 0.38], [1.0, 0.12, 0.12], '#22c55e', 'glossy'),
  ];

  const netLines = [
    `# AI PCB Netlist — ${prompt.slice(0, 48)}`,
    `BOARD FR4_4L 120x80mm`,
    `MCU ${mcuName.replace(/\s+/g, '_')} @ (-0.6, 0.0)`,
    `NET 5V  -> USB_C.VBUS -> C1(470uF) -> MCU.VIN`,
    `NET GND -> USB_C.GND  -> PCB.GND_PLANE`,
    `NET LED_G -> MCU.GPIO2 -> R1(220R) -> D1(GREEN)`,
  ];

  if (wantBreadboard) {
    objects.push(makeObj('Breadboard 830', 'slottedPlate', [0.75, 0.38, 0.1], [1.15, 0.18, 0.72], '#f1f5f9', 'matte'));
    netLines.push('EXT BREADBOARD_830 -> JUMPER_BUS');
  }
  if (wantFan) {
    objects.push(makeObj('PWM Cooling Fan', 'turbineRotor', [0.75, 0.65, -0.1], [0.78, 0.78, 0.22], '#38bdf8', 'metallic'));
    netLines.push('NET FAN_PWM -> MCU.GPIO18 -> Q1(MOSFET) -> FAN1');
  }
  if (wantOled) {
    objects.push(makeObj('SSD1306 OLED Display', 'rectFrame', [0.65, 0.68, 0.52], [0.72, 0.48, 0.12], '#0ea5e9', 'glossy'));
    netLines.push('NET I2C -> MCU.SDA/SCL -> OLED_SSD1306');
  }
  if (wantSensor) {
    objects.push(makeObj('Ultrasonic / Temp Sensor', 'sensorLens', [0.85, 0.6, -0.45], [0.68, 0.38, 0.28], '#2563eb', 'metallic'));
    netLines.push('NET SENS_DATA -> MCU.GPIO4 -> SENSOR');
  }
  if (wantRelay) {
    objects.push(makeObj('5V Relay Module', 'box', [0.55, 0.52, -0.58], [0.62, 0.38, 0.46], '#0284c7', 'glossy'));
    netLines.push('NET RELAY_IN -> MCU.GPIO5 -> K1(RELAY_5V)');
  }

  return {
    title: `${mcuName} AI PCB`,
    objects,
    netlistCode: netLines.join('\n'),
    summary: `Built ${objects.length}-part ${mcuName} PCB assembly with copper/wire routing.`,
  };
}

// =========================================================================
// 9. 500+ SOCIAL MEDIA ICONS CATALOG (26 platforms × 20 3D styles = 520!)
// =========================================================================
const SOCIAL_PLATFORMS: ReadonlyArray<{
  name: string;
  mono: string;
  cat: string;
  color: string;
  colorB: string;
}> = [
  { name: 'YouTube', mono: 'YT', cat: 'Video', color: '#ef4444', colorB: '#991b1b' },
  { name: 'Instagram', mono: 'IG', cat: 'Social', color: '#ec4899', colorB: '#f59e0b' },
  { name: 'X / Twitter', mono: 'X', cat: 'Social', color: '#0f172a', colorB: '#38bdf8' },
  { name: 'TikTok', mono: 'TT', cat: 'Video', color: '#06b6d4', colorB: '#f43f5e' },
  { name: 'Facebook', mono: 'f', cat: 'Social', color: '#2563eb', colorB: '#1d4ed8' },
  { name: 'WhatsApp', mono: 'WA', cat: 'Chat', color: '#22c55e', colorB: '#15803d' },
  { name: 'LinkedIn', mono: 'in', cat: 'Pro', color: '#0284c7', colorB: '#0369a1' },
  { name: 'GitHub', mono: 'GH', cat: 'Dev', color: '#334155', colorB: '#6366f1' },
  { name: 'Discord', mono: 'DC', cat: 'Chat', color: '#6366f1', colorB: '#4338ca' },
  { name: 'Telegram', mono: 'TG', cat: 'Chat', color: '#0ea5e9', colorB: '#0284c7' },
  { name: 'Snapchat', mono: 'SC', cat: 'Social', color: '#eab308', colorB: '#ca8a04' },
  { name: 'Pinterest', mono: 'P', cat: 'Design', color: '#e11d48', colorB: '#9f1239' },
  { name: 'Reddit', mono: 'RD', cat: 'Social', color: '#f97316', colorB: '#c2410c' },
  { name: 'Twitch', mono: 'TW', cat: 'Video', color: '#9333ea', colorB: '#6b21a8' },
  { name: 'Spotify', mono: 'SP', cat: 'Audio', color: '#10b981', colorB: '#047857' },
  { name: 'Threads', mono: '@', cat: 'Social', color: '#1e293b', colorB: '#64748b' },
  { name: 'Bluesky', mono: 'BS', cat: 'Social', color: '#38bdf8', colorB: '#0284c7' },
  { name: 'Behance', mono: 'Be', cat: 'Design', color: '#3b82f6', colorB: '#1e40af' },
  { name: 'Dribbble', mono: 'Dr', cat: 'Design', color: '#db2777', colorB: '#9d174d' },
  { name: 'Figma', mono: 'Fg', cat: 'Design', color: '#a855f7', colorB: '#06b6d4' },
  { name: 'Slack', mono: 'SL', cat: 'Pro', color: '#7c3aed', colorB: '#10b981' },
  { name: 'Zoom', mono: 'ZM', cat: 'Pro', color: '#2563eb', colorB: '#38bdf8' },
  { name: 'Medium', mono: 'M', cat: 'Dev', color: '#18181b', colorB: '#52525b' },
  { name: 'Steam', mono: 'ST', cat: 'Gaming', color: '#1d4ed8', colorB: '#0f172a' },
  { name: 'Patreon', mono: 'PT', cat: 'Creator', color: '#f97316', colorB: '#ef4444' },
  { name: 'Signal', mono: 'SG', cat: 'Chat', color: '#3b82f6', colorB: '#1e3a8a' },
];

const SOCIAL_STYLES: ReadonlyArray<{
  label: string;
  shape: HandDrawPrimitiveType;
  finish: HandDrawFinishType;
}> = [
  { label: '3D Badge', shape: 'box', finish: 'glossy' },
  { label: 'Neon Ring', shape: 'torus', finish: 'neon' },
  { label: 'Glass Disc', shape: 'cylinder', finish: 'glossy' },
  { label: 'Hex Token', shape: 'hexBolt', finish: 'metallic' },
  { label: 'Shield Crest', shape: 'chamferCube', finish: 'metallic' },
  { label: 'Floating Tile', shape: 'slottedPlate', finish: 'glossy' },
  { label: 'Star Emblem', shape: 'star5', finish: 'neon' },
  { label: 'Orb Medallion', shape: 'sphere', finish: 'glossy' },
  { label: 'Frame Stamp', shape: 'rectFrame', finish: 'neon' },
  { label: 'Prism Block', shape: 'pyramid', finish: 'metallic' },
  { label: 'Matte Coin', shape: 'cylinder', finish: 'matte' },
  { label: 'Chrome Cube', shape: 'box', finish: 'metallic' },
  { label: 'Gem Icon', shape: 'diamondGem', finish: 'glossy' },
  { label: 'Gear Badge', shape: 'spurGear', finish: 'metallic' },
  { label: 'Pulse Button', shape: 'chamferCube', finish: 'neon' },
  { label: 'Mini Pin', shape: 'cone', finish: 'glossy' },
  { label: 'Slim Plaque', shape: 'rectBeam', finish: 'matte' },
  { label: 'Corner Tag', shape: 'lBracket', finish: 'metallic' },
  { label: 'Holo Disc', shape: 'ballBearing', finish: 'neon' },
  { label: 'Pro Crest', shape: 'chamferCube', finish: 'glossy' },
];

export const MEGA_SOCIAL_CATALOG: readonly MegaCatalogItem[] = (() => {
  const out: MegaCatalogItem[] = [];
  let idx = 0;
  for (let sIdx = 0; sIdx < SOCIAL_STYLES.length; sIdx++) {
    const style = SOCIAL_STYLES[sIdx];
    for (let pIdx = 0; pIdx < SOCIAL_PLATFORMS.length; pIdx++) {
      const plat = SOCIAL_PLATFORMS[pIdx];
      const seed = 4000 + idx * 17 + pIdx * 23 + sIdx * 11;
      const flat = style.shape === 'cylinder' || style.shape === 'ballBearing' || style.shape === 'slottedPlate';
      out.push({
        id: `soc-${idx++}`,
        name: `${plat.name} ${style.label}`,
        category: plat.cat,
        shape: style.shape,
        color: plat.color,
        colorB: plat.colorB,
        monogram: plat.mono,
        surfaceText: plat.mono,
        scale: flat ? [0.78, 0.78, 0.22] : [0.72, 0.72, 0.28],
        rotation: [0, (((sIdx % 5) - 2) * 0.14), 0],
        finish: style.finish,
        seed,
        shapeSignature: `social-${plat.mono}-${style.label}-${idx}`,
        description: `${plat.name} ${style.label} 3D social media icon — drag or click onto canvas.`,
        thumbId: 'icons',
      });
    }
  }
  return out; // 20 styles × 26 platforms = 520 diverse social media icons!
})();

// =========================================================================
// 10. NON-OVERLAPPING GOLDEN-SPIRAL SPAWN POSITION & LAYER REORDER HELPERS
// =========================================================================
export function computeUniqueSpawnPosition(index: number): Vec3Tuple {
  const goldenAngle = 2.399963229728653; // ~137.508°
  const angle = index * goldenAngle;
  const radius = Math.min(4.2, 1.1 + Math.sqrt(Math.max(0, index)) * 0.72);
  const x = Number((Math.cos(angle) * radius).toFixed(2));
  const y = Number((0.25 + ((index * 0.38) % 1.8)).toFixed(2));
  const z = Number((Math.sin(angle) * radius * 0.55).toFixed(2));
  return [x, y, z];
}

export type LayerReorderAction = 'front' | 'forward' | 'backward' | 'back';

export function reorderLayerArray<T extends { id: string }>(
  items: readonly T[],
  targetId: string,
  action: LayerReorderAction
): T[] {
  const idx = items.findIndex((item) => item.id === targetId);
  if (idx < 0 || items.length < 2) return [...items];
  const copy = [...items];
  const [picked] = copy.splice(idx, 1);
  if (!picked) return [...items];
  switch (action) {
    case 'front':
      copy.push(picked);
      break;
    case 'back':
      copy.unshift(picked);
      break;
    case 'forward':
      copy.splice(Math.min(copy.length, idx + 1), 0, picked);
      break;
    case 'backward':
      copy.splice(Math.max(0, idx - 1), 0, picked);
      break;
  }
  return copy;
}

