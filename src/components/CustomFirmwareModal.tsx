/**
 * Modal to Add or Edit Custom Firmware Profiles
 */

import React, { useState, useRef } from 'react';
import { X, Cpu, Upload, FolderOpen, Save, Link2, Check, AlertCircle } from 'lucide-react';
import { CustomFirmwareEntry, EspChipFamily } from '../types/esp32';
import { formatBytes } from '../utils/sampleFirmware';

interface CustomFirmwareModalProps {
  initialData?: CustomFirmwareEntry | null;
  onSave: (entry: Omit<CustomFirmwareEntry, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
  onClose: () => void;
}

export const CustomFirmwareModal: React.FC<CustomFirmwareModalProps> = ({
  initialData,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialData?.name || '');
  const [targetChip, setTargetChip] = useState<EspChipFamily>(initialData?.targetChip || 'ESP32');
  const [offsetHex, setOffsetHex] = useState(initialData?.offsetHex || '0x10000');
  const [version, setVersion] = useState(initialData?.version || '1.0.0');
  const [description, setDescription] = useState(initialData?.description || '');
  const [repoUrl, setRepoUrl] = useState(initialData?.repoUrl || '');
  const [fileName, setFileName] = useState(initialData?.fileName || 'custom_firmware.bin');
  const [fileSize, setFileSize] = useState(initialData?.fileSize || 512 * 1024);
  const [fileData, setFileData] = useState<Uint8Array | null>(initialData?.data || null);
  const [logoUrl, setLogoUrl] = useState(initialData?.logoUrl || '');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const PRESET_LOGOS = [
    { label: 'Chip', url: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/cpu.svg' },
    { label: 'Sensor', url: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/activity.svg' },
    { label: 'Robot', url: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/bot.svg' },
    { label: 'BLE', url: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/bluetooth.svg' },
    { label: 'WiFi', url: 'https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/radio.svg' },
    { label: 'Python', url: 'https://raw.githubusercontent.com/micropython/micropython/master/logo/logo.png' },
    { label: 'Espressif', url: 'https://raw.githubusercontent.com/espressif/esp-idf/master/docs/_static/espressif-logo.svg' },
  ];

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    setFileName(file.name);
    setFileSize(file.size);
    setFileData(bytes);

    // If name is empty, auto-fill from filename
    if (!name) {
      setName(file.name.replace(/\.bin$/i, '').replace(/[-_]/g, ' '));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave(
      {
        name: name.trim(),
        targetChip,
        offsetHex: offsetHex.trim() || '0x10000',
        version: version.trim() || '1.0.0',
        description: description.trim(),
        repoUrl: repoUrl.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        fileName,
        fileSize,
        data: fileData,
      },
      initialData?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                {initialData ? 'Edit Custom Firmware' : 'Add Custom Firmware Profile'}
              </h3>
              <p className="text-[11px] text-slate-400">Save your custom binary settings & offsets</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto flex-1 text-xs text-slate-300">
          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".bin"
            onChange={handleFilePicked}
            className="hidden"
          />

          <div>
            <label className="text-[11px] font-medium text-slate-400 block mb-1">
              Firmware Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. BLE Telemetry Node, Robot Motor Driver"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1">Target Silicon</label>
              <select
                value={targetChip}
                onChange={(e) => setTargetChip(e.target.value as EspChipFamily)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              >
                <option value="ESP32">ESP32 (Standard)</option>
                <option value="ESP32-S3">ESP32-S3</option>
                <option value="ESP32-C3">ESP32-C3</option>
                <option value="ESP32-S2">ESP32-S2</option>
                <option value="ESP32-C6">ESP32-C6</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1">Flash Offset</label>
              <input
                type="text"
                value={offsetHex}
                onChange={(e) => setOffsetHex(e.target.value)}
                placeholder="0x10000 or 0x0"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-emerald-400 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1">Version Tag</label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1">Repository / Source URL</label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-slate-400 block mb-1">Description & Notes</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Features, sensors used, pin configurations, or compile options..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {/* Optional Logo URL & Preset Picker */}
          <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-slate-400">
                Custom Logo / Icon <span className="text-slate-500 font-normal">(Optional)</span>
              </label>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl('')}
                  className="text-[10px] text-slate-500 hover:text-rose-400"
                >
                  Clear Logo
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {/* Logo Preview */}
              <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo Preview"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <Cpu className="w-5 h-5 text-slate-600" />
                )}
              </div>

              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://... image/svg URL or pick preset below"
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-mono text-slate-500">Presets:</span>
              {PRESET_LOGOS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setLogoUrl(p.url)}
                  className={`px-2 py-0.5 text-[10px] font-mono rounded-md border transition-colors ${
                    logoUrl === p.url
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Binary File Attachment Card */}
          <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-slate-200 block">Attached Binary File</span>
                <span className="text-[10px] font-mono text-slate-400">
                  {fileName} ({formatBytes(fileSize)})
                </span>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 flex items-center gap-1.5 transition-colors"
              >
                <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span>Browse Phone .bin</span>
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-transform active:scale-[0.98]"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Custom Profile</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
