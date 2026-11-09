/**
 * ESP32 Android Flasher & Tool - Main Application
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AndroidHeader } from './components/AndroidHeader';
import { AndroidBottomNav, NavTabId } from './components/AndroidBottomNav';
import { ConnectTab } from './components/ConnectTab';
import { TerminalTab } from './components/TerminalTab';
import { FlasherTab } from './components/FlasherTab';
import { BleProvisioningTab } from './components/BleProvisioningTab';
import { SettingsTab } from './components/SettingsTab';
import { CrashAnalyzerModal } from './components/CrashAnalyzerModal';
import { HelpGuideModal } from './components/HelpGuideModal';
import { IbisSplashScreen } from './components/IbisSplashScreen';

import { ConnectionMode, EspChipFamily, EspChipInfo, FlashOptions, FlashPartition, FlashProgressState, GpioPinState, TerminalEntry } from './types/esp32';
import { WebSerialPort } from './types/web-hardware';
import { HardwareSimulator } from './services/hardwareSimulator';
import { BleManager } from './services/bleManager';
import { EspFlasher } from './services/espFlasher';
import { CrashReport, detectCrashInLogs } from './services/crashAnalyzer';
import { PRESET_FIRMWARES } from './utils/sampleFirmware';
import { AppSettings, loadAppSettings, saveAppSettings, applyThemeToDocument } from './services/appSettings';

export default function App() {
  // Navigation & Frame Mode
  const [activeTab, setActiveTab] = useState<NavTabId>('connect');
  const [isFrameMode, setIsFrameMode] = useState<boolean>(true);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [crashReport, setCrashReport] = useState<CrashReport | null>(null);
  const [showSplashScreen, setShowSplashScreen] = useState<boolean>(true);

  // App Settings (Theme, Emulation, Tips)
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());

  // Apply Theme to Document root on mount & setting change
  useEffect(() => {
    applyThemeToDocument(settings.theme);
  }, [settings.theme]);

  const handleUpdateSettings = (newPartial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newPartial };
      saveAppSettings(updated);
      return updated;
    });
  };

  // Hardware Connection State
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('disconnected');
  const [chipInfo, setChipInfo] = useState<EspChipInfo | null>(null);
  const [selectedBaudRate, setSelectedBaudRate] = useState<number>(115200);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Terminal & Crash Detection
  const [terminalEntries, setTerminalEntries] = useState<TerminalEntry[]>([]);
  const [terminalUnreadCount, setTerminalUnreadCount] = useState<number>(0);

  // GPIO States
  const [pins, setPins] = useState<GpioPinState[]>([
    { pin: 2, name: 'GPIO 2 (LED)', mode: 'OUTPUT', value: 0, isInternalLed: true },
    { pin: 4, name: 'GPIO 4 (Relay)', mode: 'OUTPUT', value: 0 },
    { pin: 18, name: 'GPIO 18 (SCK)', mode: 'OUTPUT', value: 0 },
    { pin: 19, name: 'GPIO 19 (MISO)', mode: 'INPUT', value: 1 },
    { pin: 21, name: 'GPIO 21 (SDA)', mode: 'OUTPUT', value: 1 },
    { pin: 22, name: 'GPIO 22 (SCL)', mode: 'OUTPUT', value: 1 },
    { pin: 34, name: 'GPIO 34 (ADC1_CH6)', mode: 'ADC', value: 1840 },
    { pin: 35, name: 'GPIO 35 (ADC1_CH7)', mode: 'ADC', value: 2450 },
  ]);

  // Firmware Partitions & Flasher State
  const [partitions, setPartitions] = useState<FlashPartition[]>([]);
  const [flashProgress, setFlashProgress] = useState<FlashProgressState>({
    isFlashing: false,
    phase: 'idle',
    currentPartitionIndex: 0,
    totalPartitions: 0,
    currentPartitionName: '',
    overallPercent: 0,
    bytesWritten: 0,
    totalBytes: 0,
    writeSpeedKbps: 0,
    elapsedSeconds: 0,
    logLines: [],
  });

  // Services References
  const simulatorRef = useRef<HardwareSimulator | null>(null);
  const bleManagerRef = useRef<BleManager | null>(null);
  const activeSerialPortRef = useRef<WebSerialPort | null>(null);
  const flasherRef = useRef<EspFlasher | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);

  // Initialize BLE Manager and load default firmware preset
  useEffect(() => {
    bleManagerRef.current = new BleManager();

    // Pre-populate with MicroPython preset so user has something ready to flash right away
    const defaultPreset = PRESET_FIRMWARES[0];
    const data = defaultPreset.generateData();
    setPartitions([
      {
        id: `preset-${defaultPreset.id}`,
        name: defaultPreset.name,
        offsetHex: defaultPreset.recommendedOffset,
        offset: parseInt(defaultPreset.recommendedOffset, 16),
        fileName: `${defaultPreset.id}.bin`,
        fileSize: data.length,
        data,
        enabled: true,
        status: 'idle',
        progress: 0,
      },
    ]);
  }, []);

  // Append new text line to terminal and check for crash dumps
  const appendTerminalEntry = useCallback((content: string, type: TerminalEntry['type'] = 'rx') => {
    const now = new Date();
    const timestamp = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    const newEntry: TerminalEntry = {
      id: `term-${Date.now()}-${Math.random()}`,
      timestamp,
      type,
      content,
    };

    setTerminalEntries(prev => {
      // Keep last 600 entries for smooth mobile performance
      const updated = [...prev, newEntry];
      return updated.length > 600 ? updated.slice(updated.length - 600) : updated;
    });

    // Check for FreeRTOS Guru Meditation crash log
    const crash = detectCrashInLogs(content);
    if (crash) {
      setCrashReport(crash);
    }
  }, []);

  // Update unread count when terminal receives messages while not focused
  useEffect(() => {
    if (activeTab === 'terminal') {
      setTerminalUnreadCount(0);
    }
  }, [activeTab]);

  // Connect to Virtual Simulator
  const handleConnectVirtual = (family: EspChipFamily = 'ESP32') => {
    handleDisconnect();
    setIsConnecting(true);
    setErrorMessage(null);

    const sim = new HardwareSimulator(family);
    simulatorRef.current = sim;

    sim.setCallbacks(
      (chunk) => {
        appendTerminalEntry(chunk, 'rx');
        if (activeTab !== 'terminal') {
          setTerminalUnreadCount(prev => prev + 1);
        }
      },
      (newPins) => {
        setPins(newPins);
      }
    );

    setTimeout(() => {
      sim.start();
      setConnectionMode('virtual');
      setChipInfo(sim.getChipInfo());
      setPins(sim.pins);
      setIsConnecting(false);
      appendTerminalEntry(`[SYSTEM] Virtual ${family} DevKit initialized and running FreeRTOS v10.5.1`, 'system');
    }, 400);
  };

  // Connect via Web Serial (USB OTG)
  const handleConnectUsb = async () => {
    setErrorMessage(null);
    if (!navigator.serial) {
      setErrorMessage(
        'Web Serial API is not supported on this browser. On Android Chrome, you can enable "chrome://flags#enable-web-serial-on-android", or launch the Virtual ESP32 Board emulator.'
      );
      return;
    }

    try {
      setIsConnecting(true);
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: selectedBaudRate });
      activeSerialPortRef.current = port;
      setConnectionMode('usb-serial');

      // Set default chip info for serial
      setChipInfo({
        family: 'ESP32',
        model: 'ESP32 (USB Serial OTG)',
        revision: 3.1,
        macAddress: '30:AE:A4:7B:12:08',
        flashSizeMb: 4,
        cpuFreqMhz: 240,
        crystalFreqMhz: 40,
        features: ['USB-UART Bridge', 'WiFi 802.11b/g/n', 'BLE v4.2', 'Dual-Core Xtensa'],
        voltage: 3.3,
        freeHeapKb: 288,
      });

      appendTerminalEntry(`[SYSTEM] USB Serial OTG port opened successfully at ${selectedBaudRate} baud.`, 'system');

      // Start reading serial stream loop
      readSerialLoop(port);
      setIsConnecting(false);
    } catch (err: any) {
      setIsConnecting(false);
      if (err.name !== 'NotFoundError') {
        setErrorMessage(`USB Serial connection failed: ${err.message}`);
      }
    }
  };

  const readSerialLoop = async (port: WebSerialPort) => {
    try {
      if (!port.readable) return;
      const reader = port.readable.getReader();
      serialReaderRef.current = reader;
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          const text = decoder.decode(value);
          appendTerminalEntry(text, 'rx');
        }
      }
    } catch (err: any) {
      console.warn('Serial stream read error or closed:', err);
    }
  };

  // Connect via Web Bluetooth (BLE)
  const handleConnectBle = async () => {
    setErrorMessage(null);
    setIsConnecting(true);

    if (!navigator.bluetooth) {
      // Offer simulated BLE connection
      setTimeout(() => {
        setIsConnecting(false);
        const simBle = bleManagerRef.current?.connectSimulated('ESP32_SmartNode_A48F');
        if (simBle) {
          setConnectionMode('ble');
          setChipInfo({
            family: 'ESP32',
            model: 'ESP32 BLE SmartNode (Simulated)',
            revision: 3.1,
            macAddress: '30:AE:A4:8F:2B:64',
            flashSizeMb: 4,
            cpuFreqMhz: 240,
            crystalFreqMhz: 40,
            features: ['Nordic UART Service (NUS)', 'WiFi Provisioning', 'BLE 4.2'],
            voltage: 3.3,
            freeHeapKb: 294,
          });
          appendTerminalEntry('[SYSTEM] Connected to ESP32 over Bluetooth Low Energy (NUS UUID: 6e400001)', 'system');
        }
      }, 500);
      return;
    }

    try {
      if (!bleManagerRef.current) bleManagerRef.current = new BleManager();
      bleManagerRef.current.setCallbacks(
        (text) => appendTerminalEntry(text, 'rx'),
        () => handleDisconnect()
      );

      const device = await bleManagerRef.current.requestAndConnect();
      setConnectionMode('ble');
      setChipInfo({
        family: 'ESP32',
        model: `${device.name} (BLE)`,
        revision: 3.1,
        macAddress: '30:AE:A4:BLE-GATT',
        flashSizeMb: 4,
        cpuFreqMhz: 240,
        crystalFreqMhz: 40,
        features: ['Nordic UART Service', 'WiFi Provisioning GATT'],
        voltage: 3.3,
        freeHeapKb: 290,
      });
      setIsConnecting(false);
      appendTerminalEntry(`[SYSTEM] Connected to BLE device: ${device.name}`, 'system');
    } catch (err: any) {
      setIsConnecting(false);
      if (err.name !== 'NotFoundError') {
        setErrorMessage(`BLE connection error: ${err.message}`);
      }
    }
  };

  // Disconnect active device
  const handleDisconnect = () => {
    if (simulatorRef.current) {
      simulatorRef.current.stop();
      simulatorRef.current = null;
    }

    if (bleManagerRef.current) {
      bleManagerRef.current.disconnect();
    }

    if (serialReaderRef.current) {
      try {
        serialReaderRef.current.cancel();
      } catch (e) {
        // ignore
      }
      serialReaderRef.current = null;
    }

    if (activeSerialPortRef.current) {
      try {
        activeSerialPortRef.current.close();
      } catch (e) {
        // ignore
      }
      activeSerialPortRef.current = null;
    }

    setConnectionMode('disconnected');
    setChipInfo(null);
    appendTerminalEntry('[SYSTEM] Device disconnected.', 'system');
  };

  // Send command from terminal
  const handleSendCommand = async (cmd: string) => {
    appendTerminalEntry(`> ${cmd}`, 'tx');

    if (connectionMode === 'virtual' && simulatorRef.current) {
      simulatorRef.current.handleInput(cmd);
      return;
    }

    if (connectionMode === 'ble' && bleManagerRef.current) {
      await bleManagerRef.current.writeText(cmd + '\n');
      return;
    }

    if (connectionMode === 'usb-serial' && activeSerialPortRef.current) {
      const encoder = new TextEncoder();
      const writer = activeSerialPortRef.current.writable?.getWriter();
      if (writer) {
        await writer.write(encoder.encode(cmd + '\r\n'));
        writer.releaseLock();
      }
    }
  };

  // Reset ESP32 chip (EN pulse or Bootloader combo)
  const handleResetChip = async (intoBootloader: boolean) => {
    if (connectionMode === 'virtual' && simulatorRef.current) {
      simulatorRef.current.reset(intoBootloader);
      appendTerminalEntry(
        intoBootloader
          ? '[SYSTEM] Resetting virtual ESP32 into ROM Download Bootloader...'
          : '[SYSTEM] Hardware reset asserted on EN line.',
        'system'
      );
      return;
    }

    if (connectionMode === 'usb-serial' && activeSerialPortRef.current) {
      const flasher = new EspFlasher(activeSerialPortRef.current, null, false);
      if (intoBootloader) {
        await flasher.enterBootloaderMode();
        appendTerminalEntry('[SYSTEM] Asserted DTR/RTS combo to enter ROM Download Mode (IO0=LOW, EN cycle).', 'system');
      } else {
        await flasher.hardReset();
        appendTerminalEntry('[SYSTEM] Reset pulse asserted on RTS/EN line.', 'system');
      }
    }
  };

  // Toggle GPIO Pin (digital output)
  const handleToggleGpio = (pinNumber: number, currentVal: number) => {
    const newVal = currentVal === 1 ? 0 : 1;
    handleSendCommand(`gpio write ${pinNumber} ${newVal}`);

    setPins(prev =>
      prev.map(p => (p.pin === pinNumber ? { ...p, value: newVal } : p))
    );
  };

  // WiFi Provisioning over BLE
  const handleProvisionWifi = async (ssid: string, pass: string) => {
    if (bleManagerRef.current) {
      return await bleManagerRef.current.provisionWifi(ssid, pass);
    }
    // Fallback simulation
    await new Promise(r => setTimeout(r, 1000));
    return {
      success: true,
      ip: '192.168.1.142',
      message: `Provisioned WiFi "${ssid}". ESP32 connected!`,
    };
  };

  // Start flashing firmware
  const handleStartFlashing = async (options: FlashOptions) => {
    setFlashProgress({
      isFlashing: true,
      phase: 'syncing',
      currentPartitionIndex: 1,
      totalPartitions: partitions.filter(p => p.enabled).length,
      currentPartitionName: '',
      overallPercent: 0,
      bytesWritten: 0,
      totalBytes: 0,
      writeSpeedKbps: 0,
      elapsedSeconds: 0,
      logLines: ['Initializing ESP Bootloader engine...'],
    });

    const isVirtual = connectionMode === 'virtual' || connectionMode === 'disconnected';
    const flasher = new EspFlasher(
      activeSerialPortRef.current,
      simulatorRef.current || new HardwareSimulator(options.chipFamily),
      isVirtual
    );
    flasherRef.current = flasher;

    try {
      await flasher.flashPartitions(partitions, options, (updatedState) => {
        setFlashProgress(prev => ({
          ...prev,
          ...updatedState,
          logLines: updatedState.logLines
            ? [...prev.logLines, ...updatedState.logLines].slice(-25)
            : prev.logLines,
        }));
      });

      appendTerminalEntry('[SYSTEM] Firmware flashing operation finished successfully!', 'system');
    } catch (err: any) {
      console.error('Flashing failed:', err);
      setFlashProgress(prev => ({
        ...prev,
        isFlashing: false,
        phase: 'failed',
        errorMessage: err.message,
        logLines: [...prev.logLines, `[ERROR] ${err.message}`],
      }));
    }
  };

  const handleCancelFlashing = () => {
    if (flasherRef.current) {
      flasherRef.current.cancel();
    }
    setFlashProgress(prev => ({
      ...prev,
      isFlashing: false,
      phase: 'idle',
    }));
  };

  return (
    <div className="min-h-screen bg-slate-200 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-start p-0 sm:p-4 select-none font-sans transition-colors duration-200">
      {/* Container: Toggles between authentic Android Smartphone Mockup frame and responsive canvas */}
      <div
        className={`w-full transition-all duration-300 relative flex flex-col ${
          isFrameMode
            ? 'max-w-[430px] sm:my-4 sm:rounded-[44px] sm:border-[8px] sm:border-slate-800 sm:shadow-2xl sm:shadow-black/80 overflow-hidden sm:min-h-[860px] bg-slate-50 dark:bg-slate-950'
            : 'max-w-5xl mx-auto min-h-screen bg-slate-50 dark:bg-slate-950'
        }`}
      >
        {/* Android Phone Speaker / Camera Notch (in frame mode) */}
        {isFrameMode && (
          <div className="hidden sm:flex justify-center items-center h-4 w-full bg-slate-200 dark:bg-slate-900/90 pt-1">
            <div className="w-20 h-3.5 bg-black rounded-full flex items-center justify-end px-2">
              <div className="w-2 h-2 rounded-full bg-slate-900 border border-slate-700/60" />
            </div>
          </div>
        )}

        {/* Android System Status Bar & Header */}
        <AndroidHeader
          connectionMode={connectionMode}
          chipInfo={chipInfo}
          isFrameMode={isFrameMode}
          onToggleFrameMode={() => setIsFrameMode(!isFrameMode)}
          onOpenHelp={() => setIsHelpOpen(true)}
          onOpenSettings={() => setActiveTab('settings')}
          onDisconnect={handleDisconnect}
        />

        {/* Tab Content Viewport */}
        <main className="flex-1 p-3.5 overflow-y-auto">
          {activeTab === 'connect' && (
            <ConnectTab
              connectionMode={connectionMode}
              chipInfo={chipInfo}
              selectedBaudRate={selectedBaudRate}
              onSelectBaudRate={setSelectedBaudRate}
              onConnectUsb={handleConnectUsb}
              onConnectBle={handleConnectBle}
              onConnectVirtual={handleConnectVirtual}
              onDisconnect={handleDisconnect}
              onResetChip={handleResetChip}
              isConnecting={isConnecting}
              errorMessage={errorMessage}
              enableEmulation={settings.enableEmulation}
              enableTips={settings.enableTips}
            />
          )}

          {activeTab === 'terminal' && (
            <TerminalTab
              entries={terminalEntries}
              connectionMode={connectionMode}
              selectedBaudRate={selectedBaudRate}
              onSendCommand={handleSendCommand}
              onClearTerminal={() => setTerminalEntries([])}
              onOpenCrashModal={() => crashReport && setCrashReport(crashReport)}
              hasCrashDetected={!!crashReport}
            />
          )}

          {activeTab === 'flasher' && (
            <FlasherTab
              connectionMode={connectionMode}
              chipFamily={chipInfo ? chipInfo.family : 'ESP32'}
              partitions={partitions}
              onUpdatePartitions={setPartitions}
              onStartFlashing={handleStartFlashing}
              onCancelFlashing={handleCancelFlashing}
              progressState={flashProgress}
              onNavigateToTerminal={() => setActiveTab('terminal')}
            />
          )}

          {activeTab === 'ble_gpio' && (
            <BleProvisioningTab
              connectionMode={connectionMode}
              pins={pins}
              onToggleGpio={handleToggleGpio}
              onProvisionWifi={handleProvisionWifi}
              isProvisioning={false}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onReplaySplashScreen={() => setShowSplashScreen(true)}
            />
          )}
        </main>

        {/* Android Bottom Navigation */}
        <AndroidBottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          terminalUnreadCount={terminalUnreadCount}
          isFlashingActive={flashProgress.isFlashing}
        />

        {/* Guru Meditation Crash Diagnostic Modal */}
        <CrashAnalyzerModal
          report={crashReport}
          onClose={() => setCrashReport(null)}
        />

        {/* Android OTG Hardware & Flashing Guide Modal */}
        {isHelpOpen && (
          <HelpGuideModal onClose={() => setIsHelpOpen(false)} />
        )}

        {/* Animated Ibis Closed Beta Splash Screen (8 Seconds) */}
        {showSplashScreen && (
          <IbisSplashScreen
            durationSeconds={8}
            onDismiss={() => setShowSplashScreen(false)}
          />
        )}
      </div>
    </div>
  );
}
