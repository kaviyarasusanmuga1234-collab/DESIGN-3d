import type {
  DrawnObject3D,
  HandDrawFinishType,
  HandDrawPrimitiveType,
  PcbBoardVariant,
  Vec3Tuple,
} from '../types/hololab';

export interface OnlineEceComponentItem {
  id: string;
  name: string;
  category: 'mcu' | 'sensor' | 'board' | 'actuator' | 'passive' | 'custom_3d';
  source: string;
  repoUrl: string;
  downloadUrl?: string;
  format: 'kicad_3d' | 'glb' | 'parametric_pcb';
  shape3d: HandDrawPrimitiveType;
  pcbVariant?: PcbBoardVariant;
  color: string;
  finish: HandDrawFinishType;
  scale: Vec3Tuple;
  pins: string[];
  voltage: string;
  description: string;
  savedAt?: number;
  isDownloaded?: boolean;
  /** Optional raw serialized object blueprint if saved from user's workspace */
  savedDrawnObject?: DrawnObject3D;
}

export const CUSTOM_ECE_LIBRARY_STORAGE_KEY = 'stark-hololab-custom-ece-library-v1';

/**
 * Curated real-life KiCad / Open-Source Hardware 3D component manifests
 * backed by public GitHub electronics repositories & on-demand downloads.
 */
export const ONLINE_REAL_ECE_CATALOG: readonly OnlineEceComponentItem[] = [
  {
    id: 'online-esp32-wroom32',
    name: 'ESP32-WROOM-32 DevKitC V4',
    category: 'mcu',
    source: 'KiCad / Espressif Official Hardware',
    repoUrl: 'https://github.com/espressif/kicad-libraries',
    downloadUrl: 'https://raw.githubusercontent.com/espressif/kicad-libraries/main/README.md',
    format: 'parametric_pcb',
    shape3d: 'pcbBoard',
    pcbVariant: 'esp32',
    color: '#0f172a',
    finish: 'matte',
    scale: [1.55, 0.34, 0.84],
    pins: ['3V3', 'EN', 'VP', 'VN', 'IO34', 'IO35', 'IO32', 'IO33', 'IO25', 'IO26', 'IO27', 'IO14', 'IO12', 'GND', 'IO13', 'IO2', 'IO4', 'IO16', 'IO17', 'IO5', 'IO18', 'IO19', 'IO21', 'RX0', 'TX0', 'IO22', 'IO23', 'VIN'],
    voltage: '3.3V / 5V USB-C',
    description: 'Authentic 38-pin ESP32-WROOM-32 PCB with metallic RF shield, CP2102 UART, AMS1117 regulator, EN/BOOT switches & copper traces.',
  },
  {
    id: 'online-arduino-uno-r3',
    name: 'Arduino Uno R3 ATmega328P PCB',
    category: 'mcu',
    source: 'Arduino Open-Source Hardware / KiCad',
    repoUrl: 'https://github.com/arduino/ArduinoCore-avr',
    format: 'parametric_pcb',
    shape3d: 'pcbBoard',
    pcbVariant: 'arduino',
    color: '#0284c7',
    finish: 'matte',
    scale: [1.7, 0.34, 1.18],
    pins: ['5V', '3V3', 'GND', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'],
    voltage: '5V / 7-12V Barrel',
    description: 'Full-detail Arduino Uno R3 teal PCB with USB-B port, DC jack, 16MHz crystal, DIP ATmega328P IC & copper trace routing.',
  },
  {
    id: 'online-rpi5-sbc',
    name: 'Raspberry Pi 5 Model B 8GB PCB',
    category: 'board',
    source: 'Raspberry Pi / KiCad Hardware Repo',
    repoUrl: 'https://github.com/raspberrypi/linux',
    format: 'parametric_pcb',
    shape3d: 'pcbBoard',
    pcbVariant: 'rpi5',
    color: '#15803d',
    finish: 'matte',
    scale: [1.9, 0.38, 1.25],
    pins: ['5V', '3V3', 'GND', 'GPIO2', 'GPIO3', 'GPIO4', 'GPIO17', 'GPIO27', 'GPIO22', 'GPIO10', 'GPIO9', 'GPIO11', 'GPIO18', 'GPIO23', 'GPIO24', 'GPIO25'],
    voltage: '5V 5A USB-C PD',
    description: 'Broadcom BCM2712 quad-core ARM board with dual micro-HDMI, dual USB 3.0, GbE RJ45, PCIe ribbon & 40-pin GPIO header.',
  },
  {
    id: 'online-hc-sr04',
    name: 'HC-SR04 Ultrasonic Sonar Module',
    category: 'sensor',
    source: 'SparkFun / KiCad Packages3D',
    repoUrl: 'https://github.com/KiCad/kicad-packages3D',
    format: 'parametric_pcb',
    shape3d: 'sensorLens',
    color: '#1d4ed8',
    finish: 'metallic',
    scale: [1.05, 0.52, 0.44],
    pins: ['VCC', 'TRIG', 'ECHO', 'GND'],
    voltage: '5V DC',
    description: 'Twin 40kHz aluminum ultrasonic transducer canisters on blue FR-4 PCB with 4.000MHz crystal.',
  },
  {
    id: 'online-oled-ssd1306',
    name: 'SSD1306 0.96" I2C OLED Module',
    category: 'sensor',
    source: 'Adafruit / KiCad Open Library',
    repoUrl: 'https://github.com/adafruit/Adafruit-SSD1306-OLED-PCB',
    format: 'parametric_pcb',
    shape3d: 'rectFrame',
    color: '#0ea5e9',
    finish: 'glossy',
    scale: [0.88, 0.62, 0.2],
    pins: ['GND', 'VCC', 'SCL', 'SDA'],
    voltage: '3.3V–5V I2C',
    description: '128×64 high-contrast OLED panel with 4-pin soldered header and flex FPC ribbon.',
  },
  {
    id: 'online-dht22',
    name: 'DHT22 / AM2302 Climate Sensor',
    category: 'sensor',
    source: 'KiCad Sensors 3D Repository',
    repoUrl: 'https://github.com/KiCad/kicad-packages3D',
    format: 'parametric_pcb',
    shape3d: 'box',
    color: '#f8fafc',
    finish: 'matte',
    scale: [0.54, 0.72, 0.28],
    pins: ['VCC', 'DATA', 'NC', 'GND'],
    voltage: '3.3V–5V',
    description: 'Ventilated grid housing capacitive humidity + thermistor digital module.',
  },
  {
    id: 'online-l298n-driver',
    name: 'L298N Dual H-Bridge Motor Driver',
    category: 'actuator',
    source: 'OpenRobotics / KiCad Modules',
    repoUrl: 'https://github.com/KiCad/kicad-packages3D',
    format: 'parametric_pcb',
    shape3d: 'heatsinkFin',
    color: '#dc2626',
    finish: 'metallic',
    scale: [1.05, 0.72, 1.05],
    pins: ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', 'OUT1', 'OUT2', '12V', 'GND', '5V'],
    voltage: '5V–35V 2A/ch',
    description: 'Red driver board with extruded black aluminum heatsink, 78M05 regulator, screw terminals & flyback diodes.',
  },
  {
    id: 'online-sg90-servo',
    name: 'SG90 9g Micro Servo Actuator',
    category: 'actuator',
    source: 'OpenRobotics GrabCAD / KiCad',
    repoUrl: 'https://github.com/KiCad/kicad-packages3D',
    format: 'parametric_pcb',
    shape3d: 'pistonHead',
    color: '#2563eb',
    finish: 'glossy',
    scale: [0.68, 0.72, 0.4],
    pins: ['PWM (Orange)', 'VCC (Red)', 'GND (Brown)'],
    voltage: '4.8V–6.0V PWM',
    description: '180° micro geared servo with translucent blue case, spline horn and 3-wire Dupont lead.',
  },
  {
    id: 'online-ne555-timer',
    name: 'NE555 Precision Timer DIP-8 IC',
    category: 'passive',
    source: 'TI / KiCad Package_DIP',
    repoUrl: 'https://github.com/KiCad/kicad-packages3D',
    format: 'parametric_pcb',
    shape3d: 'microchipIc',
    color: '#1e293b',
    finish: 'matte',
    scale: [0.64, 0.22, 0.56],
    pins: ['GND', 'TRIG', 'OUT', 'RESET', 'CTRL', 'THRES', 'DISCH', 'VCC'],
    voltage: '4.5V–16V',
    description: 'Classic 8-pin astable/monostable oscillator DIP IC with chamfered notch and tinned gull-wing pins.',
  },
  {
    id: 'online-led-5mm-rgb',
    name: '5mm High-Brightness LED + 220Ω Kit',
    category: 'passive',
    source: 'KiCad LED_THT Packages3D',
    repoUrl: 'https://github.com/KiCad/kicad-packages3D',
    format: 'parametric_pcb',
    shape3d: 'ledDiode',
    color: '#ef4444',
    finish: 'neon',
    scale: [0.36, 0.56, 0.36],
    pins: ['ANODE (+)', 'CATHODE (-)'],
    voltage: '2.0V 20mA',
    description: 'Diffused 5mm epoxy lens diode with internal cathode flag anvil and dual tinned leads.',
  },
];

export function loadCustomComponentLibrary(): OnlineEceComponentItem[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(CUSTOM_ECE_LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const sanitized: OnlineEceComponentItem[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<OnlineEceComponentItem>;
      if (
        typeof obj.id !== 'string' ||
        typeof obj.name !== 'string' ||
        typeof obj.shape3d !== 'string'
      ) {
        continue;
      }
      const scale: Vec3Tuple =
        Array.isArray(obj.scale) &&
        obj.scale.length === 3 &&
        obj.scale.every((v) => typeof v === 'number' && Number.isFinite(v))
          ? [obj.scale[0], obj.scale[1], obj.scale[2]]
          : [1, 1, 1];
      sanitized.push({
        id: obj.id,
        name: obj.name,
        category:
          obj.category === 'mcu' ||
          obj.category === 'sensor' ||
          obj.category === 'board' ||
          obj.category === 'actuator' ||
          obj.category === 'passive' ||
          obj.category === 'custom_3d'
            ? obj.category
            : 'custom_3d',
        source: typeof obj.source === 'string' ? obj.source : 'My Saved 3D & ECE Library',
        repoUrl: typeof obj.repoUrl === 'string' ? obj.repoUrl : '',
        downloadUrl: typeof obj.downloadUrl === 'string' ? obj.downloadUrl : undefined,
        format:
          obj.format === 'kicad_3d' || obj.format === 'glb' || obj.format === 'parametric_pcb'
            ? obj.format
            : 'parametric_pcb',
        shape3d: obj.shape3d,
        pcbVariant: obj.pcbVariant,
        color: typeof obj.color === 'string' ? obj.color : '#38bdf8',
        finish:
          obj.finish === 'matte' ||
          obj.finish === 'metallic' ||
          obj.finish === 'neon' ||
          obj.finish === 'glossy'
            ? obj.finish
            : 'glossy',
        scale,
        pins: Array.isArray(obj.pins)
          ? obj.pins.filter((p): p is string => typeof p === 'string')
          : [],
        voltage: typeof obj.voltage === 'string' ? obj.voltage : '5V',
        description: typeof obj.description === 'string' ? obj.description : obj.name,
        savedAt: typeof obj.savedAt === 'number' ? obj.savedAt : undefined,
        isDownloaded: Boolean(obj.isDownloaded),
        savedDrawnObject:
          obj.savedDrawnObject && typeof obj.savedDrawnObject === 'object'
            ? obj.savedDrawnObject
            : undefined,
      });
    }
    return sanitized;
  } catch {
    return [];
  }
}

export function persistCustomComponentLibrary(items: readonly OnlineEceComponentItem[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CUSTOM_ECE_LIBRARY_STORAGE_KEY, JSON.stringify(items.slice(0, 120)));
  } catch {
    // ignore quota exceeded
  }
}

export function upsertCustomComponentInLibrary(
  existing: readonly OnlineEceComponentItem[],
  item: OnlineEceComponentItem
): OnlineEceComponentItem[] {
  const stamped: OnlineEceComponentItem = {
    ...item,
    isDownloaded: true,
    savedAt: item.savedAt ?? Date.now(),
  };
  const filtered = existing.filter(
    (entry) =>
      entry.id !== stamped.id &&
      entry.name.toLowerCase() !== stamped.name.toLowerCase()
  );
  return [stamped, ...filtered].slice(0, 120);
}

export function convertDrawnObjectToLibraryItem(obj: DrawnObject3D): OnlineEceComponentItem {
  const safeShape: HandDrawPrimitiveType =
    obj.shape === 'merged' || obj.shape === 'image3d' || obj.shape === 'externalModel'
      ? 'box'
      : obj.shape;
  return {
    id: `custom-${obj.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${obj.id.slice(-4)}`,
    name: obj.name,
    category: 'custom_3d',
    source: 'My Saved 3D & ECE Library',
    repoUrl: '',
    format: 'parametric_pcb',
    shape3d: safeShape,
    pcbVariant: obj.pcbVariant,
    color: obj.color,
    finish: obj.finish,
    scale: [...obj.scale] as Vec3Tuple,
    pins: obj.circuitPin ? [obj.circuitPin, 'GND'] : ['IN', 'OUT'],
    voltage: 'Custom 3D',
    description: obj.surfaceText
      ? `Saved 3D Object "${obj.name}" with label "${obj.surfaceText}"`
      : `User-created custom 3D component "${obj.name}"`,
    savedAt: Date.now(),
    isDownloaded: true,
    savedDrawnObject: { ...obj },
  };
}

export function findComponentByNameInLibraries(
  query: string,
  customLib: readonly OnlineEceComponentItem[]
): OnlineEceComponentItem | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const scoreItem = (item: OnlineEceComponentItem): number => {
    const name = item.name.toLowerCase();
    const id = item.id.toLowerCase();
    if (name === q || id === q) return 100;
    if (name.includes(q)) return 80;
    const words = q.split(/\s+/).filter((w) => w.length >= 2);
    let hits = 0;
    for (const w of words) {
      if (name.includes(w) || item.description.toLowerCase().includes(w)) hits += 20;
    }
    return hits;
  };

  let best: { item: OnlineEceComponentItem; score: number } | null = null;
  for (const item of [...customLib, ...ONLINE_REAL_ECE_CATALOG]) {
    const sc = scoreItem(item);
    if (sc > 0 && (!best || sc > best.score)) {
      best = { item, score: sc };
    }
  }
  return best?.item ?? null;
}

export function convertLibraryItemToDrawnObject(
  item: OnlineEceComponentItem,
  offsetIndex = 0
): DrawnObject3D {
  const slot = offsetIndex % 3;
  const row = Math.floor(offsetIndex / 3);
  const posX = slot === 0 ? 0 : slot === 1 ? 1.25 : -1.25;
  const posZ = Math.round((0.45 + row * 0.9) * 1000) / 1000;

  if (item.savedDrawnObject) {
    return {
      ...item.savedDrawnObject,
      id: `lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      position: [posX, 0.55, posZ],
      createdAt: Date.now(),
    };
  }
  return {
    id: `ece-dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: item.name,
    shape: item.shape3d,
    pcbVariant: item.pcbVariant,
    position: [posX, 0.45, posZ],
    rotation: [0, 0, 0],
    scale: [...item.scale] as Vec3Tuple,
    uniformScale: 1,
    color: item.color,
    finish: item.finish,
    materialPreset: 'none',
    holoShader: 'none',
    emissiveIntensity: 0.25,
    wireframe: false,
    showProGrid: false,
    createdAt: Date.now(),
  };
}
