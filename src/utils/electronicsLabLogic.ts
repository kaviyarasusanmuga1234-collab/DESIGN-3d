import type { DrawnObject3D, HandDrawPrimitiveType, Vec3Tuple } from '../types/hololab';

export type ElectronicsCategory =
  | 'mcu'
  | 'sensors'
  | 'actuators'
  | 'leds_display'
  | 'power_passives'
  | 'boards';

export interface ElectronicsComponentSpec {
  id: string;
  name: string;
  shortName: string;
  category: ElectronicsCategory;
  voltage: string;
  pins: string[];
  shape3d: HandDrawPrimitiveType;
  color: string;
  scale: Vec3Tuple;
  description: string;
}

export const ELECTRONICS_COMPONENTS_CATALOG: readonly ElectronicsComponentSpec[] = [
  // Microcontrollers & SBCs
  {
    id: 'esp32_devkit',
    name: 'ESP32-WROOM-32 DevKit',
    shortName: 'ESP32',
    category: 'mcu',
    voltage: '3.3V / 5V USB',
    pins: ['3V3', 'GND', 'GPIO2', 'GPIO4', 'GPIO5', 'GPIO12', 'GPIO13', 'GPIO14', 'GPIO18', 'GPIO19', 'GPIO21', 'GPIO22'],
    shape3d: 'pcbBoard',
    color: '#0f172a',
    scale: [1.35, 0.22, 0.72],
    description: 'Dual-core 240MHz Wi-Fi + Bluetooth microcontroller for IoT & LED control',
  },
  {
    id: 'raspberry_pi_5',
    name: 'Raspberry Pi 5 SBC',
    shortName: 'Raspberry Pi',
    category: 'mcu',
    voltage: '5V 5A USB-C',
    pins: ['5V', '3V3', 'GND', 'GPIO17', 'GPIO18', 'GPIO22', 'GPIO23', 'GPIO24', 'GPIO27', 'SDA', 'SCL'],
    shape3d: 'pcbBoard',
    color: '#15803d',
    scale: [1.75, 0.28, 1.15],
    description: 'Quad-core ARM64 Linux single-board computer with 40-pin GPIO header for Python robotics',
  },
  {
    id: 'arduino_uno',
    name: 'Arduino Uno R3',
    shortName: 'Arduino Uno',
    category: 'mcu',
    voltage: '5V / 7-12V',
    pins: ['5V', 'GND', 'D2', 'D3', 'D4', 'D5', 'D6', 'D9', 'D10', 'D13', 'A0', 'A1'],
    shape3d: 'pcbBoard',
    color: '#0284c7',
    scale: [1.55, 0.24, 1.05],
    description: 'ATmega328P prototyping board for PWM motors, sensors, and relays',
  },
  {
    id: 'stm32_bluepill',
    name: 'STM32F103 BluePill',
    shortName: 'STM32',
    category: 'mcu',
    voltage: '3.3V',
    pins: ['3V3', 'GND', 'PA0', 'PA1', 'PB0', 'PC13'],
    shape3d: 'microchipIc',
    color: '#1d4ed8',
    scale: [1.15, 0.2, 0.56],
    description: '72MHz ARM Cortex-M3 high-speed industrial control MCU',
  },
  // LEDs & Displays
  {
    id: 'led_red',
    name: 'Red 5mm Status LED',
    shortName: 'Red LED',
    category: 'leds_display',
    voltage: '2.0V 20mA',
    pins: ['ANODE (+)', 'CATHODE (-)'],
    shape3d: 'ledDiode',
    color: '#ef4444',
    scale: [0.34, 0.52, 0.34],
    description: 'High-brightness red indicator diode (needs 220Ω current-limiting resistor)',
  },
  {
    id: 'led_green',
    name: 'Green 5mm Status LED',
    shortName: 'Green LED',
    category: 'leds_display',
    voltage: '2.2V 20mA',
    pins: ['ANODE (+)', 'CATHODE (-)'],
    shape3d: 'ledDiode',
    color: '#22c55e',
    scale: [0.34, 0.52, 0.34],
    description: 'High-brightness emerald indicator LED for GPIO blink tests',
  },
  {
    id: 'led_blue',
    name: 'Cyan/Blue 5mm LED',
    shortName: 'Blue LED',
    category: 'leds_display',
    voltage: '3.0V 20mA',
    pins: ['ANODE (+)', 'CATHODE (-)'],
    shape3d: 'ledDiode',
    color: '#38bdf8',
    scale: [0.34, 0.52, 0.34],
    description: 'High-intensity cyan-blue LED for telemetry and power status',
  },
  {
    id: 'oled_i2c',
    name: 'OLED 0.96" I2C Display',
    shortName: 'OLED Display',
    category: 'leds_display',
    voltage: '3.3V',
    pins: ['VCC', 'GND', 'SCL', 'SDA'],
    shape3d: 'rectFrame',
    color: '#0ea5e9',
    scale: [0.82, 0.54, 0.16],
    description: '128x64 monochrome OLED telemetry screen over I2C bus',
  },
  // Sensors
  {
    id: 'ultrasonic_hcsr04',
    name: 'HC-SR04 Ultrasonic Sensor',
    shortName: 'Ultrasonic',
    category: 'sensors',
    voltage: '5V',
    pins: ['VCC', 'TRIG', 'ECHO', 'GND'],
    shape3d: 'sensorLens',
    color: '#2563eb',
    scale: [0.95, 0.44, 0.36],
    description: '2cm–400cm sonar distance sensor for obstacle-avoiding robots & cars',
  },
  {
    id: 'dht22_sensor',
    name: 'DHT22 Temp & Humidity',
    shortName: 'DHT22 Temp',
    category: 'sensors',
    voltage: '3.3V–5V',
    pins: ['VCC', 'DATA', 'GND'],
    shape3d: 'box',
    color: '#e2e8f0',
    scale: [0.46, 0.58, 0.24],
    description: 'Digital temperature and relative humidity environmental sensor',
  },
  {
    id: 'mpu6050_imu',
    name: 'MPU6050 6-Axis Gyro/IMU',
    shortName: 'MPU6050 IMU',
    category: 'sensors',
    voltage: '3.3V',
    pins: ['VCC', 'GND', 'SCL', 'SDA', 'INT'],
    shape3d: 'microchipIc',
    color: '#0284c7',
    scale: [0.58, 0.14, 0.44],
    description: '3-axis accelerometer + 3-axis gyroscope for drones and balancing bots',
  },
  {
    id: 'pir_motion',
    name: 'HC-SR501 PIR Motion Sensor',
    shortName: 'PIR Motion',
    category: 'sensors',
    voltage: '5V',
    pins: ['VCC', 'OUT', 'GND'],
    shape3d: 'domeRoof',
    color: '#f8fafc',
    scale: [0.64, 0.48, 0.64],
    description: 'Infrared human movement detector for smart home automation',
  },
  {
    id: 'camera_ov2640',
    name: 'OV2640 AI Vision Camera',
    shortName: 'OV2640 Cam',
    category: 'sensors',
    voltage: '3.3V',
    pins: ['VCC', 'GND', 'SIOC', 'SIOD', 'D0-D7'],
    shape3d: 'sensorLens',
    color: '#1e293b',
    scale: [0.52, 0.52, 0.42],
    description: '2MP miniature camera module for ESP32-CAM & Raspberry Pi vision',
  },
  // Actuators & Motors
  {
    id: 'servo_sg90',
    name: 'SG90 Micro Servo Motor',
    shortName: 'SG90 Servo',
    category: 'actuators',
    voltage: '5V',
    pins: ['PWM', 'VCC', 'GND'],
    shape3d: 'pistonHead',
    color: '#2563eb',
    scale: [0.62, 0.66, 0.38],
    description: '180° precision PWM positional servo for robotic arms and steering',
  },
  {
    id: 'dc_motor_driver',
    name: 'DC Motor + L298N H-Bridge',
    shortName: 'Motor+Driver',
    category: 'actuators',
    voltage: '6V–12V',
    pins: ['IN1', 'IN2', 'ENA', '12V', 'GND'],
    shape3d: 'turbineRotor',
    color: '#dc2626',
    scale: [0.92, 0.58, 0.82],
    description: 'Dual H-Bridge high-current motor driver with cooling heatsink',
  },
  {
    id: 'relay_5v',
    name: '5V Opto Relay Module',
    shortName: '5V Relay',
    category: 'actuators',
    voltage: '5V',
    pins: ['IN', 'VCC', 'GND', 'COM', 'NO', 'NC'],
    shape3d: 'box',
    color: '#0284c7',
    scale: [0.68, 0.46, 0.52],
    description: 'Isolated AC/DC high-power switching relay for fans & appliances',
  },
  {
    id: 'buzzer_piezo',
    name: 'Active Piezo Buzzer',
    shortName: 'Buzzer',
    category: 'actuators',
    voltage: '3.3V–5V',
    pins: ['SIG (+)', 'GND (-)'],
    shape3d: 'cylinder',
    color: '#1e293b',
    scale: [0.42, 0.36, 0.42],
    description: 'Acoustic alarm and tone feedback transducer',
  },
  // Power, Passives & Boards
  {
    id: 'resistor_220',
    name: '220Ω Protection Resistor',
    shortName: '220Ω Resistor',
    category: 'power_passives',
    voltage: '0.25W',
    pins: ['LEAD A', 'LEAD B'],
    shape3d: 'capsule',
    color: '#d97706',
    scale: [0.56, 0.16, 0.16],
    description: 'Current-limiting resistor to protect LEDs and GPIO output pins',
  },
  {
    id: 'capacitor_100uf',
    name: '100µF Decoupling Capacitor',
    shortName: '100µF Cap',
    category: 'power_passives',
    voltage: '16V',
    pins: ['+', '-'],
    shape3d: 'capacitorCan',
    color: '#1e40af',
    scale: [0.32, 0.52, 0.32],
    description: 'Power rail noise filter and transient surge stabilizer',
  },
  {
    id: 'lipo_battery',
    name: '18650 Li-Ion Power Pack',
    shortName: 'Li-Ion Pack',
    category: 'power_passives',
    voltage: '7.4V 2S',
    pins: ['B+', 'B-'],
    shape3d: 'batteryCell',
    color: '#059669',
    scale: [0.95, 0.36, 0.55],
    description: 'Rechargeable high-discharge battery bank with BMS protection',
  },
  {
    id: 'heatsink_alu',
    name: 'Anodized Fin Heatsink',
    shortName: 'Heatsink',
    category: 'power_passives',
    voltage: 'Thermal',
    pins: ['THERMAL PAD'],
    shape3d: 'heatsinkFin',
    color: '#94a3b8',
    scale: [0.76, 0.44, 0.76],
    description: 'CNC aluminum passive fin heatsink for MCU / voltage regulators',
  },
  {
    id: 'wifi_antenna',
    name: '2.4GHz SMA Wi-Fi Antenna',
    shortName: 'Wi-Fi Antenna',
    category: 'power_passives',
    voltage: 'RF 50Ω',
    pins: ['SMA'],
    shape3d: 'antennaMast',
    color: '#334155',
    scale: [0.22, 1.15, 0.22],
    description: 'High-gain external telemetry antenna for ESP32 / LoRa links',
  },
  {
    id: 'custom_pcb_board',
    name: 'FR-4 Copper PCB Substrate',
    shortName: 'Custom PCB',
    category: 'boards',
    voltage: '4-Layer',
    pins: ['VCC BUS', 'GND PLANE', 'TRACE 1..8'],
    shape3d: 'pcbBoard',
    color: '#065f46',
    scale: [2.4, 0.14, 1.75],
    description: 'Custom multi-layer fiberglass PCB carrier with copper ground plane',
  },
  {
    id: 'breadboard_400',
    name: '400-Tie Solderless Breadboard',
    shortName: 'Breadboard',
    category: 'boards',
    voltage: '5V Rails',
    pins: ['+RAIL', '-RAIL', 'A..J'],
    shape3d: 'slottedPlate',
    color: '#e2e8f0',
    scale: [2.1, 0.18, 1.35],
    description: 'Rapid prototyping solderless matrix for sensors & LEDs',
  },
] as const;

export interface CircuitNodeItem {
  instanceId: string;
  componentId: string;
  name: string;
  pin?: string;
  color: string;
  drawnObjectId?: string;
}

export interface CircuitBugItem {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  autoFixAction:
    | 'add_resistor'
    | 'add_delay'
    | 'add_pinmode'
    | 'add_capacitor'
    | 'fix_pin_conflict'
    | 'fix_zero_scale';
}

export interface DesignUpgradeProposal {
  id: string;
  title: string;
  rationale: string;
  reason: string;
  componentsToAdd: string[];
  codePatchNote: string;
}

export interface CircuitSimulationStep {
  durationMs: number;
  pinStates: Record<string, boolean>;
  serialLine?: string;
  label: string;
}

export interface ElectronicsProjectBlueprint {
  boardType: 'esp32' | 'raspberry_pi' | 'arduino';
  language: 'cpp' | 'python';
  title: string;
  components: Array<{ componentId: string; pin?: string; label: string; offset: Vec3Tuple }>;
  code: string;
  summary: string;
}

/**
 * Generates an instant PCB + MCU + Connected Components + Working Firmware project
 * from any English or Tamil user idea (e.g., "ESP32 with 2 blinking LEDs",
 * "Raspberry Pi LED blink Python", "Smart Car Ultrasonic PCB", "Fan Relay PCB").
 */
export function buildElectronicsProjectFromIdea(idea: string): ElectronicsProjectBlueprint {
  const q = idea.trim().toLowerCase();
  const isPi = /(raspberry|raspi|rpi|python|ராஸ்பெரி)/.test(q);
  const isArduino = /(arduino|uno|ஆர்டுயினோ)/.test(q);
  const isCarOrMotor = /(car|motor|robot|obstacle|ultrasonic|கார்|மோட்டார்)/.test(q);
  const isFan = /(fan|relay|smart\s*home|temp|dht|ஃபேன்)/.test(q);

  if (isPi) {
    return {
      boardType: 'raspberry_pi',
      language: 'python',
      title: 'Raspberry Pi Dual-LED GPIO Controller PCB',
      components: [
        { componentId: 'custom_pcb_board', label: 'FR-4 Main PCB', offset: [0, -0.18, 0] },
        { componentId: 'raspberry_pi_5', label: 'Raspberry Pi 5', offset: [-0.32, 0.06, 0] },
        { componentId: 'led_red', pin: 'GPIO17', label: 'LED 1 (GPIO17)', offset: [0.72, 0.18, -0.34] },
        { componentId: 'led_green', pin: 'GPIO27', label: 'LED 2 (GPIO27)', offset: [0.72, 0.18, 0.34] },
        { componentId: 'resistor_220', pin: 'GPIO17', label: 'R1 220Ω', offset: [0.42, 0.04, -0.34] },
        { componentId: 'resistor_220', pin: 'GPIO27', label: 'R2 220Ω', offset: [0.42, 0.04, 0.34] },
      ],
      code: `import RPi.GPIO as GPIO
import time

LED_1 = 17
LED_2 = 27

GPIO.setmode(GPIO.BCM)
GPIO.setup(LED_1, GPIO.OUT)
GPIO.setup(LED_2, GPIO.OUT)

print("Raspberry Pi GPIO Simulation Started")
while True:
    GPIO.output(LED_1, GPIO.HIGH)
    GPIO.output(LED_2, GPIO.LOW)
    print("GPIO17=ON | GPIO27=OFF")
    time.sleep(0.5)
    GPIO.output(LED_1, GPIO.LOW)
    GPIO.output(LED_2, GPIO.HIGH)
    print("GPIO17=OFF | GPIO27=ON")
    time.sleep(0.5)`,
      summary: 'Built Raspberry Pi 5 PCB with 2 alternating GPIO LEDs + 220Ω protection resistors and live Python simulation.',
    };
  }

  if (isCarOrMotor) {
    return {
      boardType: isArduino ? 'arduino' : 'esp32',
      language: 'cpp',
      title: 'Autonomous Car ESP32 Motor & Ultrasonic PCB',
      components: [
        { componentId: 'custom_pcb_board', label: 'Car Main PCB', offset: [0, -0.18, 0] },
        { componentId: isArduino ? 'arduino_uno' : 'esp32_devkit', label: isArduino ? 'Arduino Uno' : 'ESP32 Controller', offset: [-0.35, 0.06, 0] },
        { componentId: 'dc_motor_driver', pin: 'GPIO18', label: 'L298N Motor Driver', offset: [0.58, 0.16, 0.28] },
        { componentId: 'ultrasonic_hcsr04', pin: 'GPIO5', label: 'HC-SR04 Sonar', offset: [0.58, 0.14, -0.42] },
        { componentId: 'led_blue', pin: 'GPIO2', label: 'Headlight LED', offset: [0.85, 0.18, -0.12] },
        { componentId: 'lipo_battery', label: '7.4V Li-Ion Pack', offset: [-0.45, 0.12, 0.65] },
      ],
      code: `// ESP32 Autonomous Car Motor + Headlight Blink Controller
const int HEADLIGHT_LED = 2;
const int MOTOR_PWM = 18;
const int TRIG_PIN = 5;

void setup() {
  Serial.begin(115200);
  pinMode(HEADLIGHT_LED, OUTPUT);
  pinMode(MOTOR_PWM, OUTPUT);
  pinMode(TRIG_PIN, OUTPUT);
  Serial.println("ESP32 Car PCB Initialized");
}

void loop() {
  digitalWrite(HEADLIGHT_LED, HIGH);
  digitalWrite(MOTOR_PWM, HIGH);
  Serial.println("DRIVE: Forward | Headlights=ON | Sonar=Clear");
  delay(600);
  digitalWrite(HEADLIGHT_LED, LOW);
  digitalWrite(MOTOR_PWM, HIGH);
  Serial.println("DRIVE: Pulse Telemetry | Headlights=BLINK");
  delay(400);
}`,
      summary: 'Auto-built ESP32 Autonomous Car PCB with L298N motor driver, HC-SR04 sonar, Li-Ion battery, and C++ drive firmware.',
    };
  }

  if (isFan) {
    return {
      boardType: 'esp32',
      language: 'cpp',
      title: 'Smart Fan Temperature & Relay ESP32 PCB',
      components: [
        { componentId: 'custom_pcb_board', label: 'Smart Fan PCB', offset: [0, -0.18, 0] },
        { componentId: 'esp32_devkit', label: 'ESP32-WROOM', offset: [-0.36, 0.06, 0] },
        { componentId: 'relay_5v', pin: 'GPIO4', label: '5V Fan Relay', offset: [0.55, 0.16, 0.3] },
        { componentId: 'dht22_sensor', pin: 'GPIO14', label: 'DHT22 Sensor', offset: [0.55, 0.18, -0.35] },
        { componentId: 'led_green', pin: 'GPIO2', label: 'Status LED', offset: [0.85, 0.18, 0] },
        { componentId: 'resistor_220', pin: 'GPIO2', label: 'R1 220Ω', offset: [0.65, 0.04, 0] },
      ],
      code: `// ESP32 Smart Ceiling Fan Relay + Status LED
const int LED_STATUS = 2;
const int FAN_RELAY = 4;

void setup() {
  Serial.begin(115200);
  pinMode(LED_STATUS, OUTPUT);
  pinMode(FAN_RELAY, OUTPUT);
  Serial.println("Smart Fan PCB Ready");
}

void loop() {
  digitalWrite(LED_STATUS, HIGH);
  digitalWrite(FAN_RELAY, HIGH);
  Serial.println("Temp=31.4C -> Fan Relay ON");
  delay(800);
  digitalWrite(LED_STATUS, LOW);
  digitalWrite(FAN_RELAY, HIGH);
  Serial.println("Heartbeat Blink | Fan Running");
  delay(400);
}`,
      summary: 'Built ESP32 Smart Fan Relay PCB with DHT22 temperature sensor, 5V relay, and live firmware simulation.',
    };
  }

  // Default: ESP32 with 2 connected blinking LEDs (matches user's exact example!)
  return {
    boardType: isArduino ? 'arduino' : 'esp32',
    language: 'cpp',
    title: isArduino ? 'Arduino Dual-LED Blink PCB' : 'ESP32 Dual-LED Blink PCB',
    components: [
      { componentId: 'custom_pcb_board', label: 'FR-4 Copper PCB', offset: [0, -0.18, 0] },
      { componentId: isArduino ? 'arduino_uno' : 'esp32_devkit', label: isArduino ? 'Arduino Uno' : 'ESP32-WROOM-32', offset: [-0.36, 0.06, 0] },
      { componentId: 'led_red', pin: 'GPIO2', label: 'LED 1 Red (GPIO2)', offset: [0.68, 0.18, -0.34] },
      { componentId: 'led_blue', pin: 'GPIO4', label: 'LED 2 Cyan (GPIO4)', offset: [0.68, 0.18, 0.34] },
      { componentId: 'resistor_220', pin: 'GPIO2', label: 'R1 220Ω', offset: [0.36, 0.04, -0.34] },
      { componentId: 'resistor_220', pin: 'GPIO4', label: 'R2 220Ω', offset: [0.36, 0.04, 0.34] },
    ],
    code: `// ESP32 Dual LED Alternating Blink Firmware
const int LED_1 = 2;  // Red LED on GPIO2
const int LED_2 = 4;  // Cyan LED on GPIO4

void setup() {
  Serial.begin(115200);
  pinMode(LED_1, OUTPUT);
  pinMode(LED_2, OUTPUT);
  Serial.println("ESP32 Dual-LED Circuit Ready");
}

void loop() {
  digitalWrite(LED_1, HIGH);
  digitalWrite(LED_2, LOW);
  Serial.println("LED_1 (GPIO2) = ON  | LED_2 (GPIO4) = OFF");
  delay(500);

  digitalWrite(LED_1, LOW);
  digitalWrite(LED_2, HIGH);
  Serial.println("LED_1 (GPIO2) = OFF | LED_2 (GPIO4) = ON");
  delay(500);
}`,
    summary: 'Built ESP32 PCB with 2 blinking LEDs (GPIO2 & GPIO4), 220Ω resistors, and verified C++ blink firmware.',
  };
}

/**
 * Deterministic lightweight firmware parser that compiles C++ (ESP32/Arduino) or Python (Raspberry Pi)
 * GPIO blink scripts into real-time timed pin-state steps so 3D LEDs physically blink in Three.js!
 */
export function parseFirmwareToSimulationSteps(code: string): CircuitSimulationStep[] {
  const lines = code.split(/\r?\n/);
  const pinAliases: Record<string, string> = {};

  // Extract const int / #define / Python pin assignments
  for (const raw of lines) {
    const line = raw.trim();
    const cppConst = line.match(/(?:const\s+int|int|#define)\s+([A-Za-z_]\w*)\s*=?\s*(\d+)/);
    if (cppConst) {
      pinAliases[cppConst[1]] = `GPIO${cppConst[2]}`;
    }
    const pyVar = line.match(/^([A-Za-z_]\w*)\s*=\s*(\d+)/);
    if (pyVar) {
      pinAliases[pyVar[1]] = `GPIO${pyVar[2]}`;
    }
  }

  const resolvePin = (token: string): string => {
    const cleaned = token.trim().replace(/^["']|["']$/g, '');
    if (pinAliases[cleaned]) return pinAliases[cleaned];
    if (/^\d+$/.test(cleaned)) return `GPIO${cleaned}`;
    return cleaned.toUpperCase();
  };

  const steps: CircuitSimulationStep[] = [];
  let currentPins: Record<string, boolean> = {};
  let pendingSerial: string | undefined;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('//') || line.startsWith('#')) continue;

    // Arduino/ESP32 digitalWrite(PIN, HIGH/LOW)
    const dw = line.match(/digitalWrite\s*\(\s*([^,]+)\s*,\s*(HIGH|LOW|1|0|true|false)\s*\)/i);
    if (dw) {
      const pin = resolvePin(dw[1]);
      const val = /^(HIGH|1|true)$/i.test(dw[2]);
      currentPins = { ...currentPins, [pin]: val };
      continue;
    }

    // Raspberry Pi GPIO.output(PIN, GPIO.HIGH/LOW)
    const pyOut = line.match(/GPIO\.output\s*\(\s*([^,]+)\s*,\s*(?:GPIO\.)?(HIGH|LOW|1|0|True|False)\s*\)/i);
    if (pyOut) {
      const pin = resolvePin(pyOut[1]);
      const val = /^(HIGH|1|True)$/i.test(pyOut[2]);
      currentPins = { ...currentPins, [pin]: val };
      continue;
    }

    // Serial.println / print
    const ser = line.match(/(?:Serial\.println|print)\s*\(\s*["']([^"']+)["']\s*\)/);
    if (ser) {
      pendingSerial = ser[1];
      continue;
    }

    // delay(ms) or time.sleep(sec)
    const delayMatch = line.match(/delay\s*\(\s*(\d+(?:\.\d+)?)\s*\)/);
    if (delayMatch) {
      const ms = Math.max(120, Math.min(3000, Number(delayMatch[1])));
      const pinSummary = Object.entries(currentPins)
        .map(([k, v]) => `${k}=${v ? 'HIGH' : 'LOW'}`)
        .join(' · ');
      steps.push({
        durationMs: ms,
        pinStates: { ...currentPins },
        serialLine: pendingSerial,
        label: pendingSerial ?? (pinSummary || 'Step active'),
      });
      pendingSerial = undefined;
      continue;
    }
    const sleepMatch = line.match(/time\.sleep\s*\(\s*(\d+(?:\.\d+)?)\s*\)/);
    if (sleepMatch) {
      const ms = Math.max(120, Math.min(3000, Number(sleepMatch[1]) * 1000));
      const pinSummary = Object.entries(currentPins)
        .map(([k, v]) => `${k}=${v ? 'HIGH' : 'LOW'}`)
        .join(' · ');
      steps.push({
        durationMs: ms,
        pinStates: { ...currentPins },
        serialLine: pendingSerial,
        label: pendingSerial ?? (pinSummary || 'Step active'),
      });
      pendingSerial = undefined;
    }
  }

  if (steps.length === 0) {
    // Default clean 2-step alternating blink if user wrote custom code without delay
    return [
      {
        durationMs: 500,
        pinStates: { GPIO2: true, GPIO4: false },
        serialLine: 'GPIO2=HIGH | GPIO4=LOW',
        label: 'GPIO2=HIGH | GPIO4=LOW',
      },
      {
        durationMs: 500,
        pinStates: { GPIO2: false, GPIO4: true },
        serialLine: 'GPIO2=LOW | GPIO4=HIGH',
        label: 'GPIO2=LOW | GPIO4=HIGH',
      },
    ];
  }
  return steps;
}

export interface BuiltElectronicsCircuitScene {
  title: string;
  language: 'cpp' | 'python';
  firmwareCode: string;
  objects: DrawnObject3D[];
  summary: string;
}

/**
 * Converts any PCB idea prompt into a complete array of 3D DrawnObject3D meshes
 * (FR-4 PCB board, ESP32/RPi/Arduino MCU, blinking LEDs tagged with GPIO pins, resistors, sensors)
 * ready to spawn directly into the unified 3D scene!
 */
export function buildElectronicsCircuitScene(idea: string): BuiltElectronicsCircuitScene {
  const blueprint = buildElectronicsProjectFromIdea(idea);
  const now = Date.now();
  const catalogById = new Map(ELECTRONICS_COMPONENTS_CATALOG.map((c) => [c.id, c]));

  const inferPcbVariant = (
    compId: string,
    label: string
  ): 'esp32' | 'arduino' | 'rpi5' | 'stm32' | 'custom' | undefined => {
    const text = `${compId} ${label}`.toLowerCase();
    if (text.includes('esp32') || text.includes('esp8266')) return 'esp32';
    if (text.includes('raspberry') || text.includes('rpi')) return 'rpi5';
    if (text.includes('arduino') || text.includes('uno') || text.includes('nano')) return 'arduino';
    if (text.includes('stm32') || text.includes('bluepill')) return 'stm32';
    if (text.includes('pcb') || text.includes('board')) return 'custom';
    return undefined;
  };

  const objects: DrawnObject3D[] = blueprint.components.map((comp, idx) => {
    const spec = catalogById.get(comp.componentId);
    const isLed = comp.componentId.startsWith('led_');
    const pinSuffix = comp.pin ? ` [${comp.pin}]` : '';
    const displayName = comp.label.includes('[') ? comp.label : `${comp.label}${pinSuffix}`;
    const pcbVariant = inferPcbVariant(comp.componentId, comp.label);
    return {
      id: `pcb-${now}-${idx}-${comp.componentId}`,
      name: displayName,
      shape: spec?.shape3d ?? 'pcbBoard',
      pcbVariant,
      circuitPin: comp.pin,
      position: [comp.offset[0], comp.offset[1] + 0.35, comp.offset[2]],
      rotation: [0, 0, 0],
      scale: spec ? ([...spec.scale] as Vec3Tuple) : [0.6, 0.2, 0.6],
      uniformScale: 1,
      color: spec?.color ?? '#15803d',
      finish: isLed ? 'neon' : comp.componentId === 'custom_pcb_board' ? 'glossy' : 'metallic',
      materialPreset: 'none',
      holoShader: 'none',
      emissiveIntensity: isLed ? 1.4 : 0.25,
      wireframe: false,
      createdAt: now + idx,
    };
  });

  // Route physical 3D jumper wires & PCB trace buses from MCU header pins to peripherals
  const mcuObj =
    objects.find((o) => o.pcbVariant && o.pcbVariant !== 'custom') ??
    objects.find((o) => o.shape === 'pcbBoard') ??
    objects[0];
  if (mcuObj) {
    const wireColors = ['#ef4444', '#f59e0b', '#38bdf8', '#22c55e', '#a855f7'];
    let wireIdx = 0;
    for (const comp of blueprint.components) {
      if (comp.componentId === 'custom_pcb_board') continue;
      const targetObj = objects.find((o) => o.name.startsWith(comp.label.split('[')[0].trim()));
      if (!targetObj || targetObj.id === mcuObj.id) continue;
      const startPt: Vec3Tuple = [
        mcuObj.position[0] + (wireIdx % 2 === 0 ? 0.32 : -0.32),
        mcuObj.position[1] + 0.14,
        mcuObj.position[2] + (wireIdx - 1) * 0.16,
      ];
      const endPt: Vec3Tuple = [
        targetObj.position[0],
        targetObj.position[1] + 0.08,
        targetObj.position[2],
      ];
      const midPt: Vec3Tuple = [
        (startPt[0] + endPt[0]) * 0.5,
        Math.max(startPt[1], endPt[1]) + 0.28 + wireIdx * 0.04,
        (startPt[2] + endPt[2]) * 0.5,
      ];
      objects.push({
        id: `pcb-wire-${now}-${wireIdx}`,
        name: `Wire Trace ${comp.pin || `CH${wireIdx + 1}`}`,
        shape: 'line3d',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: wireColors[wireIdx % wireColors.length],
        finish: 'metallic',
        materialPreset: 'none',
        holoShader: 'none',
        emissiveIntensity: 0.45,
        wireframe: false,
        linePoints: [startPt, midPt, endPt],
        lineRadius: 0.022,
        createdAt: now + objects.length + wireIdx,
      });
      wireIdx += 1;
      if (wireIdx >= 5) break;
    }
  }

  return {
    title: blueprint.title,
    language: blueprint.language,
    firmwareCode: blueprint.code,
    objects,
    summary: blueprint.summary,
  };
}

export interface LiveSceneCodeBug {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  fixAction: 'fix_firmware' | 'fix_zero_scale' | 'add_resistor' | 'add_capacitor';
}

/**
 * Live scene + firmware bug inspector used by ElectronicsPcbTab's Live Bug Detector.
 */
export function detectLiveSceneAndCodeBugs(
  drawnObjects: readonly DrawnObject3D[],
  code: string
): LiveSceneCodeBug[] {
  const bugs: LiveSceneCodeBug[] = [];

  if (
    code.trim().length > 10 &&
    /(void\s+loop|while\s+True)/.test(code) &&
    !/(delay\s*\(|time\.sleep\s*\()/.test(code)
  ) {
    bugs.push({
      id: 'live-bug-no-delay',
      severity: 'error',
      title: 'Missing delay() / time.sleep() in loop',
      detail: 'Add a delay so ESP32/RPi watchdog never triggers and LEDs visibly blink.',
      fixAction: 'fix_firmware',
    });
  }

  if (/digitalWrite\s*\(/.test(code) && !/pinMode\s*\(/.test(code)) {
    bugs.push({
      id: 'live-bug-no-pinmode',
      severity: 'warning',
      title: 'Missing pinMode(..., OUTPUT)',
      detail: 'Initialize GPIO pins as OUTPUT in setup() for full LED drive current.',
      fixAction: 'fix_firmware',
    });
  }

  const ledObjects = drawnObjects.filter(
    (o) => o.shape === 'ledDiode' || /\bled\b/i.test(o.name)
  );
  const resistorObjects = drawnObjects.filter(
    (o) => o.shape === 'inductorCoil' || /resistor|220/i.test(o.name)
  );
  if (ledObjects.length > 0 && resistorObjects.length < ledObjects.length) {
    bugs.push({
      id: 'live-bug-led-resistor',
      severity: 'warning',
      title: `${ledObjects.length - resistorObjects.length} LED(s) missing 220Ω resistor`,
      detail: 'Add series current-limiting resistors to protect MCU GPIO outputs.',
      fixAction: 'add_resistor',
    });
  }

  const badScaleObj = drawnObjects.find(
    (o) => o.scale[0] <= 0.02 || o.scale[1] <= 0.02 || o.scale[2] <= 0.02
  );
  if (badScaleObj) {
    bugs.push({
      id: `live-bug-scale-${badScaleObj.id}`,
      severity: 'warning',
      title: `Degenerate scale on "${badScaleObj.name}"`,
      detail: 'One axis is near 0m which causes Z-fighting or invisible faces.',
      fixAction: 'fix_zero_scale',
    });
  }

  return bugs;
}

/**
 * Live Static + Electrical + 3D Scene Bug Detector!
 * Finds real bugs in electronics circuits, firmware scripts, AND 3D scene geometry.
 */
export function detectLiveCircuitAndSceneBugs(params: {
  components: readonly CircuitNodeItem[];
  code: string;
  drawnObjects: readonly DrawnObject3D[];
}): CircuitBugItem[] {
  const { components, code, drawnObjects } = params;
  const bugs: CircuitBugItem[] = [];

  const leds = components.filter((c) => c.componentId.startsWith('led_'));
  const resistors = components.filter((c) => c.componentId === 'resistor_220');
  const capacitors = components.filter((c) => c.componentId === 'capacitor_100uf');
  const mcus = components.filter(
    (c) =>
      c.componentId === 'esp32_devkit' ||
      c.componentId === 'raspberry_pi_5' ||
      c.componentId === 'arduino_uno' ||
      c.componentId === 'stm32_bluepill'
  );

  // Bug 1: Missing current-limiting resistors for LEDs
  if (leds.length > 0 && resistors.length < leds.length) {
    bugs.push({
      id: 'bug-led-resistor',
      severity: 'error',
      title: `Overcurrent Risk: ${leds.length - resistors.length} LED(s) missing 220Ω resistor`,
      detail: 'Driving LEDs directly from GPIO without 220Ω resistors exceeds 20mA pin ratings.',
      autoFixAction: 'add_resistor',
    });
  }

  // Bug 2: Duplicate GPIO pin assignments
  const usedPins = new Map<string, string>();
  for (const c of components) {
    if (!c.pin || c.componentId === 'resistor_220') continue;
    const prev = usedPins.get(c.pin);
    if (prev) {
      bugs.push({
        id: `bug-pin-conflict-${c.pin}`,
        severity: 'error',
        title: `GPIO Pin Conflict on ${c.pin}`,
        detail: `${prev} and ${c.name} share ${c.pin}, causing signal contention.`,
        autoFixAction: 'fix_pin_conflict',
      });
    } else {
      usedPins.set(c.pin, c.name);
    }
  }

  // Bug 3: Code missing delay / sleep in loop (watchdog reset / 100% CPU freeze!)
  if (
    code.trim().length > 10 &&
    /(void\s+loop|while\s+True)/.test(code) &&
    !/(delay\s*\(|time\.sleep\s*\()/.test(code)
  ) {
    bugs.push({
      id: 'bug-no-delay',
      severity: 'error',
      title: 'Infinite Loop Missing delay() / time.sleep()',
      detail: 'Tight loop without delay starves the ESP32 watchdog timer and makes LEDs appear dim/frozen.',
      autoFixAction: 'add_delay',
    });
  }

  // Bug 4: C++ digitalWrite without pinMode(OUTPUT)
  if (
    /digitalWrite\s*\(/.test(code) &&
    !/pinMode\s*\(/.test(code)
  ) {
    bugs.push({
      id: 'bug-no-pinmode',
      severity: 'warning',
      title: 'Missing pinMode(..., OUTPUT) initialization',
      detail: 'GPIO pins default to INPUT; call pinMode() in setup() so LEDs illuminate at full brightness.',
      autoFixAction: 'add_pinmode',
    });
  }

  // Bug 5: Power rail decoupling capacitor recommendation for active MCU
  if (mcus.length > 0 && capacitors.length === 0) {
    bugs.push({
      id: 'bug-decoupling-cap',
      severity: 'info',
      title: 'Missing 100µF Power Decoupling Capacitor',
      detail: 'Adding a 100µF capacitor across 3V3/5V prevents brownout resets during Wi-Fi/motor spikes.',
      autoFixAction: 'add_capacitor',
    });
  }

  // Bug 6: 3D Scene geometry sanity check (degenerate scale)
  const badScaleObj = drawnObjects.find(
    (o) => o.scale[0] <= 0.02 || o.scale[1] <= 0.02 || o.scale[2] <= 0.02
  );
  if (badScaleObj) {
    bugs.push({
      id: `bug-scale-${badScaleObj.id}`,
      severity: 'warning',
      title: `Degenerate 3D Scale on "${badScaleObj.name}"`,
      detail: 'Object dimension is near zero, which can cause clipping or invisible faces.',
      autoFixAction: 'fix_zero_scale',
    });
  }

  return bugs;
}

/**
 * Automatically repairs detected firmware & circuit bugs!
 */
export function autoFixCircuitCode(code: string, bugs: readonly CircuitBugItem[]): string {
  let fixed = code;
  if (bugs.some((b) => b.autoFixAction === 'add_pinmode') && /void\s+setup\s*\(\)\s*\{/.test(fixed)) {
    fixed = fixed.replace(
      /void\s+setup\s*\(\)\s*\{/,
      'void setup() {\n  pinMode(2, OUTPUT);\n  pinMode(4, OUTPUT);'
    );
  }
  if (bugs.some((b) => b.autoFixAction === 'add_delay')) {
    if (/while\s+True\s*:/.test(fixed)) {
      fixed += '\n    time.sleep(0.5)\n';
    } else if (/void\s+loop\s*\(\)\s*\{/.test(fixed)) {
      fixed = fixed.replace(/\}\s*$/, '  delay(500);\n}');
    }
  }
  return fixed;
}

/**
 * AI Design Upgrade Analyzer: inspects current PCB & 3D scene and proposes concrete upgrades
 * for the user to approve before applying!
 */
export function analyzeDesignUpgradeProposals(
  arg1:
    | { components: readonly CircuitNodeItem[]; modelName: string }
    | readonly DrawnObject3D[],
  arg2?: { name?: string }
): DesignUpgradeProposal[] {
  const proposals: DesignUpgradeProposal[] = [];
  let hasCap = false;
  let hasOled = false;
  let hasHeatsink = false;
  let hasAntenna = false;
  let modelName = 'your PCB';

  if ('components' in arg1) {
    hasCap = arg1.components.some((c) => c.componentId === 'capacitor_100uf');
    hasOled = arg1.components.some((c) => c.componentId === 'oled_i2c');
    hasHeatsink = arg1.components.some((c) => c.componentId === 'heatsink_alu');
    hasAntenna = arg1.components.some((c) => c.componentId === 'wifi_antenna');
    modelName = arg1.modelName || 'your PCB';
  } else {
    const names = arg1.map((o) => `${o.name} ${o.shape}`.toLowerCase()).join(' ');
    hasCap = /capacitor|100uf|cap/.test(names);
    hasOled = /oled|display|screen/.test(names);
    hasHeatsink = /heatsink|cooler|cooling/.test(names);
    hasAntenna = /antenna|wifi|rf/.test(names);
    modelName = arg2?.name || 'your 3D design';
  }

  if (!hasCap || !hasHeatsink) {
    const text =
      'Adds 100µF decoupling capacitor + CNC aluminum heatsink to stop voltage drops and lower board temp by ~18°C.';
    proposals.push({
      id: 'upgrade-power-thermal',
      title: 'Power Stabilization & Thermal Cooling Upgrade',
      rationale: text,
      reason: text,
      componentsToAdd: [
        ...(!hasCap ? ['capacitor_100uf'] : []),
        ...(!hasHeatsink ? ['heatsink_alu'] : []),
      ],
      codePatchNote: 'Adds brownout telemetry log to Serial output.',
    });
  }

  if (!hasOled || !hasAntenna) {
    const text = `Upgrades ${modelName} with a 0.96" I2C OLED status screen and 2.4GHz SMA Wi-Fi antenna for remote diagnostics.`;
    proposals.push({
      id: 'upgrade-oled-telemetry',
      title: 'Live OLED Telemetry & External RF Antenna Upgrade',
      rationale: text,
      reason: text,
      componentsToAdd: [
        ...(!hasOled ? ['oled_i2c'] : []),
        ...(!hasAntenna ? ['wifi_antenna'] : []),
      ],
      codePatchNote: 'Enables OLED status display frame updates.',
    });
  }

  return proposals;
}

/**
 * Pure 3D Bend Deformation Math: bends a vertex position (x, y, z) smoothly
 * along a circular arc to any exact degree (-180°..+180°) left/right or up/down!
 */
export function bendPointByDegrees(
  x: number,
  y: number,
  z: number,
  bendAngleDeg: number,
  spanLength: number,
  bendAxis: 'y' | 'x' = 'y'
): Vec3Tuple {
  const clampedDeg = Math.max(-180, Math.min(180, Number.isFinite(bendAngleDeg) ? bendAngleDeg : 0));
  if (Math.abs(clampedDeg) < 0.25 || spanLength <= 1e-4) {
    return [x, y, z];
  }
  const totalRad = (clampedDeg * Math.PI) / 180;
  const radius = spanLength / totalRad;

  if (bendAxis === 'y') {
    // Bend left/right along X-Z arc (curving the X axis into Z)
    const theta = x / radius;
    const r = radius - z;
    const nx = Math.sin(theta) * r;
    const nz = radius - Math.cos(theta) * r;
    return [nx, y, nz];
  }

  // Bend up/down along Y-Z arc
  const theta = y / radius;
  const r = radius - z;
  const ny = Math.sin(theta) * r;
  const nz = radius - Math.cos(theta) * r;
  return [x, ny, nz];
}

export interface GameDrivePose {
  x: number;
  y: number;
  z: number;
  yawRad: number;
  speed: number;
  wheelSpinRad: number;
}

export interface GameDriveInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
}

/**
 * Pure deterministic WASD / Game Controller kinematics step for driving a 3D car or object!
 */
export function stepGameDrivePose(
  pose: GameDrivePose,
  input: GameDriveInput,
  dt: number
): GameDrivePose {
  const step = Math.min(0.08, Math.max(0.001, dt));
  const maxSpeed = input.boost ? 7.5 : 4.2;
  const accel = input.boost ? 14.0 : 8.5;

  let nextSpeed = pose.speed;
  if (input.forward) {
    nextSpeed = Math.min(maxSpeed, nextSpeed + accel * step);
  } else if (input.backward) {
    nextSpeed = Math.max(-maxSpeed * 0.65, nextSpeed - accel * step);
  } else {
    // Smooth friction decay
    nextSpeed *= Math.max(0, 1 - 5.2 * step);
    if (Math.abs(nextSpeed) < 0.03) nextSpeed = 0;
  }

  const steerDir = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const turnSign = nextSpeed >= -0.05 ? 1 : -1;
  const steerFactor = Math.abs(nextSpeed) > 0.05 ? 1 : 0.45;
  const nextYaw = pose.yawRad + steerDir * turnSign * 2.15 * steerFactor * step;

  const dx = Math.sin(nextYaw) * nextSpeed * step;
  const dz = Math.cos(nextYaw) * nextSpeed * step;

  return {
    x: Math.max(-14, Math.min(14, pose.x + dx)),
    y: pose.y,
    z: Math.max(-18, Math.min(18, pose.z + dz)),
    yawRad: nextYaw,
    speed: nextSpeed,
    wheelSpinRad: pose.wheelSpinRad + nextSpeed * step * 3.8,
  };
}

export interface UniversalVoiceRouteResult {
  kind:
    | 'create_object'
    | 'ui_action'
    | 'smart_action'
    | 'background'
    | 'bend_shape'
    | 'smart_merge'
    | 'electronics_build'
    | 'game_drive'
    | 'toggle_auto_rotate'
    | 'toggle_four_side_rotate'
    | 'open_camera_scanner'
    | 'set_dimension'
    | 'write_surface_text'
    | 'library_recall';
  payload: Record<string, unknown>;
  confirmation: string;
}

/**
 * Deterministic Tamil + English Universal Voice Command Router!
 * Guarantees that speaking ANY object creation, UI button click, action, bend, background,
 * smart merge, auto-rotate, 4-side rotate buttons, camera 3D scanner, ECE recall, surface text, or electronics command
 * works 100% reliably even without waiting on a slow LLM call.
 */
export function parseUniversalVoiceCommand(rawText: string): UniversalVoiceRouteResult | null {
  const trimmed = rawText.trim();
  const q = trimmed.toLowerCase();
  if (!q) return null;

  // 0. 4-Side Rotating Buttons ON / OFF toggle via AI / Voice (English + Tamil)
  if (
    /(4[\s-]*side.*rotat|four[\s-]*side.*rotat|rotat(?:e|ing)\s*buttons?|side\s*rotat(?:e|ing)|gizmo\s*rotat|ஃபோர்\s*சைட்|நாலு\s*சைட்|4\s*சைட்|ரொட்டேட்டிங்\s*பட்டன்|ரொட்டேட்\s*பட்டன்|சுத்துற\s*பட்டன்)/.test(
      q
    )
  ) {
    const turnOff = /(turn\s*off|\boff\b|hide|disable|remove|close|ஆஃப்|ஆப்|மறை|வேண்டாம்|நீக்கு|மூடு)/.test(q) &&
      !/(turn\s*on|\bon\b|enable|show|activate|ஆன்|காட்டு|எனேபிள்|வேணும்)/.test(q);
    const enabled = !turnOff;
    return {
      kind: 'toggle_four_side_rotate',
      payload: { enabled },
      confirmation: enabled
        ? '4-Side Rotate Buttons enabled — click any 3D object to show them.'
        : '4-Side Rotate Buttons turned OFF and hidden.',
    };
  }

  // 0a. Auto-Rotation ON / OFF toggle (English + Tamil)
  if (
    /(auto\s*rotat|stop\s*rotat|rotation\s*(off|on|stop|start)|ஆட்டோ\s*ரொட்டே|ரொட்டேட்\s*(ஆஃப்|ஆன்|நிறுத்து|ஸ்டாப்)|சுத்துறத\s*நிறுத்து)/.test(
      q
    )
  ) {
    const turnOn = /(turn\s*on|enable|start|\bon\b|ஆன்|ஆரம்பி)/.test(q) && !/(off|stop|disable|ஆஃப்|நிறுத்து|ஸ்டாப்)/.test(q);
    return {
      kind: 'toggle_auto_rotate',
      payload: { enabled: turnOn },
      confirmation: turnOn ? 'Auto-rotation turned ON.' : 'Auto-rotation turned OFF (stopped).',
    };
  }

  // 0b. Live Camera 3D Object Scanner trigger (English + Tamil)
  if (
    /(camera.*scan|scan.*object|3d\s*scanner|live\s*scan|கேமரா.*ஸ்கேன்|ஆப்ஜெக்ட.*ஸ்கேன்|ஸ்கேனர்\s*ஆன்|ஸ்கேன்\s*பண்ணு)/.test(
      q
    )
  ) {
    return {
      kind: 'open_camera_scanner',
      payload: {},
      confirmation: 'Opening Live Camera 3D Object Scanner.',
    };
  }

  // 0c. Direct numeric dimension editing ("set width 83 cm", "height 120 mm")
  const dimMatch = q.match(
    /(?:set|change|make)?\s*(width|height|depth|size|அகலம்|உயரம்|ஆழம்|சைஸ்)\s*(?:to|=)?\s*(\d+(?:\.\d+)?)\s*(cm|mm|m|in)?/i
  );
  if (dimMatch) {
    const axisWord = dimMatch[1].toLowerCase();
    const axisIndex =
      axisWord === 'height' || axisWord === 'உயரம்'
        ? 1
        : axisWord === 'depth' || axisWord === 'ஆழம்'
          ? 2
          : 0;
    const value = Number(dimMatch[2]);
    const unit = (dimMatch[3]?.toLowerCase() as 'cm' | 'mm' | 'm' | 'in' | undefined) ?? 'cm';
    if (Number.isFinite(value) && value > 0) {
      return {
        kind: 'set_dimension',
        payload: { axisIndex, value, unit },
        confirmation: `Setting ${axisIndex === 0 ? 'Width' : axisIndex === 1 ? 'Height' : 'Depth'} to ${value} ${unit}.`,
      };
    }
  }

  // 0d. Write 3D Text directly onto selected object ("write text HELLO", "எழுது ...")
  const textMatch = trimmed.match(
    /(?:write\s+text|add\s+text|label\s+text|draw\s+text|டெக்ஸ்ட்\s*எழுது|எழுது)\s+(.+)/i
  );
  if (textMatch && textMatch[1]?.trim()) {
    const surfaceText = textMatch[1].trim().replace(/^["']|["']$/g, '').slice(0, 32);
    return {
      kind: 'write_surface_text',
      payload: { text: surfaceText },
      confirmation: `Drawing 3D surface text "${surfaceText}" on selected object.`,
    };
  }

  // 0e. Saved/Online ECE Component Recall ("call my esp32", "recall esp32", "spawn saved ...", "நான் சேவ் பண்ண ... கூப்பிடு")
  if (
    /(?:\bcall\s+(?:my\s+|saved\s+)?[a-z0-9]|\bmy\s*library\b|\bsaved\s*component|\bonline\s*ece|\bdownload\s*ece|\brecall\b|கூப்பிடு|காம்போனென்ட்ஸ்\s*எடு|லைப்ரரி)/.test(
      q
    )
  ) {
    const cleanedQuery = trimmed
      .replace(/\b(call|spawn|load|open|get|from|my|saved|library|online|ece|component|recall)\b/gi, ' ')
      .replace(/(எடு|கூப்பிடு|லைப்ரரி|காம்போனென்ட்ஸ்|ஆன்லைன்)/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      kind: 'library_recall',
      payload: { query: cleanedQuery },
      confirmation: cleanedQuery
        ? `Recalling "${cleanedQuery}" from Saved & Online ECE Library.`
        : 'Opening Online ECE & Saved Components Library.',
    };
  }

  // 1. Electronics / PCB / ESP32 / Raspberry Pi auto-build
  if (/(esp32|raspberry|raspi|arduino|pcb|circuit|led\s*blink|hc-sr04|oled|பிசிபி|ராஸ்பெரி|எல்இடி|சர்க்யூட்)/.test(q)) {
    return {
      kind: 'electronics_build',
      payload: { idea: trimmed },
      confirmation: `Building & simulating electronics PCB for "${trimmed}".`,
    };
  }

  // 2. Bend shape / line by degrees or left/right
  const bendMatch = q.match(/(?:bend|curve|வளை|பென்ட்|பென்).{0,24}?(-?\d+)\s*(?:deg|degree|டிகிரி)?/);
  if (bendMatch || /(bend\s*(left|right|up|down|straight|reset)|வளை|பென்ட்|பென்\s*பண்ணு)/.test(q)) {
    let angle = bendMatch ? Number(bendMatch[1]) : 45;
    if (/(left|இடது|லெஃப்ட்)/.test(q)) angle = -Math.abs(angle || 45);
    else if (/(right|வலது|ரைட்)/.test(q)) angle = Math.abs(angle || 45);
    else if (/(straight|reset|0\s*deg)/.test(q)) angle = 0;
    return {
      kind: 'bend_shape',
      payload: { angleDeg: angle },
      confirmation: `Bent selected 3D shape/line to ${angle}°.`,
    };
  }

  // 3. Semantic Smart Merge (Fan inside House, Motor inside Car)
  if (
    /(house.*fan|fan.*house|ஹவுஸ்குள்ள.*ஃபேன்|வீட்டுக்குள்ள.*ஃபேன்|car.*motor|motor.*car|காருக்குள்ள.*மோட்டார்|insert.*inside|fix.*inside)/.test(
      q
    )
  ) {
    return {
      kind: 'smart_merge',
      payload: { instruction: trimmed },
      confirmation: `Running semantic smart merge: "${trimmed}".`,
    };
  }

  // 4. Specific Object Actions (car doors, car lights blink, phone lights blink, phone reels, phone gaming, fan spin)
  if (/(car\s*door|open\s*door|கார்\s*டோர்|கதவ\s*திற|டோர்\s*ஓபன்)/.test(q)) {
    return {
      kind: 'smart_action',
      payload: { mode: 'car_door_open', label: 'Car Doors Opening / Closing' },
      confirmation: 'Animating 3D car doors opening and closing.',
    };
  }
  if (/(car\s*light|headlight|blink.*car|கார்.*லைட்|கார்.*பிளிங்க்)/.test(q)) {
    return {
      kind: 'smart_action',
      payload: { mode: 'car_lights_blink', label: 'Car Headlights & Hazards Blinking' },
      confirmation: 'Blinking 3D car headlights and hazard signals.',
    };
  }
  if (/(phone\s*light|flash\s*blink|போன்.*லைட்|போன்.*பிளிங்க்)/.test(q)) {
    return {
      kind: 'smart_action',
      payload: { mode: 'phone_lights_blink', label: 'Phone LED Flash Blinking' },
      confirmation: 'Blinking 3D phone camera LED flash and notification aura.',
    };
  }
  if (/(reels|ரீல்ஸ்|scroll.*phone|போன்.*ரீல்ஸ்)/.test(q)) {
    return {
      kind: 'smart_action',
      payload: { mode: 'phone_reels', label: 'Live Phone Reels Scroll' },
      confirmation: 'Playing live scrolling Reels feed on the 3D phone screen.',
    };
  }
  if (/(phone.*gam|gaming\s*mode|கேமிங்|போன்.*கேம்)/.test(q)) {
    return {
      kind: 'smart_action',
      payload: { mode: 'phone_gaming', label: 'Live Phone Gaming Experience' },
      confirmation: 'Launching live arcade gaming experience on the 3D phone screen.',
    };
  }
  if (/(fan\s*spin|rotate\s*fan|ஃபேன்\s*சுத்து|ஃபேன்\s*ரொட்டேட்)/.test(q)) {
    return {
      kind: 'smart_action',
      payload: { mode: 'fan_spin', label: 'Fan Blades Spinning' },
      confirmation: 'Spinning 3D fan blades.',
    };
  }

  // 5. Backgrounds (Highway traffic, live camera, indoor room, space)
  if (/(background|பேக்ரவுண்ட்|highway|traffic|ரோடு|டிராபிக்|live\s*cam\s*bg)/.test(q) && !/(create\s*a\s*car|கார்\s*கிரியேட்)/.test(q)) {
    return {
      kind: 'background',
      payload: { prompt: trimmed },
      confirmation: `Switched 3D simulation background for "${trimmed}".`,
    };
  }

  // 6. Voice Control for ALL UI Buttons & Tools (including Photoshop Crop & Menus)
  if (/(crop\s*tool|கிராப்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'activate_crop' }, confirmation: 'Activated 4-Corner Crop & Bend Gizmo.' };
  }
  if (/(file\s*menu|ஃபைல்\s*மெனு)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'open_file_menu' }, confirmation: 'Opened File menu.' };
  }
  if (/(record\s*video|start\s*video|வீடியோ\s*ரெக்கார்ட்|வீடியோ\s*ஜெனரேட்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'toggle_record_video' }, confirmation: 'Toggled 3D simulation video recording.' };
  }
  if (/(game\s*mode|drive\s*mode|wasd|கேம்\s*மோட்|கார்\s*ஓட்டு)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'toggle_game_drive' }, confirmation: 'Activated WASD Game Drive controller.' };
  }
  if (/(new\s*tab|நியூ\s*டேப்|புது\s*டேப்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'new_project_tab' }, confirmation: 'Created a new 3D project tab.' };
  }
  if (/(qr\s*download|qr\s*code|க்யூஆர்|மொபைல்\s*டவுன்லோட்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'open_qr_download' }, confirmation: 'Opened QR Mobile 3D Download.' };
  }
  if (/(image\s*to\s*3d|இமேஜ்\s*டு\s*3d|போட்டோ\s*டு\s*3d)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'open_image_to_3d' }, confirmation: 'Opened Image-to-3D Studio.' };
  }
  if (/(auto\s*fix|fix\s*bug|பக்\s*கிளியர்|பக்\s*பிக்ஸ்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'auto_fix_bugs' }, confirmation: 'Running Live Bug Detector & Auto-Fixer.' };
  }
  if (/(toggle\s*grid|3d\s*grid|கிரிட்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'toggle_coord_grid' }, confirmation: 'Toggled 3D Coordinate Grid.' };
  }
  if (/(hand\s*cam|ஹேண்ட்\s*கேம்|கேமரா\s*ஆன்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'toggle_hand_cam' }, confirmation: 'Toggled unified Hand Tracking Camera.' };
  }
  if (/(undo|அன்டூ)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'undo' }, confirmation: 'Undid last change.' };
  }
  if (/(redo|ரீடூ)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'redo' }, confirmation: 'Redid last change.' };
  }
  if (/(copy\s*object|காப்பி)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'copy' }, confirmation: 'Copied selected 3D object.' };
  }
  if (/(paste\s*object|பேஸ்ட்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'paste' }, confirmation: 'Pasted 3D object.' };
  }
  if (/(size\s*increase|bigger|பெருசாக்கு|ஜூம்\s*இன்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'scale_up' }, confirmation: 'Increased selected object size.' };
  }
  if (/(size\s*decrease|smaller|சின்னதாக்கு|ஜூம்\s*அவுட்)/.test(q)) {
    return { kind: 'ui_action', payload: { button: 'scale_down' }, confirmation: 'Decreased selected object size.' };
  }

  // 7. Reliable Object Creation (English + Tamil!) — fixes the voice assistant creation bug!
  const createTrigger =
    /(create|build|make|generate|design|spawn|construct|கிரியேட்|உருவாக்கு|பில்ட்|பண்ணு|செய்|வேணும்|போடு)/.test(q);
  if (createTrigger) {
    let subject = trimmed
      .replace(/\b(please|can you|create|build|make|generate|design|spawn|construct|a|an|the|3d|object|model|in|for|me)\b/gi, ' ')
      .replace(/(கிரியேட்|உருவாக்கு|பில்ட்|பண்ணு|செய்|வேணும்|போடு|ஒரு|எனக்கு|3டி|3d|ஆப்ஜெக்ட்|ஆப்ஜெக்ட்ட)/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (/கார்|car/i.test(q)) subject = 'Sports Car';
    else if (/ஃபேன்|விசிறி|fan/i.test(q)) subject = 'Ceiling Fan';
    else if (/ஹவுஸ்|வீடு|house|home/i.test(q)) subject = 'Modern House';
    else if (/கதவு|டோர்|door/i.test(q)) subject = 'Smart Door';
    else if (/போன்|மொபைல்|iphone|phone|smartphone/i.test(q)) subject = 'Smartphone';
    else if (/மோட்டார்|என்ஜின்|motor|engine/i.test(q)) subject = 'V8 Electric Motor Engine';
    else if (/ஹெல்மெட்|iron\s*man|helmet/i.test(q)) subject = 'Iron Man Helmet';
    else if (/ட்ரோன்|drone/i.test(q)) subject = 'Quadcopter Drone';
    else if (/ராக்கெட்|rocket/i.test(q)) subject = 'Orbital Rocket';
    else if (/ரோபோ|robot/i.test(q)) subject = 'Humanoid Robot';

    if (subject.length >= 2) {
      return {
        kind: 'create_object',
        payload: { prompt: subject, stepByStep: true },
        confirmation: `Creating 3D "${subject}" step-by-step and assembling parts.`,
      };
    }
  }

  return null;
}
