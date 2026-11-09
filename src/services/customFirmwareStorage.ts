/**
 * Custom Firmware Storage & Profile Manager
 * Persists user-defined firmware profiles in browser localStorage
 */

import { CustomFirmwareEntry, EspChipFamily } from '../types/esp32';

const STORAGE_KEY = 'bin_chicken_custom_firmware_v1';

export const INITIAL_CUSTOM_FIRMWARES: CustomFirmwareEntry[] = [
  {
    id: 'custom-iot-telemetry-v1',
    name: 'Custom Environmental IoT Node',
    description: 'BME280 temperature, humidity, pressure monitor streaming over BLE and MQTT',
    version: '1.4.2',
    targetChip: 'ESP32',
    offsetHex: '0x10000',
    fileName: 'env_sensor_esp32_v1.4.bin',
    fileSize: 840 * 1024,
    data: null,
    repoUrl: 'https://github.com/espressif/esp-idf/tree/master/examples/protocols/mqtt',
    author: 'Self-Hosted / Lab Project',
    logoUrl: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/leaf.svg',
    createdAt: '2026-03-01',
    updatedAt: '2026-03-01',
  },
  {
    id: 'custom-canbus-logger-v2',
    name: 'CAN-Bus Telemetry Logger & Sniffer',
    description: 'TWAI/CAN peripheral packet sniffer logging OB-II PIDs to SD card and Serial',
    version: '2.0.1',
    targetChip: 'ESP32-S3',
    offsetHex: '0x10000',
    fileName: 'can_sniffer_s3.bin',
    fileSize: 720 * 1024,
    data: null,
    repoUrl: 'https://github.com/espressif/esp-idf/tree/master/examples/peripherals/twai',
    author: 'Telemetry Team',
    logoUrl: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/gauge.svg',
    createdAt: '2026-02-15',
    updatedAt: '2026-02-15',
  },
];

export function loadCustomFirmwares(): CustomFirmwareEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveCustomFirmwares(INITIAL_CUSTOM_FIRMWARES);
      return INITIAL_CUSTOM_FIRMWARES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_CUSTOM_FIRMWARES;
  } catch (err) {
    console.warn('Failed to parse custom firmwares from localStorage:', err);
    return INITIAL_CUSTOM_FIRMWARES;
  }
}

export function saveCustomFirmwares(entries: CustomFirmwareEntry[]): void {
  try {
    // Avoid saving massive Uint8Array binaries into localStorage directly to respect 5MB quota
    const sanitized = entries.map(item => ({
      ...item,
      data: null, // Binary buffers are loaded in-memory per session
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.warn('Failed to save custom firmwares to localStorage:', err);
  }
}

export function addCustomFirmware(entry: Omit<CustomFirmwareEntry, 'id' | 'createdAt' | 'updatedAt'>): CustomFirmwareEntry {
  const current = loadCustomFirmwares();
  const now = new Date().toISOString().split('T')[0];
  const newEntry: CustomFirmwareEntry = {
    ...entry,
    id: `custom-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  };
  const updated = [newEntry, ...current];
  saveCustomFirmwares(updated);
  return newEntry;
}

export function updateCustomFirmware(id: string, updates: Partial<CustomFirmwareEntry>): CustomFirmwareEntry[] {
  const current = loadCustomFirmwares();
  const now = new Date().toISOString().split('T')[0];
  const updated = current.map(item =>
    item.id === id ? { ...item, ...updates, updatedAt: now } : item
  );
  saveCustomFirmwares(updated);
  return updated;
}

export function deleteCustomFirmware(id: string): CustomFirmwareEntry[] {
  const current = loadCustomFirmwares();
  const updated = current.filter(item => item.id !== id);
  saveCustomFirmwares(updated);
  return updated;
}
