'use client';
import { useSyncExternalStore } from 'react';
import { hours, isOpen } from '@/lib/restaurant';

function subscribe(update: () => void) {
  const timer = window.setInterval(update, 15_000);
  window.addEventListener('focus', update);
  return () => { window.clearInterval(timer); window.removeEventListener('focus', update); };
}
const getOpen = () => isOpen();
const getUnknown = (): boolean | null => null;
export function OpenStatus() {
  const open = useSyncExternalStore<boolean | null>(subscribe, getOpen, getUnknown);
  return <p className="status" data-open={open === null ? undefined : open}>{open === null ? 'Hours in Eastern Time' : open ? 'Open now · Eastern Time' : 'Closed now · Eastern Time'}</p>;
}
export function Hours() {
  return <dl className="hours">{hours.map(({label,sessions}) => <div key={label}><dt>{label}</dt><dd>{sessions.map((session) => <span key={session}>{session}</span>)}</dd></div>)}</dl>;
}
