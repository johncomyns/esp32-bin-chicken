/**
 * Connect & Device Setup Tab
 */

import React, { useState } from 'react';
import { Usb, Bluetooth, Radio, RefreshCw, Cpu, CheckCircle2, AlertCircle, ChevronRight, Zap } from 'lucide-react';
import { ConnectionMode, EspChipFamily, EspChipInfo } from '../types/esp32';

interface ConnectTabProps {
  connectionMode: ConnectionMode;
  chipInfo: EspChipInfo | null;
  selectedBaudRate: number;
  onSelectBaudRate: (baud: number) => void;
  onConnectUsb: () => void;
  onConnectBle: () => void;
  onConnectVirtual: (family: EspChipFamily) => void;
  onDisconnect: () => void;
  onResetChip: (intoBootloader: boolean) => void;
  isConnecting: boolean;
  errorMessage: string | null;
  enableEmulation?: boolean;
  enableTips?: boolean;
}

export const ConnectTab: React.FC<ConnectTabProps> = ({
  connectionMode,
  chipInfo,
  selectedBaudRate,
  onSelectBaudRate,
  onConnectUsb,
  onConnectBle,
  onConnectVirtual,
  onDisconnect,
  onResetChip,
  isConnecting,
  errorMessage,
  enableEmulation = true,
  enableTips = true,
}) => {
  const [selectedVirtualFamily, setSelectedVirtualFamily] = useState<EspChipFamily>('ESP32');
  const baudRates = [115200, 921600, 460800, 230400, 74880, 57600, 9600];

  const hasWebSerial = typeof navigator !== 'undefined' && 'serial' in navigator;
  const hasWebBluetooth = typeof navigator !== 'undefined' && 'bluetooth' in navigator;

  return (
    <div className="space-y-4 pb-20">
      {/* Error message banner */}
      {errorMessage && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <div className="flex-1">
            <p className="font-semibold">Connection Notice</p>
            <p className="mt-0.5 text-rose-200/90">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Active Device Overview Card */}
      {connectionMode !== 'disconnected' && chipInfo ? (
        <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-100">{chipInfo.model}</h2>
                  <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    <CheckCircle2 className="w-3 h-3" /> Connected
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  MAC: <span className="font-mono text-slate-300">{chipInfo.macAddress}</span> · Rev {chipInfo.revision}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-slate-800">
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Flash Memory</span>
              <span className="text-sm font-semibold font-mono text-slate-200">{chipInfo.flashSizeMb} MB (DIO)</span>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">CPU Frequency</span>
              <span className="text-sm font-semibold font-mono text-slate-200">{chipInfo.cpuFreqMhz} MHz</span>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Free Heap</span>
              <span className="text-sm font-semibold font-mono text-emerald-400">{chipInfo.freeHeapKb} KB</span>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">VDD Supply</span>
              <span className="text-sm font-semibold font-mono text-slate-200">{chipInfo.voltage} V</span>
            </div>
          </div>

          {/* Hardware Signal Controls */}
          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onResetChip(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors"
                title="Assert EN low to reboot microcontroller"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Chip (EN)</span>
              </button>
              <button
                onClick={() => onResetChip(true)}
                className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors"
                title="Assert IO0 low then pulse EN to enter ROM bootloader"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Bootloader Mode (IO0)</span>
              </button>
            </div>

            <button
              onClick={onDisconnect}
              className="px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 rounded-lg transition-colors"
            >
              Disconnect
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <h2 className="text-sm font-semibold text-slate-200">Connect to ESP32 Board</h2>
          <p className="text-xs text-slate-400 mt-1">
            Connect via Android USB OTG cable, scan for Bluetooth Low Energy peripherals, or use the virtual board emulator.
          </p>
        </div>
      )}

      {/* Connection Methods */}
      <div className={`grid grid-cols-1 ${enableEmulation ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-3`}>
        {/* Option 1: USB Serial OTG */}
        <div className="bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 flex flex-col justify-between transition-all">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <Usb className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                Wired OTG
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-100 mt-3">USB Serial Connection</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Connect phone to ESP32 using a USB-C or Micro-USB OTG adapter cable. Supports CP2102, CH340, FTDI & native S2/S3 USB CDC.
            </p>

            {/* Baud rate selector */}
            <div className="mt-3.5">
              <label className="text-[11px] font-medium text-slate-400 block mb-1">Baud Rate</label>
              <select
                value={selectedBaudRate}
                onChange={(e) => onSelectBaudRate(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-mono focus:outline-none focus:border-emerald-500"
              >
                {baudRates.map((b) => (
                  <option key={b} value={b}>
                    {b} baud {b === 115200 ? '(Standard ESP32)' : b === 921600 ? '(Fast Flash)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={onConnectUsb}
            disabled={isConnecting}
            className="mt-4 w-full h-11 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            <Usb className="w-4 h-4" />
            <span>{isConnecting ? 'Requesting Port...' : 'Connect USB Port'}</span>
          </button>
        </div>

        {/* Option 2: Bluetooth LE */}
        <div className="bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 flex flex-col justify-between transition-all">
          <div>
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center">
                <Bluetooth className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                Wireless
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-100 mt-3">Bluetooth Low Energy</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Wirelessly connect to ESP32 running Nordic UART Service (NUS) or ESP-IDF WiFi Provisioning GATT profiles.
            </p>

            <div className="mt-3.5 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-[11px] text-slate-400">
              <span className="text-slate-300 font-medium block">Supported Profiles:</span>
              <span className="block mt-0.5 font-mono text-[10px] text-sky-400">NUS · WiFi-Prov · NimBLE</span>
            </div>
          </div>

          <button
            onClick={onConnectBle}
            disabled={isConnecting}
            className="mt-4 w-full h-11 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            <Bluetooth className="w-4 h-4" />
            <span>{isConnecting ? 'Scanning BLE...' : 'Scan BLE Devices'}</span>
          </button>
        </div>

        {/* Option 3: Virtual Board Emulator */}
        {enableEmulation && (
          <div className="bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center">
                  <Radio className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-violet-400 bg-violet-950/50 px-2 py-0.5 rounded border border-violet-800/40">
                  Emulator
                </span>
              </div>

              <h3 className="text-sm font-bold text-slate-100 mt-3">Virtual ESP32 Board</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Simulates a live ESP32 with FreeRTOS kernel logs, bootloader sync protocol, interactive CLI shell, and GPIO states.
              </p>

              <div className="mt-3.5">
                <label className="text-[11px] font-medium text-slate-400 block mb-1">Target Silicon</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['ESP32', 'ESP32-S3', 'ESP32-C3'] as EspChipFamily[]).map((fam) => (
                    <button
                      key={fam}
                      type="button"
                      onClick={() => setSelectedVirtualFamily(fam)}
                      className={`py-1.5 px-2 text-[11px] font-mono font-medium rounded-lg border transition-all ${
                        selectedVirtualFamily === fam
                          ? 'bg-violet-600 text-white border-violet-500 shadow-sm'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {fam}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => onConnectVirtual(selectedVirtualFamily)}
              className="mt-4 w-full h-11 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
            >
              <Radio className="w-4 h-4" />
              <span>Launch Virtual {selectedVirtualFamily}</span>
            </button>
          </div>
        )}
      </div>

      {/* Hardware Troubleshooting & Pinout Quick Card */}
      {enableTips && (
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4">
          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-slate-400" />
            <span>ESP32 Android OTG Tips</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2.5 text-xs text-slate-400">
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/60">
              <p className="font-semibold text-slate-300">Android OTG Cable Setup</p>
              <p className="mt-1 leading-relaxed">
                Ensure your phone has "OTG Connection" enabled in Android Settings (required on OnePlus, Xiaomi, Oppo). Plug the host end into phone.
              </p>
            </div>
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/60">
              <p className="font-semibold text-slate-300">Manual Bootloader Combo</p>
              <p className="mt-1 leading-relaxed">
                If automatic DTR/RTS flashing fails: hold the <strong className="text-emerald-400">BOOT (IO0)</strong> button, press and release <strong className="text-emerald-400">EN (RESET)</strong>, then release BOOT.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
