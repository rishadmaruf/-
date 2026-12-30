const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBn(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function formatWithCommas(num: number): string {
  const rounded = Math.round(num);
  const abs = Math.abs(rounded);
  // South Asian / Bangladeshi grouping: 1,35,290
  const s = String(abs);
  if (s.length <= 3) return (rounded < 0 ? '-' : '') + s;
  const lastThree = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (rounded < 0 ? '-' : '') + rest + ',' + lastThree;
}

export function formatTaka(amount: number): string {
  return `৳${toBn(formatWithCommas(amount))}`;
}

export function getHourPeriod(hour24: number): {
  label: string;
  phase: 'dawn' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'night';
  isNight: boolean;
} {
  if (hour24 >= 5 && hour24 < 6) return { label: 'ভোর', phase: 'dawn', isNight: false };
  if (hour24 >= 6 && hour24 < 12) return { label: 'সকাল', phase: 'morning', isNight: false };
  if (hour24 >= 12 && hour24 < 15) return { label: 'দুপুর', phase: 'noon', isNight: false };
  if (hour24 >= 15 && hour24 < 18) return { label: 'বিকেল', phase: 'afternoon', isNight: false };
  if (hour24 >= 18 && hour24 < 20) return { label: 'সন্ধ্যা', phase: 'evening', isNight: true };
  return { label: 'রাত', phase: 'night', isNight: true };
}

export function formatTimeBn(minuteOfDay: number): string {
  const total = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(total / 60);
  const min = total % 60;
  const { label } = getHourPeriod(hour24);
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minStr = String(min).padStart(2, '0');
  return `${label} ${toBn(hour12)}:${toBn(minStr)}`;
}

export function isJobOpenNow(startHour: number, endHour: number, minuteOfDay: number): boolean {
  if (startHour === 0 && endHour === 24) return true;
  const h = (Math.floor(minuteOfDay) % 1440) / 60;
  if (startHour < endHour) {
    return h >= startHour && h < endHour;
  }
  // Overnight shift (e.g., 20 to 8)
  return h >= startHour || h < endHour;
}

export function xpNeededForLevel(level: number): number {
  return Math.round(90 + (level - 1) * 38);
}

export function starsNeededForLevel(level: number): number {
  return Math.min(24, Math.floor((level + 1) / 2));
}

export function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}
