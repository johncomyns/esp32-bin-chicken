/**
 * Settings Tab Component
 * Features:
 * - Theme selector: Light, Dark, System
 * - Emulation toggle: On / Off
 * - Tips & Hints toggle: On / Off
 * - Custom Firmware CSV upload, preview, and template export
 * - Application update status with disabled check for updates button
 */

import React, { useState, useRef } from 'react';
import {
  Settings,
  Sun,
  Moon,
  Laptop,
  Cpu,
  HelpCircle,
  FileSpreadsheet,
  Download,
  Upload,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AppSettings, AppTheme } from '../services/appSettings';
import {
  CSV_EXAMPLE_CONTENT,
  parseCustomFirmwareCsv,
  exportCustomFirmwareToCsv,
} from '../utils/csvFirmwareHelper';
import { CustomFirmwareEntry } from '../types/esp32';
import { addCustomFirmware, loadCustomFirmwares } from '../services/customFirmwareStorage';

interface SettingsTabProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onCustomFirmwareUpdated?: () => void;
  onReplaySplashScreen?: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onUpdateSettings,
  onCustomFirmwareUpdated,
  onReplaySplashScreen,
}) => {
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showCsvFormatModal, setShowCsvFormatModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleThemeChange = (newTheme: AppTheme) => {
    onUpdateSettings({ theme: newTheme });
  };

  const handleDownloadCsvTemplate = () => {
    const blob = new Blob([CSV_EXAMPLE_CONTENT], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bin_chicken_firmware_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCsvTemplate = () => {
    navigator.clipboard.writeText(CSV_EXAMPLE_CONTENT);
    setCopiedCsv(true);
    setTimeout(() => setCopiedCsv(false), 2000);
  };

  const handleExportExistingCustomCsv = () => {
    const customEntries = loadCustomFirmwares();
    const csvData = exportCustomFirmwareToCsv(customEntries);
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bin_chicken_custom_firmwares_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { entries, errors } = parseCustomFirmwareCsv(text);

      if (entries.length === 0) {
        setImportMessage({
          type: 'error',
          text: errors.length > 0 ? errors[0] : 'No valid firmware records found in CSV file.',
        });
        return;
      }

      // Add parsed entries to custom storage
      entries.forEach(entry => {
        addCustomFirmware(entry);
      });

      if (onCustomFirmwareUpdated) {
        onCustomFirmwareUpdated();
      }

      setImportMessage({
        type: 'success',
        text: `Successfully imported ${entries.length} custom firmware profiles! ${errors.length > 0 ? `(${errors.length} warnings)` : ''}`,
      });
    } catch (err: any) {
      setImportMessage({
        type: 'error',
        text: `Failed to read CSV file: ${err.message}`,
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Hidden CSV File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleCsvFileUpload}
        className="hidden"
      />

      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Settings & Preferences</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure app appearance, hardware features, and repository data
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Appearance & Theme */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300">
          Appearance & Theme
        </h3>

        <div className="grid grid-cols-3 gap-2">
          {/* Light Theme */}
          <button
            type="button"
            onClick={() => handleThemeChange('light')}
            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
              settings.theme === 'light'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Sun className="w-5 h-5" />
            <span className="text-xs font-semibold">Light</span>
          </button>

          {/* Dark Theme */}
          <button
            type="button"
            onClick={() => handleThemeChange('dark')}
            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
              settings.theme === 'dark'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Moon className="w-5 h-5" />
            <span className="text-xs font-semibold">Dark</span>
          </button>

          {/* System Theme */}
          <button
            type="button"
            onClick={() => handleThemeChange('system')}
            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
              settings.theme === 'system'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Laptop className="w-5 h-5" />
            <span className="text-xs font-semibold">System</span>
          </button>
        </div>
      </div>

      {/* Section 2: Hardware Features & Emulation Toggles */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300">
          Hardware & Feature Toggles
        </h3>

        {/* Emulation Mode Toggle */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 mt-0.5">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                Virtual ESP32 Emulation
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                Enable software-simulated ESP32 DevKit to test terminal, flashing, and ADC without physical hardware.
              </span>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
            <input
              type="checkbox"
              checked={settings.enableEmulation}
              onChange={(e) => onUpdateSettings({ enableEmulation: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>

        {/* Tips & Hints Toggle */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                Hardware Hints & Tips
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                Show contextual Android OTG setup instructions, bootloader button combination hints, and baud rate tips.
              </span>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
            <input
              type="checkbox"
              checked={settings.enableTips}
              onChange={(e) => onUpdateSettings({ enableTips: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>
      </div>

      {/* Section 3: Custom Firmware CSV Repository Upload */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300">
                Custom Firmware CSV Sync
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Batch import and manage custom firmware repository listings via .CSV
              </p>
            </div>
          </div>
        </div>

        {/* Import Message Feedback */}
        {importMessage && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
              importMessage.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-500/30 text-rose-800 dark:text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {importMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{importMessage.text}</span>
            </div>
            <button
              onClick={() => setImportMessage(null)}
              className="text-xs font-bold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* CSV Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
          >
            <Upload className="w-4 h-4" />
            <span>Upload .CSV File</span>
          </button>

          <button
            type="button"
            onClick={handleExportExistingCustomCsv}
            className="h-10 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Current List to .CSV</span>
          </button>
        </div>

        {/* CSV Format Reference & Template Download */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              CSV Format Specification:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCsvTemplate}
                className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                {copiedCsv ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCsv ? 'Copied' : 'Copy Example'}</span>
              </button>
              <span className="text-slate-400">·</span>
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className="text-[11px] font-mono text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                <span>Template</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto text-[10px] font-mono text-slate-700 dark:text-slate-300 leading-relaxed">
            <p className="text-emerald-600 dark:text-emerald-400 font-bold mb-1">
              Required Columns: name,version,targetChip,offsetHex,description,repoUrl,fileName,fileSize,logoUrl
            </p>
            <pre className="text-slate-600 dark:text-slate-400 whitespace-pre">
{`"Smart Thermostat Node","1.2.0","ESP32","0x10000","PID temperature controller with WiFi telemetry","https://github.com/example/thermostat","thermostat_v1.2.bin","655360","https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/thermometer.svg"
"CAN-Bus Diagnostic Tool","2.1.0","ESP32-S3","0x10000","High-speed TWAI bus sniffer","https://github.com/example/can-sniffer","can_diag_s3.bin","524288","https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/gauge.svg"`}
            </pre>
          </div>
        </div>
      </div>

      {/* Section 4: Application Information & Updates */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300">
          Application Information & Updates
        </h3>

        <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800/80 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Application Name:</span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">bin chicken</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Version:</span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">v2.4.0-stable</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Environment:</span>
            <span className="text-slate-700 dark:text-slate-300 font-mono">Android PWA / Web Serial OTG</span>
          </div>
        </div>

        {/* Check for Updates (Disabled as requested) */}
        <div className="space-y-1.5">
          <button
            type="button"
            disabled
            className="w-full h-11 bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 cursor-not-allowed border border-slate-300 dark:border-slate-700/60"
            title="Check for updates is disabled in this build"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Check for Updates</span>
          </button>
          <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 font-mono">
            OTA updates are disabled in this build · You are running the latest version
          </p>
        </div>

        {/* Replay Closed Beta Splash Screen */}
        {onReplaySplashScreen && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onReplaySplashScreen}
              className="w-full h-10 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs rounded-xl flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-emerald-500" />
              <span>Replay Closed Beta Splash Screen (8s)</span>
            </button>
          </div>
        )}
      </div>

      {/* Developer Attribution & Link */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-mono font-bold text-xs">
              bb
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Created & Maintained by
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Embedded systems & web hardware tooling
              </p>
            </div>
          </div>

          <a
            href="https://bennobox.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-500/10 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 text-xs font-semibold font-mono transition-all group"
          >
            <span>bennobox.dev</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 transition-colors" />
          </a>
        </div>
      </div>
    </div>
  );
};
