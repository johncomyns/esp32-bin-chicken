/**
 * Terminal Interface for ESP32 Real-Time Debugging & Logging
 */

import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Send, Trash2, Download, ArrowDownCircle, Search, Clock, AlertTriangle, Sparkles, Copy, Check } from 'lucide-react';
import { TerminalEntry, ConnectionMode } from '../types/esp32';
import { parseAnsiToSegments, stripAnsi } from '../utils/ansiParser';
import { detectCrashInLogs } from '../services/crashAnalyzer';

interface TerminalTabProps {
  entries: TerminalEntry[];
  connectionMode: ConnectionMode;
  selectedBaudRate: number;
  onSendCommand: (cmd: string) => void;
  onClearTerminal: () => void;
  onOpenCrashModal: () => void;
  hasCrashDetected: boolean;
}

export const TerminalTab: React.FC<TerminalTabProps> = ({
  entries,
  connectionMode,
  selectedBaudRate,
  onSendCommand,
  onClearTerminal,
  onOpenCrashModal,
  hasCrashDetected,
}) => {
  const [inputText, setInputText] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll on new terminal entries
  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [entries, autoScroll]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    onSendCommand(inputText);
    setCommandHistory(prev => [inputText, ...prev]);
    setHistoryIndex(-1);
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const nextIdx = Math.min(historyIndex + 1, commandHistory.length - 1);
        setHistoryIndex(nextIdx);
        setInputText(commandHistory[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const prevIdx = historyIndex - 1;
        setHistoryIndex(prevIdx);
        setInputText(commandHistory[prevIdx]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInputText('');
      }
    }
  };

  const handleCopyLogs = () => {
    const rawText = entries.map(e => `${showTimestamps ? `[${e.timestamp}] ` : ''}${stripAnsi(e.content)}`).join('\n');
    navigator.clipboard.writeText(rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadLog = () => {
    const rawText = entries.map(e => `${showTimestamps ? `[${e.timestamp}] ` : ''}${stripAnsi(e.content)}`).join('\n');
    const blob = new Blob([rawText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `esp32-terminal-log-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quickMacros = [
    { label: 'help', cmd: 'help' },
    { label: 'sysinfo', cmd: 'sysinfo' },
    { label: 'wifi scan', cmd: 'wifi scan' },
    { label: 'heap', cmd: 'heap' },
    { label: 'gpio status', cmd: 'gpio status' },
    { label: 'restart', cmd: 'restart' },
    { label: 'crash (test)', cmd: 'crash' },
  ];

  const filteredEntries = searchQuery
    ? entries.filter(e => e.content.toLowerCase().includes(searchQuery.toLowerCase()))
    : entries;

  return (
    <div className="flex flex-col h-[calc(100vh-175px)] max-h-[820px] pb-16">
      {/* Top Console Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-t-2xl p-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-950 rounded-lg border border-slate-800 text-xs font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{selectedBaudRate} baud</span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Filter logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-slate-700 w-32 sm:w-44"
            />
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowTimestamps(!showTimestamps)}
            className={`p-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1 ${
              showTimestamps
                ? 'bg-slate-800 text-slate-200 border-slate-700'
                : 'bg-transparent text-slate-500 border-slate-800'
            }`}
            title="Toggle Timestamps"
          >
            <Clock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Time</span>
          </button>

          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`p-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1 ${
              autoScroll
                ? 'bg-slate-800 text-slate-200 border-slate-700'
                : 'bg-transparent text-slate-500 border-slate-800'
            }`}
            title="Auto-scroll"
          >
            <ArrowDownCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Scroll</span>
          </button>

          <button
            onClick={handleCopyLogs}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg transition-colors"
            title="Copy all logs"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={handleDownloadLog}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg transition-colors"
            title="Download log file"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClearTerminal}
            className="p-1.5 bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700 rounded-lg transition-colors"
            title="Clear terminal buffer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Guru Meditation / Crash Alert Banner */}
      {hasCrashDetected && (
        <div className="bg-rose-950/80 border-x border-b border-rose-800/80 px-3.5 py-2 flex items-center justify-between gap-3 text-rose-200 text-xs shrink-0 animate-fadeIn">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <div>
              <span className="font-bold">Guru Meditation / Panic Dump Detected</span>
              <span className="hidden sm:inline text-rose-300/80"> · FreeRTOS kernel panic logged</span>
            </div>
          </div>
          <button
            onClick={onOpenCrashModal}
            className="px-2.5 py-1 bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 shrink-0 transition-transform active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Analyze Dump</span>
          </button>
        </div>
      )}

      {/* Terminal Output Display */}
      <div className="flex-1 bg-slate-950 border-x border-slate-800 p-3 overflow-y-auto font-mono text-xs text-slate-200 select-text leading-relaxed">
        {filteredEntries.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center">
            <Terminal className="w-10 h-10 mb-2 opacity-30 text-emerald-400" />
            <p className="font-semibold text-slate-400">Terminal Ready</p>
            <p className="text-[11px] mt-1 max-w-xs">
              {connectionMode === 'disconnected'
                ? 'Connect an ESP32 via USB OTG or Bluetooth to monitor live serial output.'
                : 'Waiting for device transmission. Send a command below to begin.'}
            </p>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const segments = parseAnsiToSegments(entry.content);

            return (
              <div key={entry.id} className="py-0.5 break-all whitespace-pre-wrap flex items-start gap-2">
                {showTimestamps && (
                  <span className="text-slate-600 select-none text-[10px] shrink-0 font-mono pt-0.5">
                    {entry.timestamp}
                  </span>
                )}
                <div className="flex-1">
                  {segments.map((seg, i) => (
                    <span
                      key={i}
                      className={`${seg.className} ${seg.bold ? 'font-bold' : ''} ${seg.italic ? 'italic' : ''}`}
                    >
                      {seg.text}
                    </span>
                  ))}
                </div>
              </div>
            );
          })
        )}
        <div ref={terminalEndRef} />
      </div>

      {/* Quick Macro Bar */}
      <div className="bg-slate-900 border-x border-slate-800 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto shrink-0 no-scrollbar">
        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider shrink-0 mr-1">Macros:</span>
        {quickMacros.map((macro) => (
          <button
            key={macro.cmd}
            type="button"
            onClick={() => onSendCommand(macro.cmd)}
            className="px-2 py-0.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-[11px] font-mono rounded whitespace-nowrap transition-colors"
          >
            {macro.label}
          </button>
        ))}
      </div>

      {/* Bottom Input Command Line */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 border border-slate-800 rounded-b-2xl p-2 flex items-center gap-2 shrink-0"
      >
        <div className="flex items-center gap-1 pl-2 text-emerald-400 font-mono text-xs font-bold select-none">
          <span>&gt;</span>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={connectionMode === 'disconnected' ? 'Connect device to send commands...' : 'Enter command (e.g. sysinfo, wifi scan)...'}
          disabled={connectionMode === 'disconnected'}
          className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-500 font-mono text-xs focus:outline-none disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || connectionMode === 'disconnected'}
          className="h-9 px-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-transform active:scale-95 disabled:opacity-40"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
