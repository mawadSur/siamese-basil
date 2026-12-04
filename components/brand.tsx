import { useId } from 'react';
import Link from 'next/link';

export function BasilMark({ className }: { className?: string }) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 44 44" fill="none"><circle cx="22" cy="22" r="20" stroke="currentColor" strokeWidth=".8"/><path d="M15 33c6-7 8-13 13-21M21 25c-6 1-9-3-9-9 5 1 9 4 9 9Zm3-5c-1-7 4-11 10-11-1 6-5 10-10 11Zm-6 10c3-5 8-5 12-3-4 4-8 5-12 3Z" stroke="currentColor" strokeWidth="1.05" strokeLinejoin="round" strokeLinecap="round"/></svg>;
}

export function Brand() {
  return <Link className="brand" href="/" aria-label="Siamese Basil Thai Restaurant, home"><BasilMark/><span>Siamese Basil{' '}<small>THAI RESTAURANT</small></span></Link>;
}

export function Knife({ className, divider = false }: { className?: string; divider?: boolean }) {
  const id = useId().replaceAll(/[^a-z0-9-]/gi, '');
  const ink = (key: string) => `url(#${id}-${key})`;
  return <svg aria-hidden="true" className={className} viewBox="0 0 640 180" fill="none">
    <defs>
      <linearGradient id={`${id}-steel`} x1="275" y1="45" x2="275" y2="149" gradientUnits="userSpaceOnUse"><stop stopColor="#bec7c4"/><stop offset=".18" stopColor="#747f80"/><stop offset=".47" stopColor="#d1d4cd"/><stop offset=".69" stopColor="#8b9391"/><stop offset=".88" stopColor="#4b5656"/><stop offset="1" stopColor="#bbc0b5"/></linearGradient>
      <linearGradient id={`${id}-edge`} x1="110" y1="103" x2="357" y2="147" gradientUnits="userSpaceOnUse"><stop stopColor="#dde0d3"/><stop offset=".45" stopColor="#6a7572"/><stop offset=".84" stopColor="#e4e9e2"/><stop offset="1" stopColor="#5e6055"/></linearGradient>
      <linearGradient id={`${id}-wood`} x1="465" y1="54" x2="474" y2="114" gradientUnits="userSpaceOnUse"><stop stopColor="#8d6247"/><stop offset=".31" stopColor="#3c241b"/><stop offset=".65" stopColor="#56382a"/><stop offset="1" stopColor="#1c1513"/></linearGradient>
      <radialGradient id={`${id}-rivet`} cx=".37" cy=".25" r=".7"><stop stopColor="#f4e5c1"/><stop offset=".7" stopColor="#978269"/><stop offset="1" stopColor="#4e4539"/></radialGradient>
      <linearGradient id={`${id}-light`}><stop stopColor="#fff" stopOpacity="0"/><stop offset=".52" stopColor="#fff9db" stopOpacity=".65"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
      <clipPath id={`${id}-blade`}><path d="M19 87c40-33 105-40 155-41l238 2-4 97c-59-1-136 5-193 2C119 142 49 113 19 87Z"/></clipPath>
    </defs>
    <path d="M19 87c40-33 105-40 155-41l238 2-4 97c-59-1-136 5-193 2C119 142 49 113 19 87Z" fill={ink('steel')} stroke="#323937" strokeWidth="1.6"/>
    <path d="M19 87c40 27 113 47 195 51 58 3 136-5 194-4v11c-59-1-136 5-193 2C119 142 49 113 19 87Z" fill={ink('edge')}/>
    <g clipPath={ink('blade')}><path d="M22 87c69-41 132-33 385-32M66 102c87 18 173 21 328 13M122 120c77 12 128 10 270 2" stroke="#fff" strokeOpacity=".2" strokeWidth=".8"/><path d="M66 76c75-17 169-16 327-13M63 92c94 10 219 11 334 5M106 110c88 12 181 10 292 4" stroke="#222d2b" strokeOpacity=".27" strokeWidth=".8"/>{!divider && <path className="knife-glint" d="M141 34h83l-55 128H85z" fill={ink('light')} opacity=".24"/>}</g>
    <path d="M409 47c14 0 25 8 31 18l-3 40c-14 3-22 15-27 39l-17 1 8-96z" fill={ink('steel')} stroke="#414544" strokeWidth="1.4"/>
    <path d="M433 62c41 1 75 3 124-7 35-7 65-1 66 20 2 25-12 40-37 41-47 0-103-15-154-9l-5-17z" fill={ink('wood')} stroke="#2c241d" strokeWidth="2"/>
    <path d="M435 65c54 5 91 1 126-6 29-6 49-3 58 8M438 103c61-7 114 12 162 8M440 74c57 1 103 0 150-12M443 95c67 0 111 14 158 9" stroke="#b4865c" strokeOpacity=".45" strokeLinecap="round"/>
    {[462,529,594].map((x) => <circle key={x} cx={x} cy={85} r="5.7" fill={ink('rivet')} stroke="#30271f" strokeWidth="1"/>)}
    <path d="m363 78 10-5 10 5-10 5zM373 73v10" stroke="#3f4944" strokeOpacity=".66" strokeWidth=".75"/>
  </svg>;
}
