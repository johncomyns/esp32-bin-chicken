/**
 * Android Material 3 Style Bottom Navigation Bar
 */

import React from 'react';
import { Radio, Terminal, Cpu, SlidersHorizontal, Settings } from 'lucide-react';

export type NavTabId = 'connect' | 'terminal' | 'flasher' | 'ble_gpio' | 'settings';

interface AndroidBottomNavProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  terminalUnreadCount?: number;
  isFlashingActive?: boolean;
}

export const AndroidBottomNav: React.FC<AndroidBottomNavProps> = ({
  activeTab,
  onSelectTab,
  terminalUnreadCount = 0,
  isFlashingActive = false,
}) => {
  const tabs = [
    {
      id: 'connect' as NavTabId,
      label: 'Connect',
      icon: Radio,
      badge: null,
    },
    {
      id: 'terminal' as NavTabId,
      label: 'Terminal',
      icon: Terminal,
      badge: terminalUnreadCount > 0 ? (terminalUnreadCount > 99 ? '99+' : `${terminalUnreadCount}`) : null,
    },
    {
      id: 'flasher' as NavTabId,
      label: 'Flasher',
      icon: Cpu,
      badge: isFlashingActive ? 'LIVE' : null,
    },
    {
      id: 'ble_gpio' as NavTabId,
      label: 'BLE & GPIO',
      icon: SlidersHorizontal,
      badge: null,
    },
    {
      id: 'settings' as NavTabId,
      label: 'Settings',
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/80 pb-safe shadow-lg">
      <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className="flex flex-col items-center justify-center h-full min-h-[48px] relative group transition-colors"
            >
              <div
                className={`relative px-3 py-1 rounded-full transition-all duration-200 flex items-center justify-center ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                {tab.badge && (
                  <span className={`absolute -top-1 -right-2 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                    tab.badge === 'LIVE' ? 'bg-amber-500 text-slate-950 animate-pulse' : 'bg-emerald-500 text-slate-950'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] sm:text-[11px] font-medium tracking-tight mt-1 transition-colors ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-slate-500 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-slate-300'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
