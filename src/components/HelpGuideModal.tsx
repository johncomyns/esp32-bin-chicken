/**
 * Android USB OTG & ESP32 Hardware Guide Modal
 */

import React from 'react';
import { HelpCircle, X, Usb, Bluetooth, Cpu, Zap, Smartphone, Check } from 'lucide-react';

interface HelpGuideModalProps {
  onClose: () => void;
}

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">bin chicken · Hardware Guide</h3>
              <p className="text-[11px] text-slate-400">USB OTG Cable, BLE, & Bootloader Guide</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs text-slate-300 leading-relaxed">
          {/* Item 1: USB OTG Cable */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
            <h4 className="font-bold text-slate-200 flex items-center gap-2 text-xs">
              <Usb className="w-4 h-4 text-emerald-400" />
              <span>1. Connecting with an Android USB OTG Cable</span>
            </h4>
            <p className="text-[11px] text-slate-400">
              To connect your Android phone to an ESP32 over USB:
            </p>
            <ul className="space-y-1.5 text-[11px] text-slate-300">
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>Use a <strong>USB-C Host OTG adapter</strong> plugged into your phone, with a standard data cable to the ESP32.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>On <strong>OnePlus, Xiaomi, Oppo, and Realme</strong> phones, open <em>Android Settings &gt; System &gt; Enable OTG Connection</em>.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>The app supports all standard USB-to-UART bridge ICs: CP2102, CH340, CH9102, FT232, and native ESP32-S2/S3 USB CDC.</span>
              </li>
            </ul>
          </div>

          {/* Item 2: Bootloader Button Procedure */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
            <h4 className="font-bold text-slate-200 flex items-center gap-2 text-xs">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>2. Manual ESP32 Bootloader Button Combination</span>
            </h4>
            <p className="text-[11px] text-slate-400">
              If automatic DTR/RTS flashing cannot synchronize with ROM:
            </p>
            <ol className="space-y-1.5 text-[11px] text-slate-300 list-decimal list-inside pl-1">
              <li>Press and hold the <strong className="text-amber-300">BOOT (IO0)</strong> button on your ESP32 board.</li>
              <li>Press and release the <strong className="text-emerald-400">EN (RESET)</strong> button once.</li>
              <li>Release the <strong className="text-amber-300">BOOT (IO0)</strong> button.</li>
              <li>The ESP32 is now in UART download mode and ready to accept firmware!</li>
            </ol>
          </div>

          {/* Item 3: Bluetooth Low Energy */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
            <h4 className="font-bold text-slate-200 flex items-center gap-2 text-xs">
              <Bluetooth className="w-4 h-4 text-sky-400" />
              <span>3. Bluetooth Low Energy (BLE) & WiFi Provisioning</span>
            </h4>
            <p className="text-[11px] text-slate-400">
              The BLE interface connects to ESP32 devices advertising Nordic UART Service (NUS) or ESP-IDF WiFi Provisioning:
            </p>
            <ul className="space-y-1.5 text-[11px] text-slate-300">
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <span>Ensure Bluetooth and Location services are enabled on your Android phone.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <span>Use the <strong>BLE & GPIO</strong> tab to scan available WiFi networks and transmit WPA2/WPA3 credentials wirelessly.</span>
              </li>
            </ul>
          </div>

          {/* Item 4: Flashing from Local Storage */}
          <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
            <h4 className="font-bold text-slate-200 flex items-center gap-2 text-xs">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>4. Flashing Firmware Files (.bin) from Storage</span>
            </h4>
            <p className="text-[11px] text-slate-400">
              You can flash raw binary files generated by Arduino IDE, PlatformIO, or ESP-IDF:
            </p>
            <ul className="space-y-1 text-[11px] font-mono text-slate-400">
              <li>· Single unified binary (WLED, MicroPython): offset <span className="text-emerald-400">0x0</span> or <span className="text-emerald-400">0x10000</span></li>
              <li>· Bootloader: offset <span className="text-emerald-400">0x1000</span> (ESP32) or <span className="text-emerald-400">0x0</span> (ESP32-S3/C3)</li>
              <li>· Partition Table: offset <span className="text-emerald-400">0x8000</span></li>
              <li>· App Firmware: offset <span className="text-emerald-400">0x10000</span></li>
              <li className="pt-1 text-slate-300">· Use the <strong>Firmware Repository</strong> to fetch the latest official MicroPython and ESP-IDF releases grounded with live Google Search, or manage your custom project profiles.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-colors"
          >
            Got it, Let's Build!
          </button>
        </div>
      </div>
    </div>
  );
};
