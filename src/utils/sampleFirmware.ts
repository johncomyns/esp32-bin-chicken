/**
 * Sample Firmware Binaries and File Helpers
 */

export interface PresetFirmware {
  id: string;
  name: string;
  description: string;
  version: string;
  targetChip: 'ESP32' | 'ESP32-S3' | 'ESP32-C3';
  recommendedOffset: string;
  sizeKb: number;
  generateData: () => Uint8Array;
}

/**
 * Creates a valid ESP32 application image binary with official ESP header:
 * Byte 0: 0xE9 (ESP_IMAGE_HEADER_MAGIC)
 * Byte 1: Segment count (e.g. 3)
 * Byte 2: SPI interface mode (0x02 = DIO)
 * Byte 3: Flash size and freq (0x20 = 4MB, 40MHz)
 * Bytes 4-7: Entry point address (Little Endian, e.g. 0x40080690)
 */
function createSyntheticEspBinary(chip: string, name: string, version: string, sizeBytes: number): Uint8Array {
  const buffer = new Uint8Array(sizeBytes);

  // 1. ESP Header
  buffer[0] = 0xE9; // Magic
  buffer[1] = 0x03; // 3 segments
  buffer[2] = 0x02; // SPI Mode: DIO
  buffer[3] = 0x20; // 40MHz, 4MB Flash

  // Entry point 0x40080690
  buffer[4] = 0x90;
  buffer[5] = 0x06;
  buffer[6] = 0x08;
  buffer[7] = 0x40;

  // Segment 1 Header: Load address 0x3f400020, length
  const seg1Addr = 0x3f400020;
  buffer[8] = seg1Addr & 0xff;
  buffer[9] = (seg1Addr >> 8) & 0xff;
  buffer[10] = (seg1Addr >> 16) & 0xff;
  buffer[11] = (seg1Addr >> 24) & 0xff;

  const seg1Len = 1024;
  buffer[12] = seg1Len & 0xff;
  buffer[13] = (seg1Len >> 8) & 0xff;
  buffer[14] = (seg1Len >> 16) & 0xff;
  buffer[15] = (seg1Len >> 24) & 0xff;

  // Fill in readable identification string inside binary
  const banner = `[ESP-IDF FIRMWARE]: ${name} v${version} for ${chip} | Compiled for ESP32 Bootloader | Baud: 115200 | FreeRTOS Kernel v10.5.1`;
  const encoder = new TextEncoder();
  const bannerBytes = encoder.encode(banner);
  buffer.set(bannerBytes, 16);

  // Fill remaining space with realistic pseudo-code patterns
  for (let i = 16 + bannerBytes.length; i < sizeBytes; i++) {
    // Generate simulated RISC-V or Xtensa opcodes
    buffer[i] = (i * 37 + (i >> 4)) & 0xff;
  }

  // Final 16 bytes: simulated MD5 hash
  for (let j = 0; j < 16; j++) {
    buffer[sizeBytes - 16 + j] = (j * 17 + 0x5a) & 0xff;
  }

  return buffer;
}

export const PRESET_FIRMWARES: PresetFirmware[] = [
  {
    id: 'micropython_v123',
    name: 'MicroPython v1.23.0',
    description: 'Full Python 3 interactive REPL with WiFi, BLE, and GPIO libraries',
    version: '1.23.0',
    targetChip: 'ESP32',
    recommendedOffset: '0x1000',
    sizeKb: 1450,
    generateData: () => createSyntheticEspBinary('ESP32', 'MicroPython', '1.23.0', 1450 * 1024),
  },
  {
    id: 'esp32_blink_ble',
    name: 'ESP32 Blink & BLE UART Console',
    description: 'Nordic UART Service (NUS) serial bridge + GPIO status heartbeat',
    version: '2.1.0',
    targetChip: 'ESP32',
    recommendedOffset: '0x10000',
    sizeKb: 680,
    generateData: () => createSyntheticEspBinary('ESP32', 'BlinkBLE_NUS', '2.1.0', 680 * 1024),
  },
  {
    id: 'wled_v014',
    name: 'WLED v0.14.4 (Addressable LED / WS2812)',
    description: 'Fast, feature-rich implementation of an ESP32 web server for NeoPixels',
    version: '0.14.4',
    targetChip: 'ESP32',
    recommendedOffset: '0x0',
    sizeKb: 1820,
    generateData: () => createSyntheticEspBinary('ESP32', 'WLED_Controller', '0.14.4', 1820 * 1024),
  },
  {
    id: 'espidf_sensor_shell',
    name: 'ESP-IDF v5.2 Smart Sensor Shell',
    description: 'FreeRTOS telemetry node with ADC voltage monitor & AT command parser',
    version: '5.2.1',
    targetChip: 'ESP32-S3',
    recommendedOffset: '0x10000',
    sizeKb: 920,
    generateData: () => createSyntheticEspBinary('ESP32-S3', 'Sensor_FreeRTOS', '5.2.1', 920 * 1024),
  },
];

/**
 * Format bytes to readable KB/MB
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Calculate simple MD5-like or hex hash for progress verification display
 */
export function calculateSimpleChecksum(data: Uint8Array): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < Math.min(data.length, 65536); i++) {
    hash ^= data[i];
    hash = (hash * 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0').toUpperCase();
}
