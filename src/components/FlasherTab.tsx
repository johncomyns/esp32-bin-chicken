/**
 * Firmware Flasher Component (Local Storage File Picker & ESP Flasher Engine)
 */

import React, { useState, useRef } from 'react';
import { Upload, Cpu, FolderOpen, Play, CheckCircle2, AlertCircle, FileCode, Plus, Trash2, Settings2, Sparkles, X, RotateCcw } from 'lucide-react';
import { ConnectionMode, EspChipFamily, FlashOptions, FlashPartition, FlashProgressState } from '../types/esp32';
import { PRESET_FIRMWARES, PresetFirmware, formatBytes, calculateSimpleChecksum } from '../utils/sampleFirmware';

interface FlasherTabProps {
  connectionMode: ConnectionMode;
  chipFamily: EspChipFamily;
  partitions: FlashPartition[];
  onUpdatePartitions: (partitions: FlashPartition[]) => void;
  onStartFlashing: (options: FlashOptions) => void;
  onCancelFlashing: () => void;
  progressState: FlashProgressState;
  onNavigateToTerminal: () => void;
}

export const FlasherTab: React.FC<FlasherTabProps> = ({
  connectionMode,
  chipFamily,
  partitions,
  onUpdatePartitions,
  onStartFlashing,
  onCancelFlashing,
  progressState,
  onNavigateToTerminal,
}) => {
  const [targetChip, setTargetChip] = useState<EspChipFamily>(chipFamily);
  const [flashBaudRate, setFlashBaudRate] = useState<number>(460800);
  const [eraseAll, setEraseAll] = useState<boolean>(false);
  const [flashMode, setFlashMode] = useState<'dio' | 'qio'>('dio');
  const [resetAfter, setResetAfter] = useState<boolean>(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle local storage file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newPartitions: FlashPartition[] = [...partitions];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const buffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(buffer);

      // Smart offset detection based on file naming convention
      const lowerName = file.name.toLowerCase();
      let defaultOffsetHex = '0x10000'; // Default App offset
      let partitionName = 'App Firmware';

      if (lowerName.includes('bootloader') || lowerName.includes('boot')) {
        defaultOffsetHex = targetChip === 'ESP32' ? '0x1000' : '0x0';
        partitionName = 'Bootloader';
      } else if (lowerName.includes('partition') || lowerName.includes('table')) {
        defaultOffsetHex = '0x8000';
        partitionName = 'Partitions';
      } else if (lowerName.includes('ota') || lowerName.includes('data')) {
        defaultOffsetHex = '0xe000';
        partitionName = 'OTA Data';
      } else if (lowerName.includes('merged') || lowerName.includes('full') || lowerName.includes('wled') || lowerName.includes('micropython')) {
        defaultOffsetHex = '0x0';
        partitionName = 'Full Binary';
      }

      const offsetNum = parseInt(defaultOffsetHex, 16);

      newPartitions.push({
        id: `part-${Date.now()}-${i}`,
        name: partitionName,
        offsetHex: defaultOffsetHex,
        offset: offsetNum,
        fileName: file.name,
        fileSize: file.size,
        data: uint8,
        enabled: true,
        status: 'idle',
        progress: 0,
      });
    }

    onUpdatePartitions(newPartitions);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Load a preset firmware
  const handleSelectPreset = (preset: PresetFirmware) => {
    const data = preset.generateData();
    const offsetNum = parseInt(preset.recommendedOffset, 16);

    const newPart: FlashPartition = {
      id: `preset-${preset.id}-${Date.now()}`,
      name: preset.name,
      offsetHex: preset.recommendedOffset,
      offset: offsetNum,
      fileName: `${preset.id}.bin`,
      fileSize: data.length,
      data,
      enabled: true,
      status: 'idle',
      progress: 0,
    };

    onUpdatePartitions([newPart]);
    setTargetChip(preset.targetChip);
  };

  const handleRemovePartition = (id: string) => {
    onUpdatePartitions(partitions.filter(p => p.id !== id));
  };

  const handleTogglePartition = (id: string) => {
    onUpdatePartitions(
      partitions.map(p => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const handleUpdateOffset = (id: string, newOffsetHex: string) => {
    const parsed = parseInt(newOffsetHex, 16);
    onUpdatePartitions(
      partitions.map(p => (p.id === id ? { ...p, offsetHex: newOffsetHex, offset: isNaN(parsed) ? 0 : parsed } : p))
    );
  };

  const handleTriggerFlash = () => {
    onStartFlashing({
      baudRate: flashBaudRate,
      chipFamily: targetChip,
      eraseAllFlash: eraseAll,
      flashMode,
      flashFreq: '40m',
      resetAfterFlash: resetAfter,
    });
  };

  const activePartitions = partitions.filter(p => p.enabled && p.data);
  const totalBytesToFlash = activePartitions.reduce((acc, p) => acc + (p.data?.length || 0), 0);

  return (
    <div className="space-y-4 pb-20">
      {/* Hidden native file input for local storage files */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".bin"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Main Flasher Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>ESP32 Firmware Flasher</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Select raw compiled <code className="text-emerald-400">.bin</code> firmware files directly from your Android phone's storage or choose from pre-built firmware presets.
            </p>
          </div>
        </div>

        {/* Upload Buttons */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-11 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
          >
            <FolderOpen className="w-4 h-4" />
            <span>Select .bin from Phone Storage</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-11 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-xl border border-slate-700/80 flex items-center justify-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4 text-slate-400" />
            <span>Add Additional Partition</span>
          </button>
        </div>
      </div>

      {/* Partition Table / Loaded Files List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Selected Firmware Partitions ({partitions.length})
          </h3>
          {partitions.length > 0 && (
            <span className="text-xs font-mono text-slate-400">
              Total: {formatBytes(totalBytesToFlash)}
            </span>
          )}
        </div>

        {partitions.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-950/40"
          >
            <Upload className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-xs font-medium text-slate-300">No firmware files selected yet</p>
            <p className="text-[11px] text-slate-500 mt-1 text-center max-w-xs">
              Tap to browse your Android device's Downloads folder for compiled ESP-IDF, Arduino, or PlatformIO <code className="text-emerald-400">.bin</code> files.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {partitions.map((part) => (
              <div
                key={part.id}
                className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={part.enabled}
                    onChange={() => handleTogglePartition(part.id)}
                    className="w-4 h-4 rounded text-emerald-500 bg-slate-900 border-slate-700 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200">{part.name}</span>
                      <span className="text-[11px] font-mono text-slate-400 truncate max-w-[160px] sm:max-w-xs">
                        ({part.fileName})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
                      <span>{formatBytes(part.fileSize)}</span>
                      <span>·</span>
                      <span>CRC: {part.data ? calculateSimpleChecksum(part.data) : 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 justify-end">
                  <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono">Offset:</span>
                    <input
                      type="text"
                      value={part.offsetHex}
                      onChange={(e) => handleUpdateOffset(part.id, e.target.value)}
                      placeholder="0x10000"
                      className="w-20 bg-transparent text-xs font-mono text-emerald-400 focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={() => handleRemovePartition(part.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                    title="Remove Partition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preset Firmware Library */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Quick Firmware Presets (1-Click Test)</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PRESET_FIRMWARES.map((preset) => (
            <div
              key={preset.id}
              className="bg-slate-950/60 border border-slate-800 hover:border-slate-700 rounded-xl p-3 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">{preset.name}</span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                    {preset.targetChip}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                  {preset.description}
                </p>
                <div className="flex items-center gap-2 mt-2 text-[10px] font-mono text-slate-500">
                  <span>Offset: {preset.recommendedOffset}</span>
                  <span>·</span>
                  <span>Size: ~{preset.sizeKb} KB</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className="mt-3 w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700/60 transition-colors"
              >
                Load Preset
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Flashing Parameters & Execution Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-3">
          <Settings2 className="w-3.5 h-3.5 text-slate-400" />
          <span>Flashing Parameters</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Target Chip */}
          <div>
            <label className="text-[11px] font-medium text-slate-400 block mb-1">Target Silicon</label>
            <select
              value={targetChip}
              onChange={(e) => setTargetChip(e.target.value as EspChipFamily)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-mono focus:outline-none focus:border-emerald-500"
            >
              <option value="ESP32">ESP32 (Standard Dual-Core)</option>
              <option value="ESP32-S3">ESP32-S3 (AI & Vector)</option>
              <option value="ESP32-C3">ESP32-C3 (RISC-V 160MHz)</option>
              <option value="ESP32-S2">ESP32-S2 (USB OTG Native)</option>
              <option value="ESP32-C6">ESP32-C6 (WiFi 6 & Thread)</option>
            </select>
          </div>

          {/* Flash Baud Rate */}
          <div>
            <label className="text-[11px] font-medium text-slate-400 block mb-1">Write Baud Rate</label>
            <select
              value={flashBaudRate}
              onChange={(e) => setFlashBaudRate(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-mono focus:outline-none focus:border-emerald-500"
            >
              <option value={115200}>115,200 baud (Safe / Legacy)</option>
              <option value={460800}>460,800 baud (Recommended)</option>
              <option value={921600}>921,600 baud (High Speed)</option>
            </select>
          </div>

          {/* SPI Mode */}
          <div>
            <label className="text-[11px] font-medium text-slate-400 block mb-1">SPI Flash Mode</label>
            <select
              value={flashMode}
              onChange={(e) => setFlashMode(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 font-mono focus:outline-none focus:border-emerald-500"
            >
              <option value="dio">DIO (Dual I/O - Universal)</option>
              <option value="qio">QIO (Quad I/O - High Speed)</option>
            </select>
          </div>
        </div>

        {/* Checkbox Options */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap gap-4 text-xs text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={eraseAll}
              onChange={(e) => setEraseAll(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-500 bg-slate-950 border-slate-700"
            />
            <span>Erase full flash memory before writing</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={resetAfter}
              onChange={(e) => setResetAfter(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-500 bg-slate-950 border-slate-700"
            />
            <span>Reset chip automatically when finished</span>
          </label>
        </div>

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={handleTriggerFlash}
          disabled={activePartitions.length === 0 || progressState.isFlashing}
          className="mt-5 w-full h-12 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 transition-transform active:scale-[0.98]"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Flash {activePartitions.length} Partitions to {targetChip}</span>
        </button>
      </div>

      {/* Flashing In-Progress / Result Overlay Modal */}
      {(progressState.isFlashing || progressState.phase === 'done' || progressState.phase === 'failed') && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-emerald-400" />
                <span>
                  {progressState.phase === 'done'
                    ? 'Flashing Completed!'
                    : progressState.phase === 'failed'
                    ? 'Flashing Error'
                    : 'Flashing ESP32 Firmware...'}
                </span>
              </h3>
              {!progressState.isFlashing && (
                <button
                  onClick={onCancelFlashing}
                  className="p-1 text-slate-400 hover:text-slate-200 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Circular Gauge / Percentage Progress */}
            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    className="stroke-slate-800"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    className={`${
                      progressState.phase === 'failed'
                        ? 'stroke-rose-500'
                        : progressState.phase === 'done'
                        ? 'stroke-emerald-400'
                        : 'stroke-emerald-500'
                    } transition-all duration-300`}
                    strokeWidth="8"
                    strokeDasharray={264}
                    strokeDashoffset={264 - (264 * progressState.overallPercent) / 100}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>

                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-mono font-bold text-slate-100">
                    {progressState.overallPercent}%
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    {progressState.phase}
                  </span>
                </div>
              </div>

              {/* Progress metrics */}
              <div className="grid grid-cols-2 gap-4 mt-3 text-center text-xs w-full max-w-xs font-mono">
                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase">Written</span>
                  <span className="text-slate-200 font-semibold">
                    {formatBytes(progressState.bytesWritten)} / {formatBytes(progressState.totalBytes)}
                  </span>
                </div>
                <div className="bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase">Speed</span>
                  <span className="text-emerald-400 font-semibold">
                    {progressState.writeSpeedKbps} KB/s
                  </span>
                </div>
              </div>
            </div>

            {/* Protocol Step Log Output */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 h-28 overflow-y-auto font-mono text-[11px] text-slate-300 space-y-1">
              {progressState.logLines.map((line, idx) => (
                <div key={idx} className="leading-tight">
                  <span className="text-emerald-500 mr-1.5">&gt;</span>
                  <span>{line}</span>
                </div>
              ))}
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 flex items-center gap-2">
              {progressState.isFlashing ? (
                <button
                  type="button"
                  onClick={onCancelFlashing}
                  className="w-full py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel Flashing
                </button>
              ) : progressState.phase === 'done' ? (
                <button
                  type="button"
                  onClick={onNavigateToTerminal}
                  className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Open Terminal to View Output</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCancelFlashing}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
