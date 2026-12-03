'use client';

import { useEffect, useRef } from 'react';
import { Knife } from './brand';

const ingredients = ['Lime','Mango','Chili','Lemongrass','Coconut'] as const;
const tones = ['#b8c96e','#f6b54f','#ef6c51','#d3d691','#fff0d4'];

function Fruit({ index }: { index: number }) {
  if (index === 0) return <><circle r="47" fill="#64782c"/><circle r="42" fill="#d6db8e"/><circle r="37" fill="#98a754"/>{Array.from({length:10}, (_,i) => <path key={i} d="M-2-5-10-34Q0-40 10-34L2-5Z" transform={`rotate(${i*36})`} fill={i%2 ? '#aeba6a':'#bcc77a'} stroke="#dae197" strokeWidth="1.5"/>)}<circle r="5" fill="#e2e5a4"/></>;
  if (index === 1) return <><path d="M-48 4C-44-28-14-48 20-44 49-42 56-14 45 12 31 47-12 54-37 32Z" fill="#ab5734"/><path d="M-42 3C-34-27-10-40 20-39 46-37 49-14 39 10 27 39-12 47-33 27Z" fill="#efad46"/><path d="M-36 4c9-24 27-36 50-36M-26 28 24-25M-15 35 37-13M-34 12 8-29M-23-17 28 27M-33-4 18 38M-9-29 39 13" fill="none" stroke="#ffd47b" strokeWidth="2"/></>;
  if (index === 2) return <><path d="M39-8q8-5 10-17" stroke="#859458" strokeWidth="6" strokeLinecap="round"/><path d="M44-7C19-45-12-1-49 24c40 2 93-9 93-31Z" fill="#be4735"/><path d="M36-10C15-28-10 6-35 18c35-5 66-17 71-28Z" fill="#ed7653"/><path d="m3 4 3-1m8-5 3-1m7-5 3-1" stroke="#ffce91" strokeLinecap="round" strokeWidth="2.5"/></>;
  if (index === 3) return <><path d="M-44-13q-9 11 0 23l93 8 1-9-80-12 78 3-1-8-66-4 66-4-2-6Z" fill="#a6aa6a"/><path d="M-45-11q-6 9 0 19l58 6 3-27Z" fill="#e3db9f"/><path d="m-40-5 82-14m-82 17 83-1m-83 5 83 11" stroke="#777f46" strokeOpacity=".75" strokeWidth="1.7"/></>;
  return <><ellipse rx="47" ry="42" fill="#805437"/><ellipse rx="41" ry="36" fill="#b98251"/><ellipse rx="34" ry="30" fill="#eddfc6"/><ellipse rx="24" ry="21" fill="#43352b"/><ellipse cx="-1" cy="-2" rx="19" ry="15" fill="#302b22"/><path d="M-39-8q4-24 28-29m32 68q17-10 20-29m-78 13 7 9" stroke="#d89562" strokeWidth="1.5" fill="none"/></>;
}

export function IngredientCut({ index }: { index: number }) {
  return <div className="ingredient-cut container-wide" data-cut aria-hidden="true">
    <span className="cut-rule"/><span className="cut-label">0{index + 1} / {ingredients[index]}</span>
    <div className="cut-center"><svg className="cut-fruit" viewBox="-70 -65 140 130">
      <defs><clipPath id={`cut-${index}-top`}><rect x="-65" y="-60" width="130" height="60"/></clipPath><clipPath id={`cut-${index}-bottom`}><rect x="-65" y="0" width="130" height="60"/></clipPath></defs>
      <g data-half="top"><g clipPath={`url(#cut-${index}-top)`}><Fruit index={index}/></g></g><g data-half="bottom"><g clipPath={`url(#cut-${index}-bottom)`}><Fruit index={index}/></g></g>
    </svg><div className="cut-shimmer" style={{backgroundColor:tones[index]}}/>
    {Array.from({length:12}, (_,i) => <i className="cut-particle" key={i} style={{backgroundColor:tones[index],width: i % 3 + 2,height:i % 3 + 2}}/>)}
    <Knife className="cut-static" divider/></div>
    <span className="cut-rule"/>
  </div>;
}

export function KnifeStory({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const start = async () => {
      cleanup?.();
      cleanup = undefined;
      if (motion.matches) return;
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      const wrap = root.current;
      if (cancelled || motion.matches || !wrap || cleanup) return;
      gsap.registerPlugin(ScrollTrigger);
      const pin = wrap.querySelector<HTMLElement>('.knife-pin')!;
      const blade = pin.querySelector('.knife-traveler')!;
      const ctx = gsap.context(() => {
        const hero = wrap.querySelector('.hero-knife');
        if (hero && window.scrollY < 20) gsap.from(hero, { x: 42, y: -18, rotate: -8, opacity: .18, duration: .95, ease: 'power3.out' });
        gsap.to('.hero-knife .knife-glint', { x: 210, opacity: .03, duration: 1.35, ease: 'sine.inOut' });
        ScrollTrigger.create({ trigger: wrap, start: 'top top', end: 'bottom bottom', pin, pinSpacing: false, onRefresh: () => { pin.dataset.ready = 'true'; } });
        const cuts = gsap.utils.toArray<HTMLElement>('[data-cut]');
        let owner = -1;
        cuts.forEach((cut, i) => {
          const narrow = window.matchMedia('(max-width: 640px)').matches;
          const particles = [...cut.querySelectorAll('.cut-particle')].slice(0, narrow ? 6 : 12);
          const pose = { x: narrow ? 94 : 190, y: -56, rotation: -23, opacity: 0 };
          const hide = () => { if (owner === i) { owner = -1; gsap.set(blade, { opacity: 0 }); } };
          const tl = gsap.timeline({ onUpdate: () => {
            if (tl.scrollTrigger?.isActive) {
              owner = i;
              const { x, y, rotation, opacity } = pose;
              gsap.set(blade, { x, y, rotation, opacity });
            }
          }, scrollTrigger: { trigger: cut, start: 'center 74%', end: 'center 18%', scrub: .24, onLeave: hide, onLeaveBack: hide } });
          tl.to(pose, { x: 36, y: -18, rotation: -8, opacity: 1, duration: .42, ease: 'power3.in' }, 0)
            .to(pose,{ x:20, y:4, rotation:-3, duration:.1, ease:'power4.out' },.42)
            .to(pose,{ x:narrow ? -84 : -190, y:60, rotation:12, opacity:0, duration:.47, ease:'power2.inOut' },.53)
            .fromTo(cut.querySelector('[data-half="top"]'), { x:0,y:0,rotation:0 }, { x:-18-i*2,y:-9,rotation:-21, duration:.38,ease:'back.out(1.25)' },.42)
            .fromTo(cut.querySelector('[data-half="bottom"]'), { x:0,y:0,rotation:0 }, { x:18+i*2,y:11,rotation:19,duration:.38,ease:'back.out(1.25)' },.42)
            .fromTo(cut.querySelector('.cut-shimmer'), { scale:.5,opacity:0 }, { scale:1.1,opacity:.48,duration:.1 },.42)
            .to(cut.querySelector('.cut-shimmer'),{ scale:1.6,opacity:0,duration:.36 },.52);
          particles.forEach((particle,j) => {
            const angle = j / particles.length * 2 * Math.PI + i;
            const radius = (narrow ? 44 : 62) + (j % 4) * 8;
            tl.fromTo(particle,{ x:0,y:0,opacity:0,scale:.4 },{x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,opacity:.95,scale:1.2,duration:.24,ease:'power2.out'},.43)
              .to(particle,{opacity:0,scale:.25,duration:.24,ease:'sine.in'},.67);
          });
        });
      }, wrap);
      cleanup = () => { delete pin.dataset.ready; ctx.revert(); };
    };
    void start();
    motion.addEventListener('change', start);
    return () => { cancelled = true; cleanup?.(); motion.removeEventListener('change',start); };
  }, []);
  return <div ref={root} className="knife-story"><div className="knife-pin" aria-hidden="true"><Knife className="knife-traveler"/></div>{children}</div>;
}
