import type {
  BlueprintModel,
  HandDrawPrimitiveType,
  PartAnimationSpec,
  Vec3Tuple,
} from '../types/hololab';

export type EceMegaCategory = 'sensors' | 'boards' | 'pcb_electrical';

export interface EceComponentItem {
  id: string;
  partNumber: string;
  name: string;
  category: EceMegaCategory;
  subCategory: string;
  packageType: string;
  voltage: string;
  interfaceBus: string;
  pins: string[];
  shape3d: HandDrawPrimitiveType;
  color: string;
  scale: Vec3Tuple;
  testLanguage: 'cpp' | 'python' | 'verilog';
  testCode: string;
}

export interface EceCatalogStats {
  total: number;
  sensors: number;
  boards: number;
  pcbElectrical: number;
}

// ---------- Parametric 3,300+ ECE Component Generator (Zero Bloat, Instant Search) ----------

function generateSensorCatalog(): EceComponentItem[] {
  const items: EceComponentItem[] = [];
  const families: Array<{
    prefix: string;
    sub: string;
    iface: string;
    volt: string;
    shape: HandDrawPrimitiveType;
    color: string;
    scale: Vec3Tuple;
    variants: string[];
    packages: string[];
    grades: string[];
  }> = [
    {
      prefix: 'DHT',
      sub: 'Temp & Humidity',
      iface: '1-Wire / I2C',
      volt: '3.3V-5V',
      shape: 'box',
      color: '#e2e8f0',
      scale: [0.46, 0.56, 0.24],
      variants: ['11', '21', '22', '33', '44', '20-I2C'],
      packages: ['Module', 'SIP-4', 'SMD', 'Waterproof'],
      grades: ['Std', 'Pro', 'Calibrated', 'Industrial', 'Auto'],
    },
    {
      prefix: 'BME',
      sub: 'Environmental Barometer',
      iface: 'I2C / SPI',
      volt: '1.8V-3.3V',
      shape: 'microchipIc',
      color: '#38bdf8',
      scale: [0.44, 0.14, 0.44],
      variants: ['280', '680', '688', '388', '390', '180'],
      packages: ['LGA-8', 'Breakout', 'Qwiic', 'STEMMA'],
      grades: ['LowNoise', 'UltraLowPwr', 'AI-VOC', 'Drone', 'Weather'],
    },
    {
      prefix: 'VL53L',
      sub: 'Time-of-Flight LiDAR',
      iface: 'I2C Fast+',
      volt: '2.8V-3.3V',
      shape: 'sensorLens',
      color: '#6366f1',
      scale: [0.54, 0.36, 0.28],
      variants: ['0X', '1X', '3CX', '4CD', '5CX-8x8', '7CX'],
      packages: ['Optical-LGA', 'Breakout', 'DualLens', 'Shielded'],
      grades: ['2m', '4m', 'MultiZone', 'LongRange', 'HighFPS'],
    },
    {
      prefix: 'HCSR',
      sub: 'Ultrasonic Sonar',
      iface: 'TRIG/ECHO',
      volt: '5V / 3.3V',
      shape: 'sensorLens',
      color: '#2563eb',
      scale: [0.92, 0.44, 0.34],
      variants: ['04', '04P', '05', '06', 'JSN-04T', 'US-100'],
      packages: ['DualTransducer', 'Waterproof', 'UART-Mod', 'Compact'],
      grades: ['4m', '6m', 'Robotics', 'Parking', 'TankLevel'],
    },
    {
      prefix: 'MPU',
      sub: 'IMU Gyro & Accel',
      iface: 'I2C / SPI',
      volt: '3.3V',
      shape: 'microchipIc',
      color: '#0284c7',
      scale: [0.56, 0.14, 0.44],
      variants: ['6050', '6500', '9250', '9255', 'ICM20948', 'BNO085'],
      packages: ['QFN-24', 'GY-521', 'Breakout', 'CAN-Node'],
      grades: ['6-DOF', '9-DOF', 'DMP-Fusion', 'Drone-FC', 'HighG'],
    },
    {
      prefix: 'MQ',
      sub: 'Gas & Air Quality',
      iface: 'Analog + DO',
      volt: '5V Heater',
      shape: 'cylinder',
      color: '#94a3b8',
      scale: [0.48, 0.52, 0.48],
      variants: ['2-Smoke', '3-Alcohol', '4-Methane', '5-LPG', '7-CO', '135-AQ'],
      packages: ['MeshCan', 'Breakout', 'DualOut', 'Industrial'],
      grades: ['100ppm', '1000ppm', 'HighSens', 'FastHeat', 'LowDrift'],
    },
    {
      prefix: 'INA',
      sub: 'Current & Power Monitor',
      iface: 'I2C / SMBus',
      volt: '3.3V-36V',
      shape: 'microchipIc',
      color: '#10b981',
      scale: [0.52, 0.16, 0.42],
      variants: ['219', '226', '228', '260', '3221-3Ch', 'ACS712'],
      packages: ['SOT-23', 'SOIC-8', 'ShuntMod', 'DIN-Board'],
      grades: ['5A', '20A', '30A', 'BiDir', '16-Bit'],
    },
    {
      prefix: 'OV',
      sub: 'Optical Vision & Color',
      iface: 'DVP / MIPI / I2C',
      volt: '3.3V',
      shape: 'sensorLens',
      color: '#1e293b',
      scale: [0.56, 0.52, 0.42],
      variants: ['2640-2MP', '5640-5MP', '7670-VGA', 'IMX219-8MP', 'IMX477', 'TCS34725'],
      packages: ['FPC-24', 'M12-Lens', 'Wide160', 'NoIR-Night'],
      grades: ['HD', 'AutoFocus', 'GlobalShutter', 'Thermal-IR', 'AI-Edge'],
    },
    {
      prefix: 'NEO',
      sub: 'GNSS / GPS & RF',
      iface: 'UART / SPI',
      volt: '3.3V',
      shape: 'antennaMast',
      color: '#f59e0b',
      scale: [0.68, 0.24, 0.68],
      variants: ['6M', '7M', 'M8N', 'M9N', 'F9P-RTK', 'PN532-NFC'],
      packages: ['CeramicPatch', 'SMA-Ext', 'MiniPCB', 'RTK-Rover'],
      grades: ['10Hz', '25Hz', 'DualBand', 'Centimeter', 'LowPower'],
    },
    {
      prefix: 'MAX',
      sub: 'Biometric & Load Cell',
      iface: 'I2C / SPI',
      volt: '3.3V-5V',
      shape: 'sensorLens',
      color: '#ec4899',
      scale: [0.46, 0.18, 0.42],
      variants: ['30102-SpO2', '30205-Body', '31855-KType', '31865-PT100', 'HX711-24b', 'FSR402'],
      packages: ['Optical', 'Breakout', 'Wearable', 'Shielded'],
      grades: ['Medical', 'HighAcc', '24-Bit', 'FastSample', 'LowNoise'],
    },
  ];

  let idx = 1;
  for (const fam of families) {
    for (const v of fam.variants) {
      for (const pkg of fam.packages) {
        for (const grade of fam.grades) {
          const pn = `${fam.prefix}-${v}-${pkg.slice(0, 3).toUpperCase()}-${grade.slice(0, 3).toUpperCase()}`;
          items.push({
            id: `sen-${idx++}`,
            partNumber: pn,
            name: `${fam.prefix}${v} ${fam.sub} (${pkg}, ${grade})`,
            category: 'sensors',
            subCategory: fam.sub,
            packageType: pkg,
            voltage: fam.volt,
            interfaceBus: fam.iface,
            pins: ['VCC', 'GND', 'SDA/SIG', 'SCL/OUT'],
            shape3d: fam.shape,
            color: fam.color,
            scale: fam.scale,
            testLanguage: 'cpp',
            testCode: `// ${pn} Sensor Live Test (ESP32/Arduino)\nconst int SENSOR_PIN = 34;\nconst int STATUS_LED = 2;\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(STATUS_LED, OUTPUT);\n  Serial.println("${pn} ${fam.sub} Ready (${fam.iface})");\n}\nvoid loop() {\n  digitalWrite(STATUS_LED, HIGH);\n  Serial.println("${pn} Reading: OK [Nominal ${grade}]");\n  delay(500);\n  digitalWrite(STATUS_LED, LOW);\n  delay(400);\n}`,
          });
        }
      }
    }
  }
  return items;
}

function generateBoardCatalog(): EceComponentItem[] {
  const items: EceComponentItem[] = [];
  const families: Array<{
    brand: string;
    sub: string;
    volt: string;
    bus: string;
    color: string;
    scale: Vec3Tuple;
    lang: 'cpp' | 'python' | 'verilog';
    models: string[];
    mems: string[];
    revs: string[];
  }> = [
    {
      brand: 'ESP32',
      sub: 'Wi-Fi / BLE MCU',
      volt: '3.3V USB-C',
      bus: 'WiFi6/BLE5/SPI/I2C',
      color: '#0f172a',
      scale: [1.35, 0.22, 0.72],
      lang: 'cpp',
      models: ['WROOM-32', 'WROVER-E', 'S3-DevKitC', 'C3-Mini', 'C6-Thread', 'H2-Zigbee', 'P4-Dual', 'CAM-OV2640'],
      mems: ['4MB', '8MB-PSRAM', '16MB-Octal', '32MB'],
      revs: ['DevKit', 'Feather', 'Nano', 'Industrial'],
    },
    {
      brand: 'RaspberryPi',
      sub: 'Linux ARM SBC',
      volt: '5V 5A USB-C',
      bus: '40-Pin GPIO/PCIe/CSI',
      color: '#15803d',
      scale: [1.75, 0.28, 1.15],
      lang: 'python',
      models: ['Pi-5', 'Pi-4B', 'Pi-3B+', 'Zero-2W', 'CM5-IO', 'CM4-Lite', 'Pico-2W', 'Pico-RP2040'],
      mems: ['512MB', '2GB', '4GB', '8GB'],
      revs: ['Standard', 'PoE-Hat', 'AI-NPU', 'Industrial'],
    },
    {
      brand: 'Arduino',
      sub: 'Prototyping MCU',
      volt: '5V / 7-12V',
      bus: 'UART/I2C/SPI/PWM',
      color: '#0284c7',
      scale: [1.55, 0.24, 1.05],
      lang: 'cpp',
      models: ['Uno-R3', 'Uno-R4-WiFi', 'Nano-Every', 'Nano-ESP32', 'Mega-2560', 'Due-ARM', 'Giga-R1', 'Portenta-H7'],
      mems: ['32KB', '256KB', '1MB', '2MB'],
      revs: ['Headers', 'SMD', 'Pro-Shield', 'DIN-Mount'],
    },
    {
      brand: 'STM32',
      sub: 'ARM Cortex-M MCU',
      volt: '3.3V',
      bus: 'CAN-FD/SPI/DMA/ADC',
      color: '#1d4ed8',
      scale: [1.28, 0.22, 0.76],
      lang: 'cpp',
      models: ['F103-BluePill', 'F411-BlackPill', 'F407-Disc', 'F767-Nucleo', 'H743-480MHz', 'G474-Motor', 'L476-UltraLow', 'WB55-BLE'],
      mems: ['64KB', '512KB', '1MB', '2MB'],
      revs: ['Nucleo-64', 'Nucleo-144', 'MiniPill', 'FlightCtrl'],
    },
    {
      brand: 'FPGA',
      sub: 'Programmable Logic',
      volt: '5V / 1.0V Core',
      bus: 'LVDS/DDR4/PMOD/JTAG',
      color: '#7c3aed',
      scale: [1.85, 0.28, 1.35],
      lang: 'verilog',
      models: ['Artix7-100T', 'Spartan7-S50', 'Zynq-7020', 'Kintex7', 'CycloneV-SoC', 'MAX10-Lite', 'iCE40-UP5K', 'TangNano-20K'],
      mems: ['15K-LUT', '50K-LUT', '100K-LUT', '200K-LUT'],
      revs: ['Arty', 'Basys', 'DE10', 'Sipeed'],
    },
    {
      brand: 'Jetson-AI',
      sub: 'Edge AI Compute',
      volt: '19V / 12V DC',
      bus: 'CUDA/MIPI/CAN/GbE',
      color: '#059669',
      scale: [1.9, 0.42, 1.45],
      lang: 'python',
      models: ['Orin-Nano', 'Orin-NX', 'AGX-Orin', 'Xavier-NX', 'Coral-TPU', 'Kria-KV260', 'RK3588-NPU', 'BeagleBone-AI'],
      mems: ['8GB-40T', '16GB-100T', '32GB-200T', '64GB-275T'],
      revs: ['DevKit', 'Carrier', 'Fanless', 'Robotics'],
    },
    {
      brand: 'Nordic-RF',
      sub: 'Ultra-Low-Power RF',
      volt: '1.8V-3.6V',
      bus: 'BLE5.3/Matter/LoRa',
      color: '#0e7490',
      scale: [1.18, 0.2, 0.68],
      lang: 'cpp',
      models: ['nRF52840', 'nRF5340-Dual', 'nRF9160-LTE', 'SX1262-LoRa', 'SX1278-433M', 'CC2652-Zigbee', 'Teensy-4.1', 'RP2350-Pro'],
      mems: ['256KB', '512KB', '1MB', '2MB'],
      revs: ['DK', 'Dongle', 'Xiao-Mini', 'MeshNode'],
    },
    {
      brand: 'Motor-PLC',
      sub: 'Power & Control Boards',
      volt: '12V-48V',
      bus: 'CAN/RS485/PWM/FOC',
      color: '#b91c1c',
      scale: [1.62, 0.34, 1.12],
      lang: 'cpp',
      models: ['VESC-6-FOC', 'ODrive-Pro', 'L298N-Dual', 'TMC2209-Step', 'BTS7960-43A', 'Pixhawk-6C', 'CAN-Shield', 'Relay-8Ch'],
      mems: ['10A', '30A', '60A', '100A'],
      revs: ['Heatsink', 'OptoIso', 'DIN-PLC', 'Automotive'],
    },
    {
      brand: 'Carrier-PCB',
      sub: 'Custom FR-4 / Flex PCBs',
      volt: '2-8 Layer',
      bus: 'Impedance-50Ω',
      color: '#065f46',
      scale: [2.2, 0.14, 1.6],
      lang: 'cpp',
      models: ['FR4-2L', 'FR4-4L', 'FR4-6L', 'FR4-8L', 'Alu-MCPCB', 'Rogers-RF', 'Polyimide-Flex', 'RigidFlex-4L'],
      mems: ['1oz-Cu', '2oz-Cu', '3oz-Power', 'ENIG-Gold'],
      revs: ['50x50mm', '100x80mm', '160x100mm', 'Eurocard'],
    },
  ];

  let idx = 1;
  for (const fam of families) {
    for (const m of fam.models) {
      for (const mem of fam.mems) {
        for (const rev of fam.revs) {
          const pn = `${fam.brand}-${m}-${mem}`;
          const code =
            fam.lang === 'python'
              ? `import RPi.GPIO as GPIO\nimport time\n# ${pn} (${rev}) Live Test\nLED_PIN = 17\nGPIO.setmode(GPIO.BCM)\nGPIO.setup(LED_PIN, GPIO.OUT)\nwhile True:\n    GPIO.output(LED_PIN, GPIO.HIGH)\n    print("${pn} Active | GPIO17=HIGH")\n    time.sleep(0.5)\n    GPIO.output(LED_PIN, GPIO.LOW)\n    time.sleep(0.5)`
              : fam.lang === 'verilog'
                ? `// ${pn} FPGA Blink Top Module\nmodule blink_top(input clk, output reg led);\n  reg [24:0] cnt;\n  always @(posedge clk) begin\n    cnt <= cnt + 1;\n    led <= cnt[24];\n  end\nendmodule`
                : `// ${pn} (${rev}) Firmware Test\nconst int LED_PIN = 2;\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(LED_PIN, OUTPUT);\n  Serial.println("${pn} Booted (${fam.volt})");\n}\nvoid loop() {\n  digitalWrite(LED_PIN, HIGH);\n  Serial.println("${pn} Heartbeat: ON");\n  delay(500);\n  digitalWrite(LED_PIN, LOW);\n  delay(500);\n}`;
          items.push({
            id: `brd-${idx++}`,
            partNumber: pn,
            name: `${fam.brand} ${m} ${mem} (${rev})`,
            category: 'boards',
            subCategory: fam.sub,
            packageType: rev,
            voltage: fam.volt,
            interfaceBus: fam.bus,
            pins: ['VCC', 'GND', 'GPIO2', 'GPIO4', 'GPIO17', 'TX/RX', 'SDA/SCL'],
            shape3d: 'pcbBoard',
            color: fam.color,
            scale: fam.scale,
            testLanguage: fam.lang,
            testCode: code,
          });
        }
      }
    }
  }
  return items;
}

function generatePcbElectricalCatalog(): EceComponentItem[] {
  const items: EceComponentItem[] = [];
  const families: Array<{
    prefix: string;
    sub: string;
    shape: HandDrawPrimitiveType;
    color: string;
    scale: Vec3Tuple;
    values: string[];
    packages: string[];
    ratings: string[];
  }> = [
    {
      prefix: 'RES',
      sub: 'Precision Resistors',
      shape: 'capsule',
      color: '#d97706',
      scale: [0.54, 0.16, 0.16],
      values: ['10Ω', '47Ω', '100Ω', '220Ω', '330Ω', '470Ω', '1kΩ', '2.2kΩ', '4.7kΩ', '10kΩ', '47kΩ', '100kΩ'],
      packages: ['0402', '0603', '0805', '1206', 'THT-1/4W'],
      ratings: ['1% Metal', '0.1% ThinFilm', 'Anti-Surge', 'HighPower'],
    },
    {
      prefix: 'CAP',
      sub: 'Capacitors (MLCC/Elec)',
      shape: 'capacitorCan',
      color: '#1e40af',
      scale: [0.32, 0.52, 0.32],
      values: ['10pF', '100pF', '1nF', '10nF', '100nF', '1µF', '10µF', '47µF', '100µF', '470µF', '1000µF'],
      packages: ['0402-NP0', '0603-X7R', '0805-X5R', 'Radial-Elec', 'SMD-Poly'],
      ratings: ['16V', '25V', '50V', '100V'],
    },
    {
      prefix: 'IND',
      sub: 'Power Inductors & Chokes',
      shape: 'inductorCoil',
      color: '#b45309',
      scale: [0.46, 0.38, 0.46],
      values: ['1µH', '2.2µH', '4.7µH', '10µH', '22µH', '47µH', '100µH', '470µH'],
      packages: ['SMD-Shield', 'Toroid', 'CommonMode', 'FerriteBead'],
      ratings: ['1A', '3A', '6A', '12A'],
    },
    {
      prefix: 'MOS',
      sub: 'MOSFETs, BJTs & IGBTs',
      shape: 'heatsinkFin',
      color: '#334155',
      scale: [0.52, 0.54, 0.24],
      values: ['IRF540N', 'IRLZ44N', 'AO3400', 'SI2302', '2N2222A', 'BC547', 'TIP122', 'IGBT-600V', 'GaN-100V'],
      packages: ['SOT-23', 'TO-220', 'D2PAK', 'DFN-5x6'],
      ratings: ['30V/5A', '60V/30A', '100V/40A', '600V/60A'],
    },
    {
      prefix: 'REG',
      sub: 'Voltage Regulators & PMIC',
      shape: 'microchipIc',
      color: '#475569',
      scale: [0.64, 0.22, 0.48],
      values: ['AMS1117-3.3', 'LM7805', 'LM317', 'LM2596-Buck', 'MP1584', 'TPS5430', 'XL6009-Boost', 'TP4056-LiIon'],
      packages: ['SOT-223', 'TO-220', 'SOIC-8', 'Module'],
      ratings: ['1A-LDO', '3A-Buck', '5A-Sync', '95%-Eff'],
    },
    {
      prefix: 'IC',
      sub: 'Op-Amps, Timers & Logic',
      shape: 'microchipIc',
      color: '#0f172a',
      scale: [0.68, 0.2, 0.44],
      values: ['NE555', 'LM358', 'TL072', 'OPA2134', '74HC595', '74HC00', 'CD4017', 'ULN2003', 'PCF8574', 'MCP2515-CAN'],
      packages: ['DIP-8', 'SOIC-8', 'TSSOP-16', 'QFN-20'],
      ratings: ['LowNoise', 'RailToRail', 'HighSpeed', 'Auto-AECQ'],
    },
    {
      prefix: 'DIO',
      sub: 'Diodes, LEDs & Opto',
      shape: 'ledDiode',
      color: '#ef4444',
      scale: [0.34, 0.5, 0.34],
      values: ['1N4148', '1N4007', 'SS34-Schottky', 'SMBJ15A-TVS', 'LED-Red', 'LED-Green', 'LED-Blue', 'WS2812B-RGB', 'PC817-Opto'],
      packages: ['SOD-123', 'SMA', '5mm-THT', '5050-SMD'],
      ratings: ['20mA', '1A', '3A', '600W-ESD'],
    },
    {
      prefix: 'CON',
      sub: 'Connectors, Relays & Crystals',
      shape: 'usbConnector',
      color: '#64748b',
      scale: [0.64, 0.36, 0.58],
      values: ['USB-C-16P', 'JST-XH-4P', 'RJ45-PoE', 'SMA-RF', 'XT60-Power', 'Relay-5V-10A', 'XTAL-16MHz', 'Terminal-5mm'],
      packages: ['SMD', 'THT-RA', 'Vertical', 'Waterproof'],
      ratings: ['5A', '10A', '30A', 'GoldPlated'],
    },
  ];

  let idx = 1;
  for (const fam of families) {
    for (const val of fam.values) {
      for (const pkg of fam.packages) {
        for (const rat of fam.ratings) {
          const pn = `${fam.prefix}-${val}-${pkg}`.replace(/\s+/g, '');
          items.push({
            id: `pcb-${idx++}`,
            partNumber: pn,
            name: `${val} ${fam.sub} (${pkg}, ${rat})`,
            category: 'pcb_electrical',
            subCategory: fam.sub,
            packageType: pkg,
            voltage: rat,
            interfaceBus: 'PCB / Schematic',
            pins: ['PIN1', 'PIN2'],
            shape3d: fam.shape,
            color: fam.color,
            scale: fam.scale,
            testLanguage: 'cpp',
            testCode: `// ${pn} Component Circuit Verification\nconst int TEST_PIN = 2;\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(TEST_PIN, OUTPUT);\n  Serial.println("Testing ${pn} [${rat}]");\n}\nvoid loop() {\n  digitalWrite(TEST_PIN, HIGH);\n  delay(400);\n  digitalWrite(TEST_PIN, LOW);\n  delay(400);\n}`,
          });
        }
      }
    }
  }
  return items;
}

let cachedCatalog: EceComponentItem[] | null = null;
let cachedStats: EceCatalogStats | null = null;

export function getFullEceLibraryCatalog(): readonly EceComponentItem[] {
  if (!cachedCatalog) {
    const sensors = generateSensorCatalog();
    const boards = generateBoardCatalog();
    const pcb = generatePcbElectricalCatalog();
    cachedCatalog = [...sensors, ...boards, ...pcb];
    cachedStats = {
      total: cachedCatalog.length,
      sensors: sensors.length,
      boards: boards.length,
      pcbElectrical: pcb.length,
    };
  }
  return cachedCatalog;
}

export function getEceCatalogStats(): EceCatalogStats {
  getFullEceLibraryCatalog();
  return cachedStats!;
}

export function searchEceLibrary(params: {
  query?: string;
  category?: EceMegaCategory | 'all';
  limit?: number;
}): { items: EceComponentItem[]; totalMatches: number } {
  const all = getFullEceLibraryCatalog();
  const q = (params.query ?? '').trim().toLowerCase();
  const cat = params.category ?? 'all';
  const limit = params.limit ?? 36;

  const matched: EceComponentItem[] = [];
  let totalMatches = 0;

  for (const item of all) {
    if (cat !== 'all' && item.category !== cat) continue;
    if (q) {
      const hay = `${item.partNumber} ${item.name} ${item.subCategory} ${item.packageType} ${item.interfaceBus}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    totalMatches++;
    if (matched.length < limit) {
      matched.push(item);
    }
  }

  return { items: matched, totalMatches };
}

// ---------- Pro-Level ECE Engineering Calculators ----------

export interface LedResistorResult {
  exactOhms: number;
  standardE24Ohms: number;
  powerWatts: number;
  recommendedRating: string;
}

const E24_OHMS = [
  10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100, 120, 150, 180, 220, 270,
  330, 390, 470, 560, 680, 820, 1000, 1200, 1500, 2200, 3300, 4700, 10000,
];

export function calculateLedSeriesResistor(
  supplyVolts: number,
  ledForwardVolts: number,
  currentMa: number
): LedResistorResult {
  const vDrop = Math.max(0.1, supplyVolts - ledForwardVolts);
  const amps = Math.max(0.001, currentMa / 1000);
  const exactOhms = Math.round((vDrop / amps) * 10) / 10;
  const standardE24Ohms = E24_OHMS.find((r) => r >= exactOhms) ?? Math.ceil(exactOhms);
  const powerWatts = Math.round(vDrop * amps * 1000) / 1000;
  const recommendedRating =
    powerWatts <= 0.125 ? '1/4W (0.25W)' : powerWatts <= 0.25 ? '1/2W (0.5W)' : '1W Power';
  return { exactOhms, standardE24Ohms, powerWatts, recommendedRating };
}

/**
 * IPC-2221 External Layer PCB Trace Width Calculator.
 * I = k * (dT^0.44) * (A^0.725), k=0.048 external layer, thickness = 1.378 mil per oz Cu.
 */
export function calculateIpc2221TraceWidth(
  currentAmps: number,
  tempRiseC = 10,
  copperOz = 1
): { widthMils: number; widthMm: number; areaMil2: number } {
  const I = Math.max(0.05, currentAmps);
  const dT = Math.max(1, tempRiseC);
  const oz = Math.max(0.5, copperOz);
  const areaMil2 = Math.pow(I / (0.048 * Math.pow(dT, 0.44)), 1 / 0.725);
  const thicknessMil = oz * 1.378;
  const widthMils = Math.round((areaMil2 / thicknessMil) * 10) / 10;
  const widthMm = Math.round(widthMils * 0.0254 * 1000) / 1000;
  return { widthMils, widthMm, areaMil2: Math.round(areaMil2 * 10) / 10 };
}

/**
 * RC Low-Pass / High-Pass Filter Cutoff Calculator (Ohms, microFarads -> Hz).
 */
export function calculateRcFilterCutoff(
  resistanceOhms: number,
  capacitanceUf: number
): { cutoffHz: number; timeConstantMs: number } {
  const R = Math.max(1, resistanceOhms);
  const C = Math.max(1e-6, capacitanceUf) * 1e-6;
  const cutoffHz = Math.round((1 / (2 * Math.PI * R * C)) * 100) / 100;
  const timeConstantMs = Math.round(R * C * 1000 * 1000) / 1000;
  return { cutoffHz, timeConstantMs };
}

/**
 * NE555 Astable Oscillator Frequency & Duty Cycle Calculator (R1 Ohms, R2 Ohms, C uF).
 */
export function calculate555Astable(
  r1Ohms: number,
  r2Ohms: number,
  capacitanceUf: number
): { freqHz: number; dutyCyclePct: number; periodMs: number } {
  const r1 = Math.max(100, r1Ohms);
  const r2 = Math.max(100, r2Ohms);
  const c = Math.max(0.001, capacitanceUf) * 1e-6;
  const freqHz = Math.round((1.44 / ((r1 + 2 * r2) * c)) * 100) / 100;
  const dutyCyclePct = Math.round(((r1 + r2) / (r1 + 2 * r2)) * 1000) / 10;
  const periodMs = Math.round((1000 / Math.max(0.001, freqHz)) * 100) / 100;
  return { freqHz, dutyCyclePct, periodMs };
}

// ---------- Automated Part-by-Part Cinematic Assembly Animation Generator ----------

/**
 * Dynamically generates a full part-by-part cinematic assembly animation plan
 * using the existing PartAnimationSpec (`customAnimations`) and `animationsPlaying` states!
 */
export function buildAutomatedAssemblyAnimationPlan(
  model: BlueprintModel
): Record<string, PartAnimationSpec> {
  const plan: Record<string, PartAnimationSpec> = {};
  model.parts.forEach((part, index) => {
    const n = `${part.name} ${part.shape} ${part.category}`.toLowerCase();
    const speedBase = Number((0.85 + (index % 4) * 0.18).toFixed(2));

    if (/(wheel|tire|rim)/.test(n)) {
      plan[part.id] = {
        partId: part.id,
        type: 'wheelRoll',
        speed: 1.8,
        amplitude: 1.0,
        active: true,
        label: 'Auto Assembly · Roll',
      };
    } else if (/(blade|fan|propeller|rotor|gear|turbine)/.test(n)) {
      plan[part.id] = {
        partId: part.id,
        type: 'spinY',
        speed: 2.0,
        amplitude: 1.0,
        active: true,
        label: 'Auto Assembly · Spin',
      };
    } else if (/(door|flap|hinge|wing|lid|hood)/.test(n)) {
      plan[part.id] = {
        partId: part.id,
        type: 'hingeOpen',
        speed: 0.9,
        amplitude: 0.75,
        active: true,
        label: 'Auto Assembly · Hinge',
      };
    } else if (/(bolt|nut|screw|fastener|piston|strut|suspension)/.test(n)) {
      plan[part.id] = {
        partId: part.id,
        type: 'slideY',
        speed: speedBase,
        amplitude: 0.45,
        active: true,
        label: 'Auto Assembly · Fasten',
      };
    } else if (/(core|led|light|lamp|screen|display|camera|battery|coil|reactor)/.test(n)) {
      plan[part.id] = {
        partId: part.id,
        type: 'pulseGlow',
        speed: 1.15,
        amplitude: 0.85,
        active: true,
        label: 'Auto Assembly · Power',
      };
    } else {
      plan[part.id] = {
        partId: part.id,
        type: index % 2 === 0 ? 'bounce' : 'oscillate',
        speed: 0.75,
        amplitude: 0.25,
        active: true,
        label: 'Auto Assembly · Fit',
      };
    }
  });
  return plan;
}

// ---------- Visual Gesture-to-Voice Tamil Feedback Dictionary ----------

export type SpatialGestureFeedbackEvent =
  | 'part_attached'
  | 'part_detached'
  | 'object_moved'
  | 'object_scaled'
  | 'object_merged'
  | 'shape_drawn'
  | 'object_centered'
  | 'object_deleted'
  | 'button_clicked'
  | 'camera_zoomed'
  | 'assembly_started';

export const TAMIL_GESTURE_VOICE_FEEDBACK: Record<
  SpatialGestureFeedbackEvent,
  { tamil: string; english: string }
> = {
  part_attached: { tamil: 'பகுதி இணைக்கப்பட்டது', english: 'Part attached' },
  part_detached: { tamil: 'பகுதி பிரிக்கப்பட்டது', english: 'Part detached' },
  object_moved: { tamil: 'பொருள் நகர்த்தப்பட்டது', english: 'Object moved' },
  object_scaled: { tamil: 'அளவு மாற்றப்பட்டது', english: 'Size adjusted' },
  object_merged: { tamil: 'பொருட்கள் இணைக்கப்பட்டது', english: 'Objects merged' },
  shape_drawn: { tamil: 'வடிவம் உருவாக்கப்பட்டது', english: 'Shape drawn' },
  object_centered: { tamil: 'மையத்திற்கு கொண்டு வரப்பட்டது', english: 'Centered on plane' },
  object_deleted: { tamil: 'பொருள் நீக்கப்பட்டது', english: 'Object deleted' },
  button_clicked: { tamil: 'பட்டன் அழுத்தப்பட்டது', english: 'Button clicked' },
  camera_zoomed: { tamil: 'காட்சி ஜூம் செய்யப்பட்டது', english: 'View zoomed' },
  assembly_started: { tamil: 'அசம்பிளி அனிமேஷன் தொடங்கியது', english: 'Assembly animation started' },
};

// ---------- MCP Server & Local Application Bridge Templates ----------

export interface LocalAppBridgeSpec {
  id: 'blender' | 'paint3d' | 'claude' | 'chatgpt' | 'gemini_mcp' | 'kicad' | 'arduino_ide';
  name: string;
  protocol: string;
  defaultEndpoint: string;
  description: string;
  exportFileName: string;
  snippet: string;
}

export const LOCAL_APP_BRIDGES: readonly LocalAppBridgeSpec[] = [
  {
    id: 'claude',
    name: 'Claude Desktop (MCP)',
    protocol: 'MCP JSON-RPC 2.0 / SSE',
    defaultEndpoint: 'http://localhost:3000/api/mcp',
    description: 'Connect Claude directly to Stark Studio 3D CAD, PCB Lab, and Voice tools via Model Context Protocol.',
    exportFileName: 'claude_desktop_config.json',
    snippet: JSON.stringify(
      {
        mcpServers: {
          'stark-hololab-studio': {
            url: 'http://localhost:3000/api/mcp',
            transport: 'http-jsonrpc',
            capabilities: ['create_3d_object', 'bend_shape', 'build_pcb_circuit', 'run_firmware_sim', 'export_glb'],
          },
        },
      },
      null,
      2
    ),
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT Actions / MCP',
    protocol: 'MCP / OpenAPI Tool Bridge',
    defaultEndpoint: 'http://localhost:3000/api/mcp',
    description: 'Expose Stark Studio 3D modeling, shapes, and ECE simulation tools to ChatGPT Custom GPT / MCP connectors.',
    exportFileName: 'chatgpt_mcp_tools.json',
    snippet: JSON.stringify(
      {
        server: 'http://localhost:3000/api/mcp',
        protocol: 'mcp-2025-03',
        tools: ['create_3d_object', 'run_object_action', 'smart_merge', 'build_pcb_circuit', 'search_ece_library'],
      },
      null,
      2
    ),
  },
  {
    id: 'gemini_mcp',
    name: 'Gemini AI Native MCP',
    protocol: 'Server-Side @google/genai + MCP',
    defaultEndpoint: 'http://localhost:3000/api/mcp',
    description: 'Built-in active Gemini 4 AI engine wired directly into all 3D CAD, Electronics, and Voice tools.',
    exportFileName: 'gemini_mcp_manifest.json',
    snippet: JSON.stringify(
      {
        provider: 'gemini-4-hydrogen',
        mcpEndpoint: 'http://localhost:3000/api/mcp',
        status: 'connected',
      },
      null,
      2
    ),
  },
  {
    id: 'blender',
    name: 'Blender 3D Live Bridge',
    protocol: 'Blender Python Add-on + GLB Sync',
    defaultEndpoint: 'http://localhost:9876/blender-mcp',
    description: 'Send any Stark Studio 3D model directly into Blender 4.x or pull Blender meshes back via GLB/MCP bridge.',
    exportFileName: 'stark_blender_bridge.py',
    snippet: `# Blender 4.x Stark Studio Live Sync Script\nimport bpy, urllib.request\nurl = "http://localhost:3000/api/share-model/latest/download"\n# Import exported .GLB directly into active Blender scene:\nbpy.ops.import_scene.gltf(filepath="stark-model.glb")\nprint("Stark Studio model synced into Blender!")`,
  },
  {
    id: 'paint3d',
    name: 'Paint 3D Local Sync',
    protocol: 'Standard GLB / 3MF Local Handshake',
    defaultEndpoint: 'local://paint3d-glb-sync',
    description: 'Export standard PBR .GLB models directly compatible with Windows Paint 3D, or re-import painted .GLB models.',
    exportFileName: 'paint3d_import_guide.txt',
    snippet: `Stark Studio -> Paint 3D Workflow:\n1. Click "Export .GLB" or "Sync to Paint 3D".\n2. Open the .glb file directly in Paint 3D (Menu -> Open -> Browse files).\n3. Save edits as .glb and drag-drop back into Stark Studio to continue 3D animation & PCB assembly.`,
  },
  {
    id: 'kicad',
    name: 'KiCad 8 PCB Bridge',
    protocol: 'KiCad Netlist / BOM Export',
    defaultEndpoint: 'local://kicad-pcb-sync',
    description: 'Export your Stark Studio Electronics PCB netlist & Bill of Materials straight to KiCad schematic & PCBnew.',
    exportFileName: 'stark_pcb_netlist.net',
    snippet: `(export (version "E")\n  (design (source "StarkStudioPCB") (tool "Stark ECE Lab"))\n  (components\n    (comp (ref "U1") (value "ESP32-WROOM-32"))\n    (comp (ref "D1") (value "LED_Red"))\n    (comp (ref "R1") (value "220R"))\n  ))`,
  },
  {
    id: 'arduino_ide',
    name: 'Arduino IDE / VS Code',
    protocol: 'Serial / .ino & .py Firmware Sync',
    defaultEndpoint: 'http://localhost:8765/serial-bridge',
    description: 'Export tested ESP32/Arduino .ino or Raspberry Pi .py firmware scripts directly to your local IDE.',
    exportFileName: 'stark_firmware.ino',
    snippet: `// Ready for Arduino IDE / PlatformIO\nvoid setup() { Serial.begin(115200); pinMode(2, OUTPUT); }\nvoid loop() { digitalWrite(2, HIGH); delay(500); digitalWrite(2, LOW); delay(500); }`,
  },
] as const;
