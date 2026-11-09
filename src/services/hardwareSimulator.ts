/**
 * ESP32 Hardware Simulator
 * Simulates FreeRTOS kernel output, AT command interpreter, ROM bootloader, and GPIO peripheral states
 */

import { EspChipFamily, EspChipInfo, GpioPinState, WifiNetworkScanResult } from '../types/esp32';

export class HardwareSimulator {
  private isRunning = false;
  private onDataCallback: ((chunk: string) => void) | null = null;
  private onGpioChangeCallback: ((pins: GpioPinState[]) => void) | null = null;
  private chipFamily: EspChipFamily = 'ESP32';
  private macAddress = '30:AE:A4:8F:2B:64';
  private freeHeap = 294812;
  private isWifiConnected = false;
  private connectedSsid = '';
  private assignedIp = '0.0.0.0';
  private telemetryTimer: any = null;

  public pins: GpioPinState[] = [
    { pin: 2, name: 'GPIO 2 (LED)', mode: 'OUTPUT', value: 0, isInternalLed: true },
    { pin: 4, name: 'GPIO 4 (Relay)', mode: 'OUTPUT', value: 0 },
    { pin: 18, name: 'GPIO 18 (SCK)', mode: 'OUTPUT', value: 0 },
    { pin: 19, name: 'GPIO 19 (MISO)', mode: 'INPUT', value: 1 },
    { pin: 21, name: 'GPIO 21 (SDA)', mode: 'OUTPUT', value: 1 },
    { pin: 22, name: 'GPIO 22 (SCL)', mode: 'OUTPUT', value: 1 },
    { pin: 34, name: 'GPIO 34 (ADC1_CH6)', mode: 'ADC', value: 1840 },
    { pin: 35, name: 'GPIO 35 (ADC1_CH7)', mode: 'ADC', value: 2450 },
  ];

  constructor(family: EspChipFamily = 'ESP32') {
    this.chipFamily = family;
  }

  public setCallbacks(
    onData: (chunk: string) => void,
    onGpioChange?: (pins: GpioPinState[]) => void
  ) {
    this.onDataCallback = onData;
    this.onGpioChangeCallback = onGpioChange || null;
  }

  public getChipInfo(): EspChipInfo {
    return {
      family: this.chipFamily,
      model: `${this.chipFamily}-WROOM-32E (Revision 3.1)`,
      revision: 3.1,
      macAddress: this.macAddress,
      flashSizeMb: 4,
      cpuFreqMhz: 240,
      crystalFreqMhz: 40,
      features: ['WiFi 802.11 b/g/n', 'Bluetooth v4.2 BR/EDR and BLE', 'Dual-Core Xtensa LX6', 'Hardware AES/SHA', 'Embedded Flash 4MB'],
      voltage: 3.31,
      freeHeapKb: Math.round(this.freeHeap / 1024),
    };
  }

  public start() {
    this.isRunning = true;
    this.sendBootSequence();

    // Fast ADC fluctuation timer for real-time Gauge charts (every 1.2s)
    this.adcTimer = setInterval(() => {
      if (!this.isRunning) return;
      this.simulateAdcFluctuations();
    }, 1200);

    // Periodic FreeRTOS heartbeat telemetry logs (every ~20s)
    this.telemetryTimer = setInterval(() => {
      if (!this.isRunning) return;
      this.simulatePeriodicHeartbeat();
    }, 20000);
  }

  private adcTimer: any = null;

  private simulateAdcFluctuations() {
    const pin34 = this.pins.find(p => p.pin === 34);
    const pin35 = this.pins.find(p => p.pin === 35);

    if (pin34) {
      // Fluctuate around 1800 - 2400 (e.g. Light / LDR sensor)
      const delta34 = Math.floor((Math.random() - 0.48) * 120);
      pin34.value = Math.max(300, Math.min(3900, pin34.value + delta34));
    }

    if (pin35) {
      // Fluctuate around 2200 - 3100 (e.g. Potentiometer / Temp sensor)
      const delta35 = Math.floor((Math.random() - 0.5) * 160);
      pin35.value = Math.max(200, Math.min(4000, pin35.value + delta35));
    }

    if (this.onGpioChangeCallback) {
      this.onGpioChangeCallback([...this.pins]);
    }
  }

  public stop() {
    this.isRunning = false;
    if (this.telemetryTimer) {
      clearInterval(this.telemetryTimer);
      this.telemetryTimer = null;
    }
    if (this.adcTimer) {
      clearInterval(this.adcTimer);
      this.adcTimer = null;
    }
  }

  public reset(intoBootloader: boolean = false) {
    if (intoBootloader) {
      this.emitLine('\r\n\x1b[0;33mrst:0x1 (POWERON_RESET),boot:0x3 (DOWNLOAD_BOOT(UART0/UART1/SDIO_REI_REO_V2))\x1b[0m');
      this.emitLine('\x1b[0;32mwaiting for download protocol sync...\x1b[0m');
    } else {
      this.emitLine('\r\n\x1b[0;36m[ESP-RESET] Hardware reset line asserted (EN=LOW -> EN=HIGH)\x1b[0m');
      setTimeout(() => {
        this.sendBootSequence();
      }, 300);
    }
  }

  private emit(text: string) {
    if (this.onDataCallback) {
      this.onDataCallback(text);
    }
  }

  private emitLine(text: string) {
    this.emit(text + '\r\n');
  }

  private sendBootSequence() {
    this.emitLine('\r\n\x1b[0m' + 'ets Jul 29 2019 12:21:46');
    this.emitLine('rst:0x1 (POWERON_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)');
    this.emitLine('configsip: 0, SPIWP:0xee');
    this.emitLine('clk_drv:0x00,q_drv:0x00,d_drv:0x00,cs0_drv:0x00,hd_drv:0x00,wp_drv:0x00');
    this.emitLine('mode:DIO, clock div:2');
    this.emitLine('load:0x3fff0030,len:1184');
    this.emitLine('ho 0 tail 12 room 4');
    this.emitLine('load:0x40078000,len:13860');
    this.emitLine('entry 0x40080690');
    this.emitLine('\x1b[0;32mI (31) boot: ESP-IDF v5.2.1 2nd stage bootloader\x1b[0m');
    this.emitLine(`\x1b[0;32mI (35) boot: chip revision: v3.1 (${this.chipFamily})\x1b[0m`);
    this.emitLine('\x1b[0;32mI (39) boot.esp32: SPI Speed      : 40MHz\x1b[0m');
    this.emitLine('\x1b[0;32mI (44) boot.esp32: SPI Mode       : DIO\x1b[0m');
    this.emitLine('\x1b[0;32mI (48) boot.esp32: SPI Flash Size : 4MB\x1b[0m');
    this.emitLine('\x1b[0;32mI (52) boot: Partition Table:\x1b[0m');
    this.emitLine('I (56) boot: ## Label            Usage          Type ST Sub Offset   Length');
    this.emitLine('I (63) boot:  0 nvs              WiFi data        01 02 00009000 00006000');
    this.emitLine('I (71) boot:  1 otadata          OTA data         01 00 0000e000 00002000');
    this.emitLine('I (78) boot:  2 app0             OTA app          00 10 00010000 00140000');
    this.emitLine('I (86) boot: End of partition table');
    this.emitLine('\x1b[0;32mI (92) cpu_start: Dual-Core Xtensa LX6 CPU initialized @ 240 MHz\x1b[0m');
    this.emitLine('\x1b[0;32mI (105) ble_prph: BLE initialized, advertising as "ESP32_SmartNode_A48F"\x1b[0m');
    this.emitLine('\x1b[0;32mI (110) ble_prph: GATT Nordic UART Service (NUS) active on UUID 6e400001\x1b[0m');
    this.emitLine(`\x1b[0;32mI (118) main: Ready. MAC: ${this.macAddress} | Free Heap: ${this.freeHeap} bytes\x1b[0m`);
    this.emitLine('\x1b[0;36mType "help" to view available diagnostic commands.\x1b[0m');
    this.emit('esp32> ');
  }

  private simulatePeriodicHeartbeat() {
    // Random ADC fluctuation
    const adcPin = this.pins.find(p => p.pin === 34);
    if (adcPin) {
      adcPin.value = Math.max(500, Math.min(3800, adcPin.value + Math.floor((Math.random() - 0.5) * 80)));
      if (this.onGpioChangeCallback) {
        this.onGpioChangeCallback([...this.pins]);
      }
    }

    const uptime = Math.floor(performance.now() / 1000);
    this.emitLine(`\r\n\x1b[0;34mI (${uptime * 1000}) telemetry: Heap=${this.freeHeap - Math.floor(Math.random() * 2000)}B, ADC1_CH6=${adcPin ? adcPin.value : 1800} (${((adcPin ? adcPin.value : 1800) * 3.3 / 4095).toFixed(2)}V), WiFi=${this.isWifiConnected ? 'ONLINE (' + this.assignedIp + ')' : 'OFFLINE'}\x1b[0m`);
    this.emit('esp32> ');
  }

  /**
   * Process incoming command from terminal input
   */
  public handleInput(rawCommand: string) {
    const cmd = rawCommand.trim();
    if (!cmd) {
      this.emit('esp32> ');
      return;
    }

    const parts = cmd.split(' ');
    const op = parts[0].toLowerCase();

    switch (op) {
      case 'help':
        this.emitLine('--------------------------------------------------');
        this.emitLine('ESP32 Diagnostic & Management Console Commands:');
        this.emitLine('  help                      - Show this command reference');
        this.emitLine('  sysinfo                   - View chip revision, memory & flash specs');
        this.emitLine('  version                   - Display firmware version');
        this.emitLine('  heap                      - Print free heap and FreeRTOS task stats');
        this.emitLine('  wifi scan                 - Scan nearby 2.4GHz WiFi Access Points');
        this.emitLine('  wifi status               - Check current WiFi connection and IP');
        this.emitLine('  wifi connect <ssid> <pwd> - Associate with a WiFi Access Point');
        this.emitLine('  wifi disconnect           - Terminate WiFi association');
        this.emitLine('  gpio status               - Print states of GPIO 2, 4, 18, 19, 21, 22, 34');
        this.emitLine('  gpio write <pin> <0|1>    - Set digital GPIO output level');
        this.emitLine('  gpio read <pin>           - Read digital level or ADC analog value');
        this.emitLine('  restart / reboot          - Reset ESP32 microcontroller');
        this.emitLine('  crash                     - Simulate Guru Meditation Error (dump backtrace)');
        this.emitLine('  ble info                  - Display active BLE GATT services & UUIDs');
        this.emitLine('--------------------------------------------------');
        break;

      case 'sysinfo':
        this.emitLine('----------------- ESP32 HARDWARE INFO -----------------');
        this.emitLine(`Chip Model        : ${this.chipFamily}-WROOM-32E (Revision 3.1)`);
        this.emitLine(`CPU Cores         : Dual-Core Xtensa 32-bit LX6 @ 240MHz`);
        this.emitLine(`Base MAC Address  : ${this.macAddress}`);
        this.emitLine(`SPI Flash Memory  : 4096 KB (4 MB) DIO @ 40MHz`);
        this.emitLine(`Crystal Freq      : 40 MHz`);
        this.emitLine(`Supply Voltage    : 3.31 V (regulated from 5V USB VBUS)`);
        this.emitLine(`Free Heap         : ${this.freeHeap} bytes (${Math.round(this.freeHeap / 1024)} KB)`);
        this.emitLine(`WiFi Status       : ${this.isWifiConnected ? `Connected to "${this.connectedSsid}" [${this.assignedIp}]` : 'Disconnected / Standby'}`);
        this.emitLine(`Bluetooth LE      : Active (Nordic UART Service & Provisioning)`);
        this.emitLine('-------------------------------------------------------');
        break;

      case 'version':
        this.emitLine('\x1b[0;32mESP-IDF v5.2.1-git-release | Build target: esp32 | Toolchain: xtensa-esp32-elf-13.2.0\x1b[0m');
        this.emitLine('App Version: 2.4.0-android-flasher-ready');
        break;

      case 'heap':
        this.emitLine(`\x1b[0;32mTotal free heap: ${this.freeHeap} bytes\x1b[0m`);
        this.emitLine(`Minimum free heap ever: ${this.freeHeap - 12400} bytes`);
        this.emitLine(`Largest allocatable block: ${this.freeHeap - 8200} bytes`);
        this.emitLine('FreeRTOS Tasks:');
        this.emitLine('  Task          State  Prio  StackLeft  TaskNum');
        this.emitLine('  main          R      1     2480       1');
        this.emitLine('  ble_prph      B      5     3120       2');
        this.emitLine('  wifi_task     B      3     2890       3');
        this.emitLine('  IDLE0         R      0     1024       4');
        this.emitLine('  IDLE1         R      0     1024       5');
        break;

      case 'wifi':
        if (parts[1] === 'scan') {
          this.emitLine('\x1b[0;33mI (wifi): Initiating 2.4GHz RF channel scan (channels 1-13)...\x1b[0m');
          setTimeout(() => {
            this.emitLine('\x1b[0;32mI (wifi): Scan completed. Found 5 Access Points:\x1b[0m');
            this.emitLine('  #  SSID                    RSSI    Channel  AuthMode');
            this.emitLine('  1  Office_Lab_IoT          -48dBm  CH 6     WPA2_PSK');
            this.emitLine('  2  Android_Hotspot_5G      -54dBm  CH 1     WPA2_WPA3');
            this.emitLine('  3  Makerspace_WiFi         -67dBm  CH 11    WPA2_PSK');
            this.emitLine('  4  SmartHome_Gateway       -72dBm  CH 3     WPA2_PSK');
            this.emitLine('  5  Public_Guest_Network    -81dBm  CH 9     OPEN');
            this.emit('esp32> ');
          }, 600);
          return;
        } else if (parts[1] === 'connect') {
          const ssid = parts[2] || 'Office_Lab_IoT';
          const pwd = parts[3] || 'password';
          this.emitLine(`\x1b[0;33mI (wifi): Connecting to AP "${ssid}" with WPA2-PSK...\x1b[0m`);
          setTimeout(() => {
            this.emitLine('\x1b[0;32mI (wifi): Association successful (BSSID: 84:d8:1b:2a:5f:e0)\x1b[0m');
            this.emitLine('\x1b[0;32mI (esp_netif): DHCP client started on interface st1\x1b[0m');
            setTimeout(() => {
              this.isWifiConnected = true;
              this.connectedSsid = ssid;
              this.assignedIp = '192.168.1.142';
              this.emitLine(`\x1b[0;32mI (esp_netif): Assigned IP: ${this.assignedIp} | Gateway: 192.168.1.1 | DNS: 1.1.1.1\x1b[0m`);
              this.emit('esp32> ');
            }, 500);
          }, 700);
          return;
        } else if (parts[1] === 'disconnect') {
          this.isWifiConnected = false;
          this.connectedSsid = '';
          this.assignedIp = '0.0.0.0';
          this.emitLine('\x1b[0;33mI (wifi): Disconnected from AP\x1b[0m');
        } else {
          this.emitLine(`WiFi Status: ${this.isWifiConnected ? `Connected to "${this.connectedSsid}" (IP: ${this.assignedIp})` : 'Disconnected'}`);
        }
        break;

      case 'gpio':
        if (parts[1] === 'status') {
          this.emitLine('GPIO Peripheral Map:');
          this.pins.forEach(p => {
            this.emitLine(`  GPIO ${p.pin.toString().padEnd(2)} [${p.name}]: Mode=${p.mode}, Val=${p.value}`);
          });
        } else if (parts[1] === 'write') {
          const pinNum = parseInt(parts[2], 10);
          const val = parseInt(parts[3], 10) > 0 ? 1 : 0;
          const pin = this.pins.find(p => p.pin === pinNum);
          if (pin) {
            pin.value = val;
            this.emitLine(`\x1b[0;32mGPIO ${pinNum} set to ${val} (${val === 1 ? 'HIGH' : 'LOW'})\x1b[0m`);
            if (this.onGpioChangeCallback) {
              this.onGpioChangeCallback([...this.pins]);
            }
          } else {
            this.emitLine(`\x1b[0;31mError: GPIO ${parts[2]} not configured\x1b[0m`);
          }
        } else if (parts[1] === 'read') {
          const pinNum = parseInt(parts[2], 10);
          const pin = this.pins.find(p => p.pin === pinNum);
          if (pin) {
            if (pin.mode === 'ADC') {
              this.emitLine(`GPIO ${pinNum} (ADC): ${pin.value} raw counts (${(pin.value * 3.3 / 4095).toFixed(3)} V)`);
            } else {
              this.emitLine(`GPIO ${pinNum}: ${pin.value} (${pin.value === 1 ? 'HIGH' : 'LOW'})`);
            }
          } else {
            this.emitLine(`\x1b[0;31mError: GPIO ${parts[2]} not in pin map\x1b[0m`);
          }
        } else {
          this.emitLine('Usage: gpio status | gpio write <pin> <0|1> | gpio read <pin>');
        }
        break;

      case 'ble':
        this.emitLine('BLE Profile: Nordic UART Service (NUS) & WiFi Provisioning');
        this.emitLine('  Advertising Name : ESP32_SmartNode_A48F');
        this.emitLine('  NUS Service UUID : 6e400001-b5a3-f393-e0a9-e50e24dcca9e');
        this.emitLine('  TX Characteristic: 6e400002-b5a3-f393-e0a9-e50e24dcca9e (Write)');
        this.emitLine('  RX Characteristic: 6e400003-b5a3-f393-e0a9-e50e24dcca9e (Notify)');
        this.emitLine('  WiFi Prov UUID   : 0000ffff-0000-1000-8000-00805f9b34fb');
        break;

      case 'restart':
      case 'reboot':
        this.reset(false);
        return;

      case 'crash':
        // Generate an authentic ESP-IDF Guru Meditation Error backtrace
        this.emitLine('\r\n\x1b[0;31mGuru Meditation Error: Core  0 panic\'ed (LoadProhibited). Exception was unhandled.\x1b[0m');
        this.emitLine('Core 0 register dump:');
        this.emitLine('PC      : 0x400d281a  PS      : 0x00060830  A0      : 0x800d2948  A1      : 0x3ffb6170');
        this.emitLine('A2      : 0x00000000  A3      : 0x3ffb2064  A4      : 0x00000001  A5      : 0x3ffb6194');
        this.emitLine('A6      : 0x00000000  A7      : 0x00000000  A8      : 0x800d2812  A9      : 0x3ffb6150');
        this.emitLine('A10     : 0x00000000  A11     : 0x3ffb6194  A12     : 0x0000000a  A13     : 0x00000001');
        this.emitLine('SAR     : 0x00000010  EXCCAUSE: 0x0000001c  EXCVADDR: 0x00000000  LBEG    : 0x400014fd');
        this.emitLine('LEND    : 0x4000150d  LCOUNT  : 0xffffffff');
        this.emitLine('\r\n\x1b[0;33mBacktrace: 0x400d281a:0x3ffb6170 0x400d2945:0x3ffb6190 0x40089855:0x3ffb61b0\x1b[0m');
        this.emitLine('\x1b[0;31mELF file SHA256: e8c68c48a735e5d3\x1b[0m');
        this.emitLine('\x1b[0;33mRebooting in 3 seconds...\x1b[0m');
        setTimeout(() => {
          this.reset(false);
        }, 3000);
        return;

      default:
        this.emitLine(`\x1b[0;31mUnknown command: "${cmd}". Type "help" for command list.\x1b[0m`);
        break;
    }

    this.emit('esp32> ');
  }

  /**
   * Simulates the exact ESP Flasher protocol execution (Sync, Chip ID, Erase, Flash Blocks, Verify)
   */
  public async simulateFlasherProgress(
    partitions: { name: string; offset: number; size: number }[],
    options: { eraseAll: boolean; baudRate: number },
    onProgress: (state: {
      phase: string;
      overallPercent: number;
      bytesWritten: number;
      totalBytes: number;
      speedKbps: number;
      log: string;
    }) => void
  ): Promise<boolean> {
    const totalBytes = partitions.reduce((acc, p) => acc + p.size, 0);
    let bytesWritten = 0;
    const startTime = Date.now();

    // 1. DTR/RTS Reset into Bootloader
    onProgress({
      phase: 'syncing',
      overallPercent: 2,
      bytesWritten: 0,
      totalBytes,
      speedKbps: 0,
      log: 'Asserting DTR=false RTS=true (Pulling EN low, IO0 low)...',
    });
    await new Promise(r => setTimeout(r, 350));

    // 2. Sync Handshake
    onProgress({
      phase: 'syncing',
      overallPercent: 5,
      bytesWritten: 0,
      totalBytes,
      speedKbps: 0,
      log: 'Sending ESP_SYNC (0x08) packet sequence...',
    });
    await new Promise(r => setTimeout(r, 400));

    onProgress({
      phase: 'handshake',
      overallPercent: 10,
      bytesWritten: 0,
      totalBytes,
      speedKbps: 0,
      log: `Synchronized! Chip detected: ${this.chipFamily} (revision v3.1), MAC: ${this.macAddress}`,
    });
    await new Promise(r => setTimeout(r, 300));

    // 3. Negotiate Baudrate
    if (options.baudRate > 115200) {
      onProgress({
        phase: 'handshake',
        overallPercent: 12,
        bytesWritten: 0,
        totalBytes,
        speedKbps: 0,
        log: `Switching serial baud rate from 115200 to ${options.baudRate} bps...`,
      });
      await new Promise(r => setTimeout(r, 200));
    }

    // 4. Erase
    if (options.eraseAll) {
      onProgress({
        phase: 'erasing',
        overallPercent: 15,
        bytesWritten: 0,
        totalBytes,
        speedKbps: 0,
        log: 'Erasing entire SPI flash memory chip (4MB)...',
      });
      await new Promise(r => setTimeout(r, 1200));
    }

    // 5. Flash partitions
    for (let pIdx = 0; pIdx < partitions.length; pIdx++) {
      const part = partitions[pIdx];
      const partOffsetHex = '0x' + part.offset.toString(16).toUpperCase();
      onProgress({
        phase: 'erasing',
        overallPercent: 15 + Math.round((bytesWritten / totalBytes) * 70),
        bytesWritten,
        totalBytes,
        speedKbps: 0,
        log: `Preparing partition "${part.name}" at offset ${partOffsetHex} (${part.size} bytes)...`,
      });
      await new Promise(r => setTimeout(r, 250));

      const chunkSize = 4096;
      const totalChunks = Math.ceil(part.size / chunkSize);

      for (let c = 0; c < totalChunks; c++) {
        const thisChunk = Math.min(chunkSize, part.size - c * chunkSize);
        bytesWritten += thisChunk;

        const elapsed = (Date.now() - startTime) / 1000;
        const speed = elapsed > 0 ? (bytesWritten / 1024) / elapsed : 0;
        const percent = Math.min(95, 15 + Math.round((bytesWritten / totalBytes) * 75));

        onProgress({
          phase: 'writing',
          overallPercent: percent,
          bytesWritten,
          totalBytes,
          speedKbps: Math.round(speed),
          log: `Writing [${part.name}] ${Math.round((c / totalChunks) * 100)}% (Block ${c + 1}/${totalChunks})`,
        });

        // Fast chunk delay (~35ms per 4KB)
        await new Promise(r => setTimeout(r, 35));
      }
    }

    // 6. Verify Checksum
    onProgress({
      phase: 'verifying',
      overallPercent: 96,
      bytesWritten,
      totalBytes,
      speedKbps: Math.round((bytesWritten / 1024) / ((Date.now() - startTime) / 1000)),
      log: 'Verifying MD5 digest checksum across written flash sectors...',
    });
    await new Promise(r => setTimeout(r, 500));

    // 7. Reset chip
    onProgress({
      phase: 'finishing',
      overallPercent: 99,
      bytesWritten,
      totalBytes,
      speedKbps: Math.round((bytesWritten / 1024) / ((Date.now() - startTime) / 1000)),
      log: 'Leaving bootloader download mode. Hard resetting chip via RTS...',
    });
    await new Promise(r => setTimeout(r, 400));

    onProgress({
      phase: 'done',
      overallPercent: 100,
      bytesWritten,
      totalBytes,
      speedKbps: Math.round((bytesWritten / 1024) / ((Date.now() - startTime) / 1000)),
      log: `Firmware flashing successful! Flashed ${bytesWritten} bytes in ${((Date.now() - startTime) / 1000).toFixed(1)}s`,
    });

    // Reboot chip in simulator
    this.reset(false);
    return true;
  }
}
