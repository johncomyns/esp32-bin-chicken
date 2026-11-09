/**
 * Animated Ibis Splash Screen
 * Displays for 8 seconds on initial application launch (or when replayed from Settings).
 * Features an animated Australian White Ibis ("bin chicken") holding an ESP32,
 * a large prominent Closed Beta notice, and an 8-second progress timer.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldAlert,
  Cpu,
  Lock,
  Radio,
  Sparkles,
  ChevronRight,
  Terminal,
  Activity,
} from 'lucide-react';

interface IbisSplashScreenProps {
  onDismiss: () => void;
  durationSeconds?: number;
}

export const IbisSplashScreen: React.FC<IbisSplashScreenProps> = ({
  onDismiss,
  durationSeconds = 8,
}) => {
  const totalDurationMs = durationSeconds * 1000;
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    startTimeRef.current = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      if (elapsed >= totalDurationMs) {
        setElapsedMs(totalDurationMs);
        clearInterval(interval);
        handleTriggerDismiss();
      } else {
        setElapsedMs(elapsed);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [totalDurationMs]);

  const handleTriggerDismiss = () => {
    setIsFadingOut(true);
    setTimeout(() => {
      onDismiss();
    }, 400); // 400ms fadeout transition
  };

  const progressPercent = Math.min(100, (elapsedMs / totalDurationMs) * 100);
  const secondsRemaining = Math.max(0, ((totalDurationMs - elapsedMs) / 1000)).toFixed(1);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-4 sm:p-6 bg-slate-950 text-slate-100 overflow-hidden select-none transition-opacity duration-400 ${
        isFadingOut ? 'opacity-0 scale-98 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Background Cybernetic Ambient Grid & Radar Pulses */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-sky-500/10 rounded-full blur-3xl" />
        {/* Subtle decorative grid lines */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #10b981 1px, transparent 1px), linear-gradient(to bottom, #10b981 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Top Bar: Security Classification & Environment */}
      <div className="w-full max-w-md flex items-center justify-between text-[11px] font-mono relative z-10 pt-safe">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
          <Lock className="w-3 h-3 text-amber-400" />
          <span className="font-bold tracking-wider uppercase">Confidential Build</span>
        </div>

        <div className="flex items-center gap-2 text-slate-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-[10px]">VER 2.4.0-RC3</span>
        </div>
      </div>

      {/* Center Main Stage: Animated Ibis & Closed Beta Announcement */}
      <div className="w-full max-w-md flex flex-col items-center text-center my-auto relative z-10 py-2">
        {/* Animated Ibis Mascot Display */}
        <div className="relative mb-5 flex items-center justify-center">
          {/* Outer Pulsing Circuit Rings */}
          <div className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full border border-emerald-500/30 animate-circuit-pulse" />
          <div
            className="absolute w-48 h-48 sm:w-56 sm:h-56 rounded-full border border-emerald-500/20 animate-circuit-pulse"
            style={{ animationDelay: '1.2s' }}
          />

          {/* Ibis Mascot Card with Floating Bobbing Motion */}
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-3xl p-1 bg-gradient-to-b from-emerald-500/40 via-emerald-950/40 to-slate-900 border-2 border-emerald-400/50 shadow-2xl shadow-emerald-500/20 animate-ibis-bob overflow-hidden">
            <img
              src="/src/assets/images/ibis_splash_mascot_1794239643579.jpg"
              alt="bin chicken - Australian White Ibis ESP32 Mascot"
              className="w-full h-full object-cover rounded-[22px]"
            />

            {/* Glowing Scanline Overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-400/15 to-transparent h-12 w-full animate-scanline pointer-events-none" />

            {/* Micro Badge */}
            <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-slate-950/80 border border-emerald-500/50 text-[9px] font-mono text-emerald-300 font-bold">
              ESP32-S3
            </div>
          </div>
        </div>

        {/* LED Diagnostic Blinker Bar */}
        <div className="flex items-center gap-3 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-[10px] font-mono text-slate-400 mb-4">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>SYS</span>
          </div>
          <span className="text-slate-700">|</span>
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
            <span>TX/RX</span>
          </div>
          <span className="text-slate-700">|</span>
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>OTG</span>
          </div>
          <span className="text-slate-700">|</span>
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            <span>SIM</span>
          </div>
        </div>

        {/* LARGE CLOSED BETA HEADLINE & MESSAGE */}
        <div className="space-y-2 px-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold tracking-widest uppercase">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            <span>Authorized Testing Only</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white uppercase drop-shadow-sm">
            CLOSED BETA
          </h1>

          <div className="flex items-center justify-center gap-1.5 text-emerald-400 font-mono text-sm font-semibold">
            <span>bin chicken</span>
            <span className="text-slate-500">·</span>
            <span>ESP32 Toolchain</span>
          </div>

          {/* Detailed Closed Beta Notice Card */}
          <div className="mt-3 p-3.5 bg-slate-900/80 border border-slate-800 rounded-2xl text-xs text-slate-300 text-left space-y-2 backdrop-blur-sm shadow-inner">
            <p className="leading-relaxed">
              This application is in an invite-only <strong className="text-white">Closed Beta</strong>. You are evaluating early hardware communication algorithms for Android OTG WebSerial and BLE GATT provisioning.
            </p>
            <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400">
              <div className="flex items-center gap-1.5">
                <Terminal className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>ROM Flasher: v2.4</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Activity className="w-3 h-3 text-sky-400 shrink-0" />
                <span>Diagnostics: Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Area: 8-Second Countdown Timer & Enter Action */}
      <div className="w-full max-w-md space-y-3 relative z-10 pb-safe">
        {/* Progress Bar & Countdown Label */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
              <span>Calibrating ESP32 Subsystems...</span>
            </span>
            <span className="font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
              {secondsRemaining}s
            </span>
          </div>

          {/* Smooth 8-Second Filling Bar */}
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800 p-0.5">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-400 rounded-full transition-all duration-75 shadow-sm shadow-emerald-500/50"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Skip / Enter Early Button */}
        <button
          type="button"
          onClick={handleTriggerDismiss}
          className="w-full h-11 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white font-medium text-xs rounded-xl flex items-center justify-center gap-2 transition-all group"
        >
          <span>Enter Application</span>
          <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
        </button>

        <p className="text-[10px] text-center text-slate-500 font-mono">
          Auto-launching in {secondsRemaining} seconds · Confidential
        </p>
      </div>
    </div>
  );
};
