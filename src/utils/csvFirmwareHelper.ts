/**
 * CSV Parser & Generator for Custom Firmware Repository Listings
 */

import { CustomFirmwareEntry, EspChipFamily } from '../types/esp32';

export const CSV_EXAMPLE_CONTENT = `name,version,targetChip,offsetHex,description,repoUrl,fileName,fileSize,logoUrl
"Smart Thermostat Node","1.2.0","ESP32","0x10000","PID temperature controller with WiFi telemetry","https://github.com/example/thermostat","thermostat_v1.2.bin","655360","https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/thermometer.svg"
"CAN-Bus Diagnostic Tool","2.1.0","ESP32-S3","0x10000","High-speed TWAI bus sniffer with SD logging","https://github.com/example/can-sniffer","can_diag_s3.bin","524288","https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/gauge.svg"
"BLE Environmental Sensor","2.4.1","ESP32-C3","0x10000","Ultra low-power BME280 sensor broadcaster","https://github.com/example/ble-env","env_beacon_c3.bin","420000","https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/activity.svg"`;

/**
 * Parses raw CSV text into CustomFirmwareEntry records
 */
export function parseCustomFirmwareCsv(csvText: string): {
  entries: Omit<CustomFirmwareEntry, 'id' | 'createdAt' | 'updatedAt'>[];
  errors: string[];
} {
  const errors: string[] = [];
  const entries: Omit<CustomFirmwareEntry, 'id' | 'createdAt' | 'updatedAt'>[] = [];

  const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length < 2) {
    errors.push('CSV file must contain a header row and at least one data row.');
    return { entries, errors };
  }

  // Parse header
  const headers = parseCsvRow(lines[0]).map(h => h.trim().toLowerCase());
  const nameIdx = headers.indexOf('name');
  const versionIdx = headers.indexOf('version');
  const chipIdx = headers.indexOf('targetchip');
  const offsetIdx = headers.indexOf('offsethex');
  const descIdx = headers.indexOf('description');
  const repoIdx = headers.indexOf('repourl');
  const fileIdx = headers.indexOf('filename');
  const sizeIdx = headers.indexOf('filesize');
  const logoIdx = headers.indexOf('logourl');

  if (nameIdx === -1) {
    errors.push('CSV missing required "name" column in header.');
    return { entries, errors };
  }

  const validChips: EspChipFamily[] = ['ESP32', 'ESP32-S2', 'ESP32-S3', 'ESP32-C3', 'ESP32-C6', 'ESP8266'];

  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvRow(lines[i]);
    if (row.length === 0) continue;

    const name = row[nameIdx]?.trim();
    if (!name) {
      errors.push(`Row ${i + 1}: Skipped row with empty name.`);
      continue;
    }

    const rawChip = (chipIdx !== -1 ? row[chipIdx]?.trim() : '') || 'ESP32';
    const targetChip = validChips.includes(rawChip as any) ? (rawChip as EspChipFamily) : 'ESP32';

    const version = (versionIdx !== -1 ? row[versionIdx]?.trim() : '') || '1.0.0';
    const offsetHex = (offsetIdx !== -1 ? row[offsetIdx]?.trim() : '') || '0x10000';
    const description = (descIdx !== -1 ? row[descIdx]?.trim() : '') || '';
    const repoUrl = (repoIdx !== -1 ? row[repoIdx]?.trim() : '') || undefined;
    const fileName = (fileIdx !== -1 ? row[fileIdx]?.trim() : '') || `${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.bin`;
    const fileSize = (sizeIdx !== -1 ? parseInt(row[sizeIdx]?.trim(), 10) : 512 * 1024) || 512 * 1024;
    const logoUrl = (logoIdx !== -1 ? row[logoIdx]?.trim() : '') || undefined;

    entries.push({
      name,
      version,
      targetChip,
      offsetHex,
      description,
      repoUrl,
      fileName,
      fileSize,
      data: null,
      logoUrl,
    });
  }

  return { entries, errors };
}

/**
 * Export Custom Firmware entries to a downloadable CSV string
 */
export function exportCustomFirmwareToCsv(entries: CustomFirmwareEntry[]): string {
  const headers = ['name', 'version', 'targetChip', 'offsetHex', 'description', 'repoUrl', 'fileName', 'fileSize', 'logoUrl'];
  const rows = entries.map(e => [
    escapeCsvCell(e.name),
    escapeCsvCell(e.version),
    escapeCsvCell(e.targetChip),
    escapeCsvCell(e.offsetHex),
    escapeCsvCell(e.description || ''),
    escapeCsvCell(e.repoUrl || ''),
    escapeCsvCell(e.fileName),
    e.fileSize.toString(),
    escapeCsvCell(e.logoUrl || ''),
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

function escapeCsvCell(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return `"${val}"`;
}

function parseCsvRow(text: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += char;
    }
  }
  result.push(cur);
  return result;
}
