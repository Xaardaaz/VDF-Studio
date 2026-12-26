/**
 * DOS packed date/time helpers used by Gothic VDFS headers.
 * Format (uint32 little-endian):
 *   Bits  0..4  : seconds / 2 (0..29)
 *   Bits  5..10 : minutes (0..59)
 *   Bits 11..15 : hours (0..23)
 *   Bits 16..20 : day (1..31)
 *   Bits 21..24 : month (1..12)
 *   Bits 25..31 : year - 1980 (0..127 => 1980..2107)
 */

export function dateToDosTimestamp(date: Date): number {
  const year = Math.min(2107, Math.max(1980, date.getFullYear())) - 1980;
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  return (
    ((year & 0x7f) << 25) |
    ((month & 0x0f) << 21) |
    ((day & 0x1f) << 16) |
    ((hours & 0x1f) << 11) |
    ((minutes & 0x3f) << 5) |
    (seconds & 0x1f)
  ) >>> 0;
}

export function dosTimestampToDate(dos: number): Date {
  const seconds = (dos & 0x1f) * 2;
  const minutes = (dos >>> 5) & 0x3f;
  const hours = (dos >>> 11) & 0x1f;
  const day = Math.max(1, (dos >>> 16) & 0x1f);
  const month = Math.max(1, Math.min(12, (dos >>> 21) & 0x0f));
  const year = 1980 + ((dos >>> 25) & 0x7f);

  return new Date(year, month - 1, day, hours, minutes, seconds);
}

export function formatDosTimestamp(dos: number): string {
  const d = dosTimestampToDate(dos);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function toDateTimeInputValue(dos: number): string {
  const d = dosTimestampToDate(dos);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDateTimeInputValue(val: string): number | null {
  const parsed = new Date(val);
  if (Number.isNaN(parsed.getTime())) return null;
  return dateToDosTimestamp(parsed);
}

/**
 * Common Gothic modder override date (2039-01-01 00:00:00) so patch VDFs
 * take precedence over base game archives.
 */
export function getOverrideDosTimestamp(): number {
  return dateToDosTimestamp(new Date(2039, 0, 1, 0, 0, 0));
}
