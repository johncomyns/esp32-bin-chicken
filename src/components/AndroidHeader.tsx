/**
 * Android Status Bar & Top App Bar
 */

import React, { useState, useEffect } from 'react';
import { Wifi, BatteryMedium, HelpCircle, Smartphone, Monitor, Usb, Bluetooth, Radio, Settings } from 'lucide-react';
import { ConnectionMode, EspChipInfo } from '../types/esp32';

interface AndroidHeaderProps {
  connectionMode: ConnectionMode;
  chipInfo: EspChipInfo | null;
  isFrameMode: boolean;
  onToggleFrameMode: () => void;
  onOpenHelp: () => void;
  onOpenSettings?: () => void;
  onDisconnect: () => void;
}

export const AndroidHeader: React.FC<AndroidHeaderProps> = ({
  connectionMode,
  chipInfo,
  isFrameMode,
  onToggleFrameMode,
  onOpenHelp,
  onOpenSettings,
  onDisconnect,
}) => {
  const [timeStr, setTimeStr] = useState('12:00');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  const getConnectionBadge = () => {
    switch (connectionMode) {
      case 'usb-serial':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-medium">
            <Usb className="w-3.5 h-3.5" />
            <span>USB OTG</span>
          </div>
        );
      case 'ble':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 text-xs font-medium">
            <Bluetooth className="w-3.5 h-3.5" />
            <span>BLE Active</span>
          </div>
        );
      case 'virtual':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20 text-xs font-medium">
            <Radio className="w-3.5 h-3.5" />
            <span>Simulated</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            <span>Offline</span>
          </div>
        );
    }
  };

  return (
    <header className="shrink-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 sticky top-0 z-30 select-none">
      {/* Android System Status Bar (Clock, WiFi, Battery, Signals) */}
      <div className="h-7 px-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono pt-1">
        <span className="font-semibold tracking-wider text-slate-800 dark:text-slate-300">{timeStr}</span>
        
        <div className="flex items-center gap-2">
          {connectionMode === 'usb-serial' && <Usb className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />}
          {connectionMode === 'ble' && <Bluetooth className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />}
          <span className="text-[10px] tracking-tight text-slate-500 dark:text-slate-400 font-sans">5G</span>
          <Wifi className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <div className="flex items-center gap-1">
            <span className="text-[10px]">88%</span>
            <BatteryMedium className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          </div>
        </div>
      </div>

      {/* App Action Bar */}
      <div className="h-14 px-4 flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-900 border border-emerald-500/30 flex items-center justify-center overflow-hidden shadow-sm shadow-emerald-500/10 ring-1 ring-emerald-500/20 shrink-0">
            <img
              src="/src/assets/images/bin_chicken_icon_1794238104395.jpg"
              alt="bin chicken app icon"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">bin chicken</h1>
              <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/50">ESP32 Tool</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px] sm:max-w-xs">
              {chipInfo ? `${chipInfo.family} (${chipInfo.macAddress})` : 'ESP32 Serial & BLE Flasher'}
            </p>
          </div>
        </div>

        {/* Right Status & Controls */}
        <div className="flex items-center gap-1.5">
          {getConnectionBadge()}

          {connectionMode !== 'disconnected' && (
            <button
              onClick={onDisconnect}
              className="px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 rounded-lg transition-colors"
              title="Disconnect device"
            >
              Disconnect
            </button>
          )}

          <button
            onClick={onToggleFrameMode}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title={isFrameMode ? 'Switch to Full Screen View' : 'Switch to Android Phone Mockup'}
          >
            {isFrameMode ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
          </button>

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title="Open Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={onOpenHelp}
            className="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="OTG Connection & Bootloader Guide"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
