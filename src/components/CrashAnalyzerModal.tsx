/**
 * ESP32 Crash Log & Guru Meditation Analyzer Modal
 */

import React from 'react';
import { AlertTriangle, X, CheckCircle2, Cpu, Wrench, FileCode, Lightbulb } from 'lucide-react';
import { CrashReport } from '../services/crashAnalyzer';

interface CrashAnalyzerModalProps {
  report: CrashReport | null;
  onClose: () => void;
}

export const CrashAnalyzerModal: React.FC<CrashAnalyzerModalProps> = ({ report, onClose }) => {
  if (!report) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Guru Meditation Crash Analyzer</h3>
              <p className="text-[11px] text-slate-400">FreeRTOS Kernel Exception Diagnostic</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs text-slate-300">
          {/* Summary Box */}
          <div className="bg-rose-950/40 border border-rose-800/60 rounded-2xl p-4">
            <span className="text-[10px] uppercase font-mono font-bold text-rose-400 block tracking-wider">
              Exception Type
            </span>
            <h4 className="text-sm font-bold text-rose-200 mt-0.5">{report.cause}</h4>
            <p className="text-slate-300 mt-1 leading-relaxed text-[11px]">{report.causeDescription}</p>
          </div>

          {/* Faulting Addresses Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-mono text-slate-500 uppercase block">Program Counter (PC)</span>
              <span className="font-mono font-bold text-emerald-400 text-sm mt-0.5 block">{report.programCounter}</span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Instruction crashing</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-mono text-slate-500 uppercase block">Exception Address (EXCVADDR)</span>
              <span className="font-mono font-bold text-rose-400 text-sm mt-0.5 block">{report.exceptionAddress}</span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Faulting memory accessed</span>
            </div>
          </div>

          {/* Decoded Call Stack / Backtrace */}
          {report.backtrace.length > 0 && (
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5 font-semibold">
                Execution Backtrace Frames:
              </span>
              <div className="space-y-1 font-mono text-[11px]">
                {report.backtrace.map((frame, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-slate-300">
                    <span className="text-slate-600">#{idx}</span>
                    <span className="text-sky-400">{frame}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Probable Cause & Recommended Code Fixes */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <h5 className="font-bold text-slate-200 flex items-center gap-1.5 text-xs">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span>Recommended Solutions:</span>
            </h5>
            <ul className="space-y-2 text-[11px] text-slate-300">
              {report.recommendedFixes.map((fix, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{fix}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
