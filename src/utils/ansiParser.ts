/**
 * ANSI Color & Terminal Escape Code Parser
 */

export interface AnsiSegment {
  text: string;
  className: string;
  bold?: boolean;
  italic?: boolean;
}

const COLOR_MAP: Record<number, string> = {
  30: 'text-slate-400',       // Black / Dark Gray
  31: 'text-rose-400',        // Red (Errors)
  32: 'text-emerald-400',     // Green (Info / Success)
  33: 'text-amber-300',       // Yellow (Warnings)
  34: 'text-sky-400',         // Blue
  35: 'text-fuchsia-400',     // Magenta
  36: 'text-teal-300',        // Cyan
  37: 'text-slate-200',       // White
  90: 'text-slate-500',       // Bright Black
  91: 'text-rose-300',        // Bright Red
  92: 'text-emerald-300',     // Bright Green
  93: 'text-amber-200',       // Bright Yellow
  94: 'text-sky-300',         // Bright Blue
  95: 'text-fuchsia-300',     // Bright Magenta
  96: 'text-cyan-200',        // Bright Cyan
  97: 'text-white',           // Bright White
};

export function parseAnsiToSegments(input: string): AnsiSegment[] {
  // Regex to match ANSI escape codes like \x1b[0;32m or \x1b[1m
  const ansiRegex = /\x1b\[([0-9;]*)m/g;
  const segments: AnsiSegment[] = [];

  let lastIndex = 0;
  let currentColorClass = 'text-slate-200';
  let isBold = false;
  let isItalic = false;

  let match: RegExpExecArray | null;

  while ((match = ansiRegex.exec(input)) !== null) {
    const textBefore = input.substring(lastIndex, match.index);
    if (textBefore) {
      segments.push({
        text: textBefore,
        className: currentColorClass,
        bold: isBold,
        italic: isItalic,
      });
    }

    const codeStr = match[1] || '0';
    const codes = codeStr.split(';').map(c => parseInt(c, 10)).filter(c => !isNaN(c));

    if (codes.length === 0 || codes.includes(0)) {
      // Reset
      currentColorClass = 'text-slate-200';
      isBold = false;
      isItalic = false;
    }

    for (const code of codes) {
      if (code === 1) isBold = true;
      if (code === 3) isItalic = true;
      if (COLOR_MAP[code]) {
        currentColorClass = COLOR_MAP[code];
      }
    }

    lastIndex = ansiRegex.lastIndex;
  }

  const remaining = input.substring(lastIndex);
  if (remaining) {
    segments.push({
      text: remaining,
      className: currentColorClass,
      bold: isBold,
      italic: isItalic,
    });
  }

  return segments.length > 0 ? segments : [{ text: input, className: 'text-slate-200' }];
}

export function stripAnsi(input: string): string {
  return input.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '');
}
