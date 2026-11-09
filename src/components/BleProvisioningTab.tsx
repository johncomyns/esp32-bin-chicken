/**
 * BLE WiFi Provisioning & GPIO Studio
 */

import React, { useState, useEffect, useRef } from 'react';
import { Bluetooth, Wifi, SlidersHorizontal, Lock, CheckCircle2, RefreshCw, Send, Activity, Gauge, TrendingUp, Play, Pause } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { ConnectionMode, GpioPinState, WifiNetworkScanResult } from '../types/esp32';

interface BleProvisioningTabProps {
  connectionMode: ConnectionMode;
  pins: GpioPinState[];
  onToggleGpio: (pin: number, currentVal: number) => void;
  onProvisionWifi: (ssid: string, pass: string) => Promise<{ success: boolean; ip: string; message: string }>;
  isProvisioning: boolean;
}

interface AdcHistoryPoint {
  time: string;
  gpio34: number;
  gpio35: number;
  volt34: number;
  volt35: number;
}

export const BleProvisioningTab: React.FC<BleProvisioningTabProps> = ({
  connectionMode,
  pins,
  onToggleGpio,
  onProvisionWifi,
  isProvisioning,
}) => {
  const [selectedSsid, setSelectedSsid] = useState('Office_Lab_IoT');
  const [wifiPassword, setWifiPassword] = useState('');
  const [provisionResult, setProvisionResult] = useState<{ success: boolean; ip: string; message: string } | null>(null);
  const [isScanningWifi, setIsScanningWifi] = useState(false);
  const [isLiveStreamActive, setIsLiveStreamActive] = useState(true);

  // ADC rolling historical telemetry points for Recharts waveform
  const [adcHistory, setAdcHistory] = useState<AdcHistoryPoint[]>([]);

  const pin34 = pins.find(p => p.pin === 34);
  const pin35 = pins.find(p => p.pin === 35);

  const val34 = pin34 ? pin34.value : 1840;
  const val35 = pin35 ? pin35.value : 2450;
  const volt34 = parseFloat(((val34 * 3.3) / 4095).toFixed(2));
  const volt35 = parseFloat(((val35 * 3.3) / 4095).toFixed(2));

  // Update rolling ADC history when pin values update
  useEffect(() => {
    if (!isLiveStreamActive) return;

    const now = new Date();
    const timeLabel = `${now.getSeconds()}.${Math.floor(now.getMilliseconds() / 100)}s`;

    setAdcHistory(prev => {
      const nextPoint: AdcHistoryPoint = {
        time: timeLabel,
        gpio34: val34,
        gpio35: val35,
        volt34,
        volt35,
      };
      const updated = [...prev, nextPoint];
      return updated.length > 18 ? updated.slice(updated.length - 18) : updated;
    });
  }, [val34, val35, volt34, volt35, isLiveStreamActive]);

  const [scannedNetworks, setScannedNetworks] = useState<WifiNetworkScanResult[]>([
    { ssid: 'Office_Lab_IoT', rssi: -48, channel: 6, authMode: 'WPA2_PSK' },
    { ssid: 'Android_Hotspot_5G', rssi: -54, channel: 1, authMode: 'WPA_WPA2_PSK' },
    { ssid: 'Makerspace_WiFi', rssi: -67, channel: 11, authMode: 'WPA2_PSK' },
    { ssid: 'SmartHome_Gateway', rssi: -74, channel: 3, authMode: 'WPA2_PSK' },
    { ssid: 'Guest_Network', rssi: -82, channel: 9, authMode: 'OPEN' },
  ]);

  const handleScanWifi = () => {
    setIsScanningWifi(true);
    setTimeout(() => {
      setIsScanningWifi(false);
    }, 800);
  };

  const handleStartProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSsid) return;

    try {
      const res = await onProvisionWifi(selectedSsid, wifiPassword);
      setProvisionResult(res);
    } catch (err: any) {
      setProvisionResult({
        success: false,
        ip: '0.0.0.0',
        message: err.message || 'Provisioning failed',
      });
    }
  };

  // Build Recharts Gauge data for semicircle speedometers
  const getGaugeData = (currentVal: number) => {
    const clamped = Math.max(0, Math.min(4095, currentVal));
    return [
      { name: 'Active', value: clamped },
      { name: 'Remaining', value: 4095 - clamped },
    ];
  };

  const gaugeData34 = getGaugeData(val34);
  const gaugeData35 = getGaugeData(val35);

  return (
    <div className="space-y-4 pb-20">
      {/* Tab Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <Bluetooth className="w-4 h-4 text-sky-400" />
          <span>BLE WiFi Provisioning & ADC Studio</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
          Configure ESP32 network credentials wirelessly over Bluetooth Low Energy, view Recharts visual analog gauges, and monitor live pin states.
        </p>
      </div>

      {/* Visual Recharts Gauge Chart for ADC Pins (GPIO 34 & 35) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <Gauge className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                ADC Analog Gauges (Recharts)
              </h3>
              <p className="text-[11px] text-slate-400">Real-time voltage & raw ADC count telemetry</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLiveStreamActive(!isLiveStreamActive)}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg border flex items-center gap-1.5 transition-colors ${
              isLiveStreamActive
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {isLiveStreamActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isLiveStreamActive ? 'Live Stream' : 'Paused'}</span>
          </button>
        </div>

        {/* Dual Semicircle Recharts Gauges Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Gauge 1: GPIO 34 (ADC1_CH6) */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col items-center relative overflow-hidden">
            <div className="w-full flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-emerald-400">GPIO 34 (ADC1_CH6)</span>
              <span className="text-[10px] text-slate-400">12-bit SAR ADC</span>
            </div>

            {/* Semicircle Gauge using Recharts PieChart */}
            <div className="w-full h-36 relative flex items-center justify-center -mb-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gaugeData34}
                    cx="50%"
                    cy="80%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={54}
                    outerRadius={74}
                    paddingAngle={2}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    <Cell fill="#10b981" /> {/* Emerald Active */}
                    <Cell fill="#1e293b" /> {/* Slate Remaining */}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Gauge Center Readout */}
              <div className="absolute top-[48%] flex flex-col items-center">
                <span className="text-xl font-mono font-bold text-slate-100 tracking-tight">
                  {volt34.toFixed(2)} V
                </span>
                <span className="text-[10px] font-mono text-emerald-400 font-semibold">
                  {val34} / 4095
                </span>
              </div>
            </div>

            {/* Gauge Bottom Scale */}
            <div className="w-full flex items-center justify-between text-[10px] font-mono text-slate-500 px-3">
              <span>0.0 V</span>
              <span className="text-slate-400">1.65 V</span>
              <span>3.3 V</span>
            </div>
          </div>

          {/* Gauge 2: GPIO 35 (ADC1_CH7) */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-col items-center relative overflow-hidden">
            <div className="w-full flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-sky-400">GPIO 35 (ADC1_CH7)</span>
              <span className="text-[10px] text-slate-400">12-bit SAR ADC</span>
            </div>

            {/* Semicircle Gauge using Recharts PieChart */}
            <div className="w-full h-36 relative flex items-center justify-center -mb-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gaugeData35}
                    cx="50%"
                    cy="80%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={54}
                    outerRadius={74}
                    paddingAngle={2}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    <Cell fill="#38bdf8" /> {/* Sky Active */}
                    <Cell fill="#1e293b" /> {/* Slate Remaining */}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Gauge Center Readout */}
              <div className="absolute top-[48%] flex flex-col items-center">
                <span className="text-xl font-mono font-bold text-slate-100 tracking-tight">
                  {volt35.toFixed(2)} V
                </span>
                <span className="text-[10px] font-mono text-sky-400 font-semibold">
                  {val35} / 4095
                </span>
              </div>
            </div>

            {/* Gauge Bottom Scale */}
            <div className="w-full flex items-center justify-between text-[10px] font-mono text-slate-500 px-3">
              <span>0.0 V</span>
              <span className="text-slate-400">1.65 V</span>
              <span>3.3 V</span>
            </div>
          </div>
        </div>

        {/* Real-time Fluctuation AreaChart */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Real-Time Analog Fluctuation Waveform</span>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-mono">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> GPIO 34
              </span>
              <span className="flex items-center gap-1 text-sky-400">
                <span className="w-2 h-2 rounded-full bg-sky-400" /> GPIO 35
              </span>
            </div>
          </div>

          <div className="w-full h-32">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={adcHistory} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="color34" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="color35" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#475569" fontSize={9} tickLine={false} />
                <YAxis domain={[0, 4095]} stroke="#475569" fontSize={9} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                  }}
                  formatter={(value: any, name: any) => [
                    `${value} counts (${((Number(value) * 3.3) / 4095).toFixed(2)} V)`,
                    name === 'gpio34' ? 'GPIO 34' : 'GPIO 35',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="gpio34"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#color34)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="gpio35"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#color35)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Section 2: WiFi Provisioning Over BLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            <span>WiFi Provisioning via BLE</span>
          </h3>

          <button
            type="button"
            onClick={handleScanWifi}
            disabled={isScanningWifi}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${isScanningWifi ? 'animate-spin' : ''}`} />
            <span>{isScanningWifi ? 'Scanning...' : 'Scan APs'}</span>
          </button>
        </div>

        {/* Network Selection List */}
        <div className="space-y-1.5 max-h-44 overflow-y-auto mb-4 pr-1">
          {scannedNetworks.map((net) => {
            const isSelected = selectedSsid === net.ssid;
            return (
              <div
                key={net.ssid}
                onClick={() => setSelectedSsid(net.ssid)}
                className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-slate-100'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Wifi className={`w-4 h-4 ${isSelected ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <div>
                    <span className="text-xs font-semibold block">{net.ssid}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      CH {net.channel} · {net.authMode}
                    </span>
                  </div>
                </div>

                <div className="text-right font-mono text-[11px]">
                  <span className={net.rssi > -60 ? 'text-emerald-400' : net.rssi > -75 ? 'text-amber-400' : 'text-slate-400'}>
                    {net.rssi} dBm
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Provisioning Form */}
        <form onSubmit={handleStartProvision} className="space-y-3 pt-3 border-t border-slate-800/80">
          <div>
            <label className="text-[11px] font-medium text-slate-400 block mb-1">Target Network (SSID)</label>
            <input
              type="text"
              value={selectedSsid}
              onChange={(e) => setSelectedSsid(e.target.value)}
              placeholder="e.g. MyWiFiNetwork"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-slate-400 block mb-1">WiFi Password (WPA2/WPA3)</label>
            <div className="relative">
              <input
                type="password"
                value={wifiPassword}
                onChange={(e) => setWifiPassword(e.target.value)}
                placeholder="Enter WPA password..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-8 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
              <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <button
            type="submit"
            disabled={!selectedSsid || isProvisioning}
            className="w-full h-11 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
          >
            <Send className="w-4 h-4" />
            <span>{isProvisioning ? 'Sending Credentials over BLE...' : 'Send WiFi Credentials over BLE'}</span>
          </button>
        </form>

        {/* Provisioning Result */}
        {provisionResult && (
          <div className={`mt-3 p-3 rounded-xl border text-xs ${
            provisionResult.success
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>{provisionResult.message}</span>
            </div>
            {provisionResult.success && (
              <p className="mt-1 font-mono text-[11px] text-slate-300">
                Assigned IP: <strong className="text-emerald-400">{provisionResult.ip}</strong>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Section 3: Digital GPIO Controller */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-3">
          <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
          <span>Digital GPIO Output Controls</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {pins.filter(p => p.mode !== 'ADC').map((pin) => {
            const isOutput = pin.mode === 'OUTPUT';

            return (
              <div
                key={pin.pin}
                className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono font-bold flex items-center justify-center text-slate-300">
                    {pin.pin}
                  </span>
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">{pin.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{pin.mode}</span>
                  </div>
                </div>

                {isOutput && (
                  <button
                    type="button"
                    onClick={() => onToggleGpio(pin.pin, pin.value)}
                    className={`px-3 py-1 text-xs font-mono font-bold rounded-lg border transition-all ${
                      pin.value === 1
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm shadow-emerald-500/20'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {pin.value === 1 ? 'HIGH (1)' : 'LOW (0)'}
                  </button>
                )}

                {!isOutput && (
                  <span className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-300 font-mono text-xs rounded-lg">
                    {pin.value === 1 ? 'HIGH' : 'LOW'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

