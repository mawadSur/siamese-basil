export const restaurant = {
  name: 'Siamese Basil', street: '6034 S Norcross Tucker Rd, Ste G', city: 'Norcross, GA 30093',
  phone: '(770) 242-4015', tel: 'tel:+17702424015', email: 'sbthaifood@gmail.com',
  source: 'https://sb.thepos.online/',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=6034+S+Norcross+Tucker+Rd+Ste+G+Norcross+GA+30093',
  map: 'https://www.google.com/maps/search/?api=1&query=6034+S+Norcross+Tucker+Rd+Ste+G+Norcross+GA+30093',
};

export const hours = [
  { label: 'Monday – Friday', sessions: ['11:30 AM – 3:00 PM', '5:00 PM – 9:00 PM'], days: ['Monday','Tuesday','Wednesday','Thursday','Friday'], windows: [[690,900],[1020,1260]] },
  { label: 'Saturday – Sunday', sessions: ['12:30 PM – 9:00 PM'], days: ['Saturday','Sunday'], windows: [[750,1260]] },
];

export const zone = 'America/New_York';
const formatter = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function localClock(now: Date) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, weekday: parts.weekday, minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

function windowsFor(day: string) { return hours.find((h) => h.days.includes(day))?.windows ?? []; }
export function isOpen(now = new Date()) {
  const { weekday, minute } = localClock(now);
  return windowsFor(weekday).some(([start,end]) => minute >= start && minute < end);
}

export const pickupLeadMinutes = 30;
export const pickupDays = 7;
export function pickupDates(now = new Date()) {
  const today = localClock(now).date;
  const first = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: pickupDays }, (_, offset) => new Date(first + offset * 86_400_000).toISOString().slice(0,10));
}
export function pickupSlots(date: string, now = new Date()) {
  if (!pickupDates(now).includes(date)) return [];
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  const { date: today, minute } = localClock(now);
  const earliest = minute + pickupLeadMinutes + Number(now.getUTCSeconds() > 0 || now.getUTCMilliseconds() > 0);
  return windowsFor(weekday).flatMap(([start,end]) => Array.from({ length: (end-start)/15 }, (_, j) => start + j*15))
    .filter((slot) => date !== today || slot >= earliest)
    .map((slot) => `${String(Math.floor(slot / 60)).padStart(2,'0')}:${String(slot % 60).padStart(2,'0')}`);
}
export function timeLabel(time: string) {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export function dateLabel(date: string) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${date}T00:00:00Z`));
}
