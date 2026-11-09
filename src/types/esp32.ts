/**
 * ESP32 Data Types and Configurations
 */

export type EspChipFamily = 'ESP32' | 'ESP32-S2' | 'ESP32-S3' | 'ESP32-C3' | 'ESP32-C6' | 'ESP8266';

export type ConnectionMode = 'usb-serial' | 'ble' | 'virtual' | 'disconnected';

export interface EspChipInfo {
  family: EspChipFamily;
  model: string;
  revision: number;
  macAddress: string;
  flashSizeMb: number;
  cpuFreqMhz: number;
  crystalFreqMhz: number;
  features: string[];
  voltage?: number;
  freeHeapKb?: number;
}

export interface TerminalEntry {
  id: string;
  timestamp: string;
  type: 'rx' | 'tx' | 'system' | 'error' | 'warning' | 'info';
  content: string;
}

export interface FlashPartition {
  id: string;
  name: string;
  offsetHex: string; // e.g. "0x1000", "0x8000", "0x10000"
  offset: number;
  fileName: string;
  fileSize: number;
  data: Uint8Array | null;
  enabled: boolean;
  status: 'idle' | 'flashing' | 'done' | 'error';
  progress: number;
}

export interface FlashOptions {
  baudRate: number;
  chipFamily: EspChipFamily;
  eraseAllFlash: boolean;
  flashMode: 'dio' | 'qio' | 'dout' | 'qout';
  flashFreq: '40m' | '80m';
  resetAfterFlash: boolean;
}

export interface FlashProgressState {
  isFlashing: boolean;
  phase: 'idle' | 'syncing' | 'handshake' | 'erasing' | 'writing' | 'verifying' | 'finishing' | 'done' | 'failed';
  currentPartitionIndex: number;
  totalPartitions: number;
  currentPartitionName: string;
  overallPercent: number;
  bytesWritten: number;
  totalBytes: number;
  writeSpeedKbps: number;
  elapsedSeconds: number;
  errorMessage?: string;
  logLines: string[];
}

export interface BleDiscoveredDevice {
  id: string;
  name: string;
  rssi?: number;
  paired: boolean;
  serviceUuids: string[];
  deviceObj?: any;
}

export interface WifiNetworkScanResult {
  ssid: string;
  rssi: number;
  channel: number;
  authMode: 'OPEN' | 'WEP' | 'WPA_PSK' | 'WPA2_PSK' | 'WPA_WPA2_PSK' | 'WPA3_PSK';
}

export interface GpioPinState {
  pin: number;
  name: string;
  mode: 'OUTPUT' | 'INPUT' | 'ADC' | 'PWM';
  value: number; // 0 or 1 for digital, 0-4095 for ADC
  isInternalLed?: boolean;
}

export interface OfficialFirmwareRelease {
  id: string;
  name: string;
  framework: 'MicroPython' | 'ESP-IDF' | 'WLED' | 'Other';
  version: string;
  releaseDate: string;
  targetChips: string[];
  recommendedOffset: string;
  summary: string;
  highlights: string[];
  downloadUrl: string;
  releasePageUrl: string;
  isLatestStable: boolean;
  groundingSources: { title: string; url: string }[];
  logoUrl?: string;
}

export interface CustomFirmwareEntry {
  id: string;
  name: string;
  description: string;
  version: string;
  targetChip: EspChipFamily;
  offsetHex: string;
  fileName: string;
  fileSize: number;
  data: Uint8Array | null;
  repoUrl?: string;
  author?: string;
  logoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

