import eceEsp32Img from '../assets/images/ece_esp32_devkit_1798103052503.jpg';
import eceRpi5Img from '../assets/images/ece_raspberry_pi5_1798103052054.jpg';
import eceArduinoImg from '../assets/images/ece_arduino_uno_1798103051948.jpg';
import eceStm32Img from '../assets/images/ece_stm32_bluepill_1798103180995.jpg';
import eceBreadboardImg from '../assets/images/ece_breadboard_wires_1798103052557.jpg';
import eceHcSr04Img from '../assets/images/ece_hc_sr04_ultrasonic_1798103076623.jpg';
import eceOledImg from '../assets/images/ece_oled_ssd1306_1798103078378.jpg';
import eceDht22Img from '../assets/images/ece_dht22_sensor_1798103078168.jpg';
import ecePirImg from '../assets/images/ece_pir_motion_1798103077301.jpg';
import eceMq2Img from '../assets/images/ece_mq2_gas_sensor_1798103075195.jpg';
import eceServoImg from '../assets/images/ece_servo_sg90_1798103077939.jpg';
import eceRelayImg from '../assets/images/ece_relay_5v_1798103153488.jpg';
import eceMotorFanImg from '../assets/images/ece_dc_motor_fan_1798103154398.jpg';
import eceSoilIrImg from '../assets/images/ece_soil_ir_sensor_1798103178871.jpg';
import pcbResistorImg from '../assets/images/pcb_resistor_color_1798103153490.jpg';
import pcbCapacitorImg from '../assets/images/pcb_electrolytic_cap_1798103152064.jpg';
import pcbMosfetImg from '../assets/images/pcb_mosfet_to220_1798103151568.jpg';
import pcbLedImg from '../assets/images/pcb_led_diode_1798103154947.jpg';
import pcbInductorImg from '../assets/images/pcb_inductor_coil_1798103180183.jpg';
import pcbUsbImg from '../assets/images/pcb_usb_connector_1798103180426.jpg';
import type { HardwareImageKey } from './megaStudioCatalogs';

export const ECE_REAL_IMAGE_MAP: Record<HardwareImageKey, string> = {
  esp32: eceEsp32Img,
  rpi5: eceRpi5Img,
  arduino: eceArduinoImg,
  stm32: eceStm32Img,
  breadboard: eceBreadboardImg,
  ultrasonic: eceHcSr04Img,
  oled: eceOledImg,
  dht: eceDht22Img,
  pir: ecePirImg,
  mq2: eceMq2Img,
  servo: eceServoImg,
  relay: eceRelayImg,
  motorFan: eceMotorFanImg,
  soil: eceSoilIrImg,
  resistor: pcbResistorImg,
  capacitor: pcbCapacitorImg,
  mosfet: pcbMosfetImg,
  led: pcbLedImg,
  inductor: pcbInductorImg,
  usb: pcbUsbImg,
};

export function resolveRealHardwareImageUrl(key?: HardwareImageKey): string | undefined {
  if (!key) return undefined;
  return ECE_REAL_IMAGE_MAP[key];
}
