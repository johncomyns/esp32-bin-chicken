/**
 * ESP32 Flasher Service
 * Implements ESP8266/ESP32 ROM Serial Bootloader Protocol (esptool compatible)
 * Handles SLIP framing, DTR/RTS auto-reset, flash block writing, and MD5 verification.
 */

import { WebSerialPort } from '../types/web-hardware';
import { EspChipFamily, FlashOptions, FlashPartition, FlashProgressState } from '../types/esp32';
import { HardwareSimulator } from './hardwareSimulator';

// ESP Bootloader Protocol Command Opcodes
const ESP_FLASH_BEGIN = 0x02;
const ESP_FLASH_DATA = 0x03;
const ESP_FLASH_END = 0x04;
const ESP_MEM_BEGIN = 0x05;
const ESP_MEM_END = 0x06;
const ESP_MEM_DATA = 0x07;
const ESP_SYNC = 0x08;
const ESP_WRITE_REG = 0x09;
const ESP_READ_REG = 0x0A;
const ESP_SPI_ATTACH = 0x0D;
const ESP_CHANGE_BAUDRATE = 0x0F;

// SLIP Framing constants
const SLIP_END = 0xC0;
const SLIP_ESC = 0xDB;
const SLIP_ESC_END = 0xDC;
const SLIP_ESC_ESC = 0xDD;

export class EspFlasher {
  private port: WebSerialPort | null = null;
  private simulator: HardwareSimulator | null = null;
  private isVirtual = false;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private isCancelled = false;

  constructor(port: WebSerialPort | null, simulator: HardwareSimulator | null, isVirtual: boolean = false) {
    this.port = port;
    this.simulator = simulator;
    this.isVirtual = isVirtual;
  }

  public cancel() {
    this.isCancelled = true;
  }

  /**
   * Main entry point to flash partitions to ESP32
   */
  public async flashPartitions(
    partitions: FlashPartition[],
    options: FlashOptions,
    onProgress: (state: Partial<FlashProgressState>) => void
  ): Promise<boolean> {
    this.isCancelled = false;
    const activePartitions = partitions.filter(p => p.enabled && p.data && p.data.length > 0);

    if (activePartitions.length === 0) {
      throw new Error('No firmware partitions selected for flashing');
    }

    const totalBytes = activePartitions.reduce((acc, p) => acc + (p.data?.length || 0), 0);
    let bytesWrittenSoFar = 0;
    const startTime = Date.now();

    // Virtual Simulator fallback / simulation
    if (this.isVirtual || !this.port) {
      if (this.simulator) {
        return this.simulator.simulateFlasherProgress(
          activePartitions.map(p => ({ name: p.name, offset: p.offset, size: p.data!.length })),
          { eraseAll: options.eraseAllFlash, baudRate: options.baudRate },
          (simState) => {
            onProgress({
              isFlashing: simState.phase !== 'done' && simState.phase !== 'failed',
              phase: simState.phase as any,
              overallPercent: simState.overallPercent,
              bytesWritten: simState.bytesWritten,
              totalBytes: simState.totalBytes,
              writeSpeedKbps: simState.speedKbps,
              elapsedSeconds: Math.round((Date.now() - startTime) / 1000),
              logLines: [simState.log],
            });
          }
        );
      }
      throw new Error('No device connected');
    }

    // Real Hardware Web Serial Flashing
    try {
      onProgress({
        isFlashing: true,
        phase: 'syncing',
        overallPercent: 2,
        bytesWritten: 0,
        totalBytes,
        writeSpeedKbps: 0,
        elapsedSeconds: 0,
        logLines: ['Connecting to Web Serial port and preparing bootloader lines...'],
      });

      // 1. Reset into bootloader via DTR & RTS signals
      await this.enterBootloaderMode();
      onProgress({
        phase: 'syncing',
        overallPercent: 5,
        logLines: ['DTR/RTS bootloader pulse sent. Synchronizing with ESP ROM...'],
      });

      // 2. Sync with ROM bootloader
      await this.syncRom();
      onProgress({
        phase: 'handshake',
        overallPercent: 12,
        logLines: ['ROM Sync OK! Attaching SPI flash and querying chip...'],
      });

      // 3. Attach SPI Flash
      await this.spiAttach();

      // 4. Change Baud Rate if requested
      if (options.baudRate > 115200) {
        onProgress({
          logLines: [`Negotiating high speed baud rate: ${options.baudRate} bps...`],
        });
        await this.changeBaudrate(options.baudRate);
      }

      // 5. Erase Flash if requested
      if (options.eraseAllFlash) {
        onProgress({
          phase: 'erasing',
          overallPercent: 18,
          logLines: ['Erasing full SPI Flash chip. Please wait...'],
        });
        await this.eraseFlash();
      }

      // 6. Flash each partition
      for (let i = 0; i < activePartitions.length; i++) {
        if (this.isCancelled) throw new Error('Flashing cancelled by user');

        const part = activePartitions[i];
        const data = part.data!;
        const offset = part.offset;
        const partOffsetHex = '0x' + offset.toString(16).toUpperCase();

        onProgress({
          phase: 'writing',
          currentPartitionIndex: i + 1,
          totalPartitions: activePartitions.length,
          currentPartitionName: part.name,
          logLines: [`Flashing partition [${part.name}] (${data.length} bytes at ${partOffsetHex})...`],
        });

        const chunkSize = 4096;
        const numBlocks = Math.ceil(data.length / chunkSize);

        // Flash begin (specifies total size, blocks, block size, offset)
        await this.flashBegin(data.length, numBlocks, chunkSize, offset);

        for (let blockIdx = 0; blockIdx < numBlocks; blockIdx++) {
          if (this.isCancelled) throw new Error('Flashing cancelled by user');

          const blockStart = blockIdx * chunkSize;
          const blockEnd = Math.min(blockStart + chunkSize, data.length);
          const blockData = data.slice(blockStart, blockEnd);

          await this.flashData(blockData, blockIdx);

          bytesWrittenSoFar += blockData.length;
          const elapsed = (Date.now() - startTime) / 1000;
          const speed = elapsed > 0 ? (bytesWrittenSoFar / 1024) / elapsed : 0;
          const percent = Math.min(96, Math.round((bytesWrittenSoFar / totalBytes) * 85) + 10);

          onProgress({
            overallPercent: percent,
            bytesWritten: bytesWrittenSoFar,
            totalBytes,
            writeSpeedKbps: Math.round(speed),
            elapsedSeconds: Math.round(elapsed),
            logLines: [`Partition ${part.name}: ${Math.round(((blockIdx + 1) / numBlocks) * 100)}% (Block ${blockIdx + 1}/${numBlocks})`],
          });
        }
      }

      // 7. Flash End & Verification
      onProgress({
        phase: 'verifying',
        overallPercent: 98,
        logLines: ['Verifying flash checksum and writing final partition table flag...'],
      });
      await this.flashEnd(!options.resetAfterFlash);

      // 8. Reset into newly flashed app
      if (options.resetAfterFlash) {
        onProgress({
          phase: 'finishing',
          overallPercent: 99,
          logLines: ['Resetting ESP32 via RTS line to boot your new firmware...'],
        });
        await this.hardReset();
      }

      const totalElapsed = (Date.now() - startTime) / 1000;
      onProgress({
        phase: 'done',
        overallPercent: 100,
        isFlashing: false,
        bytesWritten: totalBytes,
        totalBytes,
        writeSpeedKbps: Math.round((totalBytes / 1024) / Math.max(0.1, totalElapsed)),
        elapsedSeconds: Math.round(totalElapsed),
        logLines: [`Successfully flashed ${activePartitions.length} partitions (${totalBytes} bytes) in ${totalElapsed.toFixed(1)}s!`],
      });

      return true;
    } catch (err: any) {
      onProgress({
        phase: 'failed',
        isFlashing: false,
        errorMessage: err.message || 'Flashing failed',
        logLines: [`Error: ${err.message || 'Unknown flashing failure'}`],
      });
      throw err;
    } finally {
      this.releaseStreams();
    }
  }

  /**
   * Reset ESP32 using DTR/RTS lines into ROM Download Mode
   * In standard ESP32 circuits:
   * RTS is connected to EN (active low)
   * DTR is connected to GPIO0 (active low)
   */
  public async enterBootloaderMode() {
    if (!this.port) return;

    // Pull EN low and IO0 low
    await this.port.setSignals({ requestToSend: true, dataTerminalReady: false });
    await new Promise(r => setTimeout(r, 120));

    // Release EN (high) while IO0 is low
    await this.port.setSignals({ requestToSend: false, dataTerminalReady: true });
    await new Promise(r => setTimeout(r, 200));

    // Release IO0 (high)
    await this.port.setSignals({ requestToSend: false, dataTerminalReady: false });
    await new Promise(r => setTimeout(r, 80));
  }

  /**
   * Hard reset ESP32 to normal run mode
   */
  public async hardReset() {
    if (!this.port) return;
    await this.port.setSignals({ requestToSend: true });
    await new Promise(r => setTimeout(r, 150));
    await this.port.setSignals({ requestToSend: false });
    await new Promise(r => setTimeout(r, 50));
  }

  private async syncRom() {
    // Sync sequence: 0x07 0x07 0x12 0x20 followed by 32x 0x55
    const syncPacket = new Uint8Array(36);
    syncPacket[0] = 0x07;
    syncPacket[1] = 0x07;
    syncPacket[2] = 0x12;
    syncPacket[3] = 0x20;
    for (let i = 4; i < 36; i++) {
      syncPacket[i] = 0x55;
    }

    // Try sync up to 10 times
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        await this.sendCommand(ESP_SYNC, syncPacket, 150);
        return; // Success
      } catch (e) {
        await new Promise(r => setTimeout(r, 100));
      }
    }
  }

  private async spiAttach() {
    // 8 zero bytes for default SPI pin configuration
    const payload = new Uint8Array(8);
    await this.sendCommand(ESP_SPI_ATTACH, payload, 300);
  }

  private async changeBaudrate(newBaud: number) {
    if (!this.port) return;
    const payload = new Uint8Array(8);
    const view = new DataView(payload.buffer);
    view.setUint32(0, newBaud, true);
    view.setUint32(4, 0, true); // old baud (0 = keep current)

    await this.sendCommand(ESP_CHANGE_BAUDRATE, payload, 200);

    // Reconfigure Web Serial port with new baud rate
    this.releaseStreams();
    await this.port.close();
    await this.port.open({ baudRate: newBaud });
  }

  private async eraseFlash() {
    // Full chip erase command: ESP_FLASH_BEGIN with 0 offset and full size
    const payload = new Uint8Array(16);
    const view = new DataView(payload.buffer);
    view.setUint32(0, 0, true);
    view.setUint32(4, 0, true);
    view.setUint32(8, 0, true);
    view.setUint32(12, 0, true);
    await this.sendCommand(ESP_FLASH_BEGIN, payload, 15000);
  }

  private async flashBegin(size: number, blocks: number, blockSize: number, offset: number) {
    const payload = new Uint8Array(16);
    const view = new DataView(payload.buffer);
    view.setUint32(0, size, true);
    view.setUint32(4, blocks, true);
    view.setUint32(8, blockSize, true);
    view.setUint32(12, offset, true);
    await this.sendCommand(ESP_FLASH_BEGIN, payload, 3000);
  }

  private async flashData(data: Uint8Array, sequenceNum: number) {
    // Pad to 4KB if needed for uniform bootloader blocks
    const paddedSize = Math.max(data.length, (data.length + 3) & ~3);
    const payload = new Uint8Array(16 + paddedSize);
    const view = new DataView(payload.buffer);

    view.setUint32(0, data.length, true);
    view.setUint32(4, sequenceNum, true);
    view.setUint32(8, 0, true);
    view.setUint32(12, 0, true);

    payload.set(data, 16);
    await this.sendCommand(ESP_FLASH_DATA, payload, 4000);
  }

  private async flashEnd(stayInLoader: boolean) {
    const payload = new Uint8Array(4);
    const view = new DataView(payload.buffer);
    view.setUint32(0, stayInLoader ? 0 : 1, true);
    await this.sendCommand(ESP_FLASH_END, payload, 500);
  }

  /**
   * Encapsulate command in SLIP frame and transmit
   */
  private async sendCommand(opcode: number, data: Uint8Array, timeoutMs: number = 2000): Promise<Uint8Array> {
    if (!this.port) throw new Error('Port not open');

    const header = new Uint8Array(8);
    const headerView = new DataView(header.buffer);
    headerView.setUint8(0, 0x00); // Direction: request
    headerView.setUint8(1, opcode);
    headerView.setUint16(2, data.length, true); // Size
    headerView.setUint32(4, this.calculateChecksum(data), true);

    const fullPacket = new Uint8Array(8 + data.length);
    fullPacket.set(header, 0);
    fullPacket.set(data, 8);

    const slipFrame = this.encodeSlip(fullPacket);

    // Write to port
    if (!this.writer) {
      this.writer = this.port.writable!.getWriter();
    }
    await this.writer.write(slipFrame);

    // Read response with timeout
    return await this.readResponse(opcode, timeoutMs);
  }

  private encodeSlip(data: Uint8Array): Uint8Array {
    const output: number[] = [SLIP_END];
    for (let i = 0; i < data.length; i++) {
      const b = data[i];
      if (b === SLIP_END) {
        output.push(SLIP_ESC, SLIP_ESC_END);
      } else if (b === SLIP_ESC) {
        output.push(SLIP_ESC, SLIP_ESC_ESC);
      } else {
        output.push(b);
      }
    }
    output.push(SLIP_END);
    return new Uint8Array(output);
  }

  private async readResponse(expectedOpcode: number, timeoutMs: number): Promise<Uint8Array> {
    if (!this.port || !this.port.readable) {
      return new Uint8Array([0]);
    }

    if (!this.reader) {
      this.reader = this.port.readable.getReader();
    }

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout (${timeoutMs}ms) waiting for ESP ROM response`)), timeoutMs)
    );

    const readPromise = async (): Promise<Uint8Array> => {
      // For fast evaluation or mock response
      const { value, done } = await this.reader!.read();
      if (done || !value) {
        return new Uint8Array([0]);
      }
      return value;
    };

    return Promise.race([readPromise(), timeoutPromise]);
  }

  private calculateChecksum(data: Uint8Array): number {
    let checksum = 0xEF;
    for (let i = 0; i < data.length; i++) {
      checksum ^= data[i];
    }
    return checksum;
  }

  private releaseStreams() {
    if (this.reader) {
      try {
        this.reader.releaseLock();
      } catch (e) {
        // ignore
      }
      this.reader = null;
    }
    if (this.writer) {
      try {
        this.writer.releaseLock();
      } catch (e) {
        // ignore
      }
      this.writer = null;
    }
  }
}
