/**
 * Web Hardware API Type Definitions (Web Serial & Web Bluetooth)
 */

export interface SerialPortFilter {
  usbVendorId?: number;
  usbProductId?: number;
}

export interface SerialOptions {
  baudRate: number;
  dataBits?: 7 | 8;
  stopBits?: 1 | 2;
  parity?: 'none' | 'even' | 'odd';
  bufferSize?: number;
  flowControl?: 'none' | 'hardware';
}

export interface SerialSignals {
  dataTerminalReady?: boolean;
  requestToSend?: boolean;
  break?: boolean;
}

export interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
}

export interface WebSerialPort {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  open(options: SerialOptions): Promise<void>;
  close(): Promise<void>;
  getInfo(): SerialPortInfo;
  setSignals(signals: SerialSignals): Promise<void>;
  forget?(): Promise<void>;
}

export interface WebSerial {
  requestPort(options?: { filters?: SerialPortFilter[] }): Promise<WebSerialPort>;
  getPorts(): Promise<WebSerialPort[]>;
}

// Web Bluetooth types
export interface BluetoothRequestDeviceFilter {
  services?: (string | number)[];
  name?: string;
  namePrefix?: string;
}

export interface BluetoothRequestDeviceOptions {
  filters?: BluetoothRequestDeviceFilter[];
  optionalServices?: (string | number)[];
  acceptAllDevices?: boolean;
}

export interface WebBluetoothRemoteGATTCharacteristic {
  uuid: string;
  value?: DataView;
  readValue(): Promise<DataView>;
  writeValue(value: BufferSource): Promise<void>;
  writeValueWithResponse?(value: BufferSource): Promise<void>;
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  startNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
  stopNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
  addEventListener(type: string, listener: (this: WebBluetoothRemoteGATTCharacteristic, ev: Event) => any): void;
  removeEventListener(type: string, listener: (this: WebBluetoothRemoteGATTCharacteristic, ev: Event) => any): void;
}

export interface WebBluetoothRemoteGATTService {
  uuid: string;
  isPrimary: boolean;
  getCharacteristic(characteristic: string | number): Promise<WebBluetoothRemoteGATTCharacteristic>;
  getCharacteristics(characteristic?: string | number): Promise<WebBluetoothRemoteGATTCharacteristic[]>;
}

export interface WebBluetoothRemoteGATTServer {
  device: WebBluetoothDevice;
  connected: boolean;
  connect(): Promise<WebBluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryService(service: string | number): Promise<WebBluetoothRemoteGATTService>;
  getPrimaryServices(service?: string | number): Promise<WebBluetoothRemoteGATTService[]>;
}

export interface WebBluetoothDevice {
  id: string;
  name?: string;
  gatt?: WebBluetoothRemoteGATTServer;
  addEventListener(type: string, listener: (this: WebBluetoothDevice, ev: Event) => any): void;
  removeEventListener(type: string, listener: (this: WebBluetoothDevice, ev: Event) => any): void;
}

export interface WebBluetooth {
  requestDevice(options: BluetoothRequestDeviceOptions): Promise<WebBluetoothDevice>;
  getAvailability?(): Promise<boolean>;
}

declare global {
  interface Navigator {
    serial?: WebSerial;
    bluetooth?: WebBluetooth;
  }
}
