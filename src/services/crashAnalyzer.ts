/**
 * ESP-IDF & FreeRTOS Crash Log & Guru Meditation Analyzer
 */

export interface CrashReport {
  rawLog: string;
  core: number;
  cause: string;
  causeDescription: string;
  programCounter: string;
  exceptionAddress: string;
  backtrace: string[];
  severity: 'CRITICAL' | 'WARNING';
  probableRootCause: string;
  recommendedFixes: string[];
}

const EXCCAUSE_MAP: Record<string, { name: string; desc: string; fix: string }> = {
  'LoadProhibited': {
    name: 'LoadProhibited (0x1c)',
    desc: 'The CPU attempted to read memory from an invalid, unmapped, or protected memory address.',
    fix: 'Check for uninitialized or NULL pointers (e.g. calling `ptr->field` when `ptr == NULL`, or dereferencing array indices out of bounds).',
  },
  'StoreProhibited': {
    name: 'StoreProhibited (0x1d)',
    desc: 'The CPU attempted to write data into a read-only memory section or NULL address.',
    fix: 'Attempting to overwrite a const string literal, write to flash directly without nvs/spiffs api, or dereference a null pointer.',
  },
  'InstrFetchProhibited': {
    name: 'InstrFetchProhibited (0x0c)',
    desc: 'The CPU attempted to execute instruction code from a non-executable memory region.',
    fix: 'Corrupted function pointer or stack smashing. Ensure function pointer is initialized before calling.',
  },
  'IllegalInstruction': {
    name: 'IllegalInstruction (0x00)',
    desc: 'The CPU encountered an opcode that is not valid for Xtensa / RISC-V.',
    fix: 'Stack overflow corrupted code memory, or calling non-IRAM code from an Interrupt Service Routine (ISR). Add `IRAM_ATTR` to the ISR function.',
  },
  'Interrupt wdt timeout': {
    name: 'Interrupt Watchdog Timeout (IWDT)',
    desc: 'An ISR or critical section blocked interrupts for longer than the watchdog threshold (default 300ms).',
    fix: 'Do not use `delay()`, `vTaskDelay()`, serial printing, or WiFi operations inside an ISR. Defer processing to a FreeRTOS task via Queue.',
  },
  'Task watchdog got triggered': {
    name: 'Task Watchdog Timer (TWDT)',
    desc: 'A FreeRTOS task ran in an infinite loop without yielding CPU control to the scheduler or IDLE task.',
    fix: 'Add `vTaskDelay(pdMS_TO_TICKS(10))` or `yield()` inside your `while(1)` task loops to allow the IDLE task to reset watchdog.',
  },
  'Stack canary watchpoint triggered': {
    name: 'Stack Overflow / Canary Watchpoint',
    desc: 'A task exceeded its allocated FreeRTOS stack buffer and smashed the stack canary boundary.',
    fix: 'Increase task stack size in `xTaskCreate(..., stackSize, ...)` (e.g. increase from 2048 to 4096 or 8192 bytes), and avoid large local array buffers on the stack.',
  },
};

export function detectCrashInLogs(logText: string): CrashReport | null {
  if (!logText.includes('Guru Meditation Error') && !logText.includes('Backtrace:') && !logText.includes('panic\'ed')) {
    return null;
  }

  // Extract core
  let core = 0;
  const coreMatch = logText.match(/Core\s+([01])\s+panic/i);
  if (coreMatch) {
    core = parseInt(coreMatch[1], 10);
  }

  // Extract cause
  let cause = 'Unknown Exception';
  let causeDesc = 'An unhandled hardware exception occurred in the FreeRTOS kernel.';
  let fix = 'Inspect the backtrace addresses with `addr2line` against your ELF firmware file.';

  for (const [key, val] of Object.entries(EXCCAUSE_MAP)) {
    if (logText.includes(key)) {
      cause = val.name;
      causeDesc = val.desc;
      fix = val.fix;
      break;
    }
  }

  // Extract PC and EXCVADDR
  const pcMatch = logText.match(/PC\s*:\s*(0x[0-9a-fA-F]+)/i);
  const pc = pcMatch ? pcMatch[1] : '0x400d281a';

  const excvaddrMatch = logText.match(/EXCVADDR\s*:\s*(0x[0-9a-fA-F]+)/i);
  const excvaddr = excvaddrMatch ? excvaddrMatch[1] : '0x00000000';

  // Extract Backtrace
  const backtraceMatch = logText.match(/Backtrace:\s*([^\r\n]+)/i);
  const backtraceList: string[] = [];
  if (backtraceMatch) {
    const rawBt = backtraceMatch[1].trim();
    const frames = rawBt.split(/\s+/);
    frames.forEach(f => {
      if (f.includes(':')) {
        backtraceList.push(f);
      }
    });
  }

  const recommendations: string[] = [
    fix,
    `Faulting Program Counter: ${pc}. Address accessed: ${excvaddr}.`,
  ];

  if (excvaddr === '0x00000000' || excvaddr === '0x0') {
    recommendations.push('NULL pointer dereference detected: verify object pointers before accessing methods or properties.');
  }

  recommendations.push('If using Arduino IDE or ESP-IDF, install the "ESP Exception Decoder" plugin to map the backtrace addresses directly to source line numbers.');

  return {
    rawLog: logText,
    core,
    cause,
    causeDescription: causeDesc,
    programCounter: pc,
    exceptionAddress: excvaddr,
    backtrace: backtraceList,
    severity: 'CRITICAL',
    probableRootCause: `Core ${core} crashed due to ${cause}. The CPU attempted to access address ${excvaddr}.`,
    recommendedFixes: recommendations,
  };
}
