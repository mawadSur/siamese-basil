'use client';

import { useEffect, useRef } from 'react';
import { Knife } from './brand';

const ingredients = ['Lime','Mango','Chili','Lemongrass','Coconut'] as const;
const tones = ['#b8c96e','#f6b54f','#ef6c51','#d3d691','#fff0d4'];
// The blade, both clip-paths and the parting vectors are all derived from this one
// angle, which is what keeps the knife welded to the cut line for the whole move.
const CUT_ANGLE = 8;
const SLOPE = Math.tan(CUT_ANGLE * Math.PI / 180);

function Fruit({ index }: { index: number }) {
  if (index === 0) return <><circle r="47" fill="#64782c"/><circle r="42" fill="#d6db8e"/><circle r="37" fill="#98a754"/>{Array.from({length:10}, (_,i) => <path key={i} d="M-2-5-10-34Q0-40 10-34L2-5Z" transform={`rotate(${i*36})`} fill={i%2 ? '#aeba6a':'#bcc77a'} stroke="#dae197" strokeWidth="1.5"/>)}<circle r="5" fill="#e2e5a4"/></>;
  if (index === 1) return <><path d="M-48 4C-44-28-14-48 20-44 49-42 56-14 45 12 31 47-12 54-37 32Z" fill="#ab5734"/><path d="M-42 3C-34-27-10-40 20-39 46-37 49-14 39 10 27 39-12 47-33 27Z" fill="#efad46"/><path d="M-36 4c9-24 27-36 50-36M-26 28 24-25M-15 35 37-13M-34 12 8-29M-23-17 28 27M-33-4 18 38M-9-29 39 13" fill="none" stroke="#ffd47b" strokeWidth="2"/></>;
  if (index === 2) return <><path d="M39-8q8-5 10-17" stroke="#859458" strokeWidth="6" strokeLinecap="round"/><path d="M44-7C19-45-12-1-49 24c40 2 93-9 93-31Z" fill="#be4735"/><path d="M36-10C15-28-10 6-35 18c35-5 66-17 71-28Z" fill="#ed7653"/><path d="m3 4 3-1m8-5 3-1m7-5 3-1" stroke="#ffce91" strokeLinecap="round" strokeWidth="2.5"/></>;
  if (index === 3) return <><path d="M-44-13q-9 11 0 23l93 8 1-9-80-12 78 3-1-8-66-4 66-4-2-6Z" fill="#a6aa6a"/><path d="M-45-11q-6 9 0 19l58 6 3-27Z" fill="#e3db9f"/><path d="m-40-5 82-14m-82 17 83-1m-83 5 83 11" stroke="#777f46" strokeOpacity=".75" strokeWidth="1.7"/></>;
  return <><ellipse rx="47" ry="42" fill="#805437"/><ellipse rx="41" ry="36" fill="#b98251"/><ellipse rx="34" ry="30" fill="#eddfc6"/><ellipse rx="24" ry="21" fill="#43352b"/><ellipse cx="-1" cy="-2" rx="19" ry="15" fill="#302b22"/><path d="M-39-8q4-24 28-29m32 68q17-10 20-29m-78 13 7 9" stroke="#d89562" strokeWidth="1.5" fill="none"/></>;
}

/**
 * One full-viewport chapter of the homepage. It server-renders as an ordinary
 * section in normal flow — the split is layered on by JS, so the page reads
 * top to bottom with no script and under prefers-reduced-motion.
 */
export function SplitPanel({ index, last = false, tone = 'ink', id, labelledBy, children }: {
  index: number; last?: boolean; tone?: 'ink' | 'deep' | 'glow'; id?: string; labelledBy?: string; children: React.ReactNode;
}) {
  return <section className="split-panel" data-panel={index} data-tone={tone} id={id} tabIndex={id ? -1 : undefined} aria-labelledby={labelledBy} style={{ zIndex: 40 - index, '--chapter-index': index } as React.CSSProperties}>
    <div className="panel-face" data-face="top"><div className="panel-body container-wide">{children}</div></div>
    {!last && <div className="panel-divider container-wide" aria-hidden="true">
      <span className="cut-rule"/>
      <span className="cut-center"><Knife className="cut-static" divider/><span className="cut-label">0{index + 1} / {ingredients[index]}</span></span>
      <span className="cut-rule"/>
    </div>}
    {!last && <div className="cut-fx" aria-hidden="true">
      <svg className="cut-fruit" viewBox="-70 -65 140 130">
        <defs><clipPath id={`cut-${index}-top`}><rect x="-65" y="-60" width="130" height="60"/></clipPath><clipPath id={`cut-${index}-bottom`}><rect x="-65" y="0" width="130" height="60"/></clipPath></defs>
        <g data-half="top"><g clipPath={`url(#cut-${index}-top)`}><Fruit index={index}/></g></g>
        <g data-half="bottom"><g clipPath={`url(#cut-${index}-bottom)`}><Fruit index={index}/></g></g>
      </svg>
      {Array.from({ length: 8 }, (_, j) => <i className="cut-particle" key={j} style={{ backgroundColor: tones[index], width: j % 3 + 2, height: j % 3 + 2 }}/>)}</div>}
  </section>;
}

type Teardown = () => void;

export function KnifeStory({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    let cleanup: Teardown | undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    let generation = 0;
    const start = async () => {
      const attempt = ++generation;
      if (cleanup) { cleanup(); cleanup = undefined; }
      if (motion.matches || window.location.hash) return;

      const wrap = root.current;
      const stack = wrap?.querySelector<HTMLElement>('.split-stack');
      const rail = wrap?.querySelector<HTMLElement>('.split-rail');
      if (!wrap || !stack || !rail) return;
      const panels = [...wrap.querySelectorAll<HTMLElement>('.split-panel')];
      if (panels.length < 2) return;

      const bodies = panels.map((panel) => panel.querySelector<HTMLElement>('.panel-body')!);
      // Import failures leave the server-rendered reading order untouched.
      const modules = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).catch(() => null);
      if (!modules || cancelled || attempt !== generation || motion.matches || window.location.hash || !wrap.isConnected) return;
      const [{ gsap }, { ScrollTrigger }] = modules;
      // Enhance only before the reader enters the first chapter. Don't swap the
      // scroll model under someone who already started reading on a slow connection.
      if (stack.getBoundingClientRect().top < 0 || bodies.some((body) => body.scrollHeight > panels[0].clientHeight) || stack.clientHeight !== panels.length * panels[0].clientHeight) return;
      gsap.registerPlugin(ScrollTrigger);

      const cutting = panels.slice(0, -1);
      const narrow = window.matchMedia('(max-width: 640px)').matches;

      const fronts = cutting.map((panel) => panel.querySelector<HTMLElement>('[data-face="top"]')!);
      // Keep SVG paint servers local to each face without duplicate document IDs.
      // Only the original face participates in focus, selection or accessibility.
      const ghosts = cutting.map((panel, i) => {
        const ghost = fronts[i].cloneNode(true) as HTMLElement;
        ghost.dataset.face = 'bottom';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
        for (const node of ghost.querySelectorAll('[id]')) {
          if (node instanceof SVGElement) node.id = `split-${node.id}`;
          else node.removeAttribute('id');
        }
        for (const node of ghost.querySelectorAll('svg [fill],svg [clip-path]')) {
          for (const attr of ['fill', 'clip-path']) {
            const value = node.getAttribute(attr);
            if (value?.startsWith('url(#')) node.setAttribute(attr, value.replace('url(#', 'url(#split-'));
          }
        }
        panel.append(ghost);
        return ghost;
      });

      let seg = 0;
      let width = 0;
      const stackTop = () => stack.getBoundingClientRect().top + window.scrollY;
      const layout = () => {
        seg = rail.clientHeight;
        width = rail.clientWidth;
        stack.style.height = `${seg * panels.length}px`;
        const rise = SLOPE * width / 2;
        const left = seg / 2 + rise;
        const right = seg / 2 - rise;
        fronts.forEach((front, i) => {
          front.style.setProperty('--cut-path', `polygon(0 0, 100% 0, 100% ${right}px, 0 ${left}px)`);
          ghosts[i].style.setProperty('--cut-path', `polygon(0 ${left}px, 100% ${right}px, 100% 100%, 0 100%)`);
        });
      };

      wrap.dataset.split = 'on';
      layout();
      ScrollTrigger.addEventListener('refreshInit', layout);

      const blade = rail.querySelector('.knife-traveler')!;
      const reach = () => width / 2 + 225;
      const tl = gsap.timeline({ paused: true });
      const ctx = gsap.context(() => {
        gsap.set(blade, { rotation: -CUT_ANGLE });
        cutting.forEach((panel, i) => {
          const fx = panel.querySelector('.cut-fx')!;
          const particles = [...fx.querySelectorAll('.cut-particle')].slice(0, narrow ? 5 : 8);
          tl.fromTo(blade, { x: reach, y: () => -SLOPE * reach() }, {
            x: () => -reach(), y: () => SLOPE * reach(), duration: 1, ease: 'none', immediateRender: false,
          }, i)
            .fromTo(blade, { opacity: 0 }, { opacity: 1, duration: .1, immediateRender: false }, i + .08)
            .to(blade, { opacity: 0, duration: .14 }, i + .66)
            .to(fronts[i], { x: () => -width * .05, y: () => -seg * 1.08, rotate: -3.4, duration: .5, ease: 'power2.in' }, i + .5)
            .to(ghosts[i], { x: () => width * .05, y: () => seg * 1.08, rotate: 2.9, duration: .5, ease: 'power2.in' }, i + .5)
            .to(fx, { opacity: 1, duration: .1 }, i + .35)
            .to(fx.querySelector('[data-half="top"]'), { x: -15, y: -9, rotation: -16, duration: .24, ease: 'power2.out' }, i + .5)
            .to(fx.querySelector('[data-half="bottom"]'), { x: 15, y: 11, rotation: 14, duration: .24, ease: 'power2.out' }, i + .5)
            .to(fx, { opacity: 0, duration: .16 }, i + .66);
          particles.forEach((particle, j) => {
            const angle = j / particles.length * 2 * Math.PI + i;
            tl.to(particle, { opacity: .9, duration: .04 }, i + .51)
              .to(particle, { x: Math.cos(angle) * 45, y: Math.sin(angle) * 45, opacity: 0, duration: .22, ease: 'power2.out' }, i + .55);
          });
        });
      }, wrap);

      let lastIndex = -1;
      let wasCutting = false;
      const renderChapter = () => {
        const time = tl.time();
        const index = Math.floor(time);
        const splitting = index < cutting.length && time - index > .5;
        if (index === lastIndex && splitting === wasCutting) return;
        lastIndex = index;
        wasCutting = splitting;
        panels.forEach((panel, i) => {
          panel.toggleAttribute('data-past', i < index);
          panel.toggleAttribute('data-cutting', i === index && splitting);
          panel.toggleAttribute('data-visible', i === index || (splitting && i === index + 1));
        });
      };
      renderChapter();
      tl.eventCallback('onUpdate', renderChapter);
      const trigger = ScrollTrigger.create({
        trigger: stack, start: 'top top', end: () => `+=${seg * cutting.length}`,
        scrub: .18, animation: tl, invalidateOnRefresh: true,
      });

      const showPanel = (panel: HTMLElement) => {
        const target = stackTop() + panels.indexOf(panel) * seg;
        if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target, behavior: 'instant' });
        ScrollTrigger.update();
        trigger.getTween()?.progress(1);
      };
      const onFocusIn = (event: FocusEvent) => {
        const panel = (event.target as Element | null)?.closest<HTMLElement>('.split-panel');
        if (panel) showPanel(panel);
      };
      const onSkip = (event: MouseEvent) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const link = (event.target as Element | null)?.closest('a[href="#menu-preview"]');
        const target = rail.querySelector<HTMLElement>('#menu-preview');
        if (!link || !target) return;
        event.preventDefault();
        showPanel(target);
        target.focus({ preventScroll: true });
      };
      rail.addEventListener('focusin', onFocusIn);
      rail.addEventListener('click', onSkip);

      // Font swaps, text zoom and orientation changes can make a chapter too
      // tall. Fall back to document flow instead of trapping its content.
      const observer = new ResizeObserver(() => {
        if (bodies.some((body) => body.scrollHeight > rail.clientHeight)) {
          const current = panels[Math.max(0, lastIndex)];
          const wasInStack = stack.getBoundingClientRect().top < 0 && stack.getBoundingClientRect().bottom > 0;
          cleanup?.();
          cleanup = undefined;
          if (wasInStack) current.scrollIntoView();
        }
      });
      [rail, ...bodies].forEach((body) => observer.observe(body));
      cleanup = () => {
        observer.disconnect();
        rail.removeEventListener('focusin', onFocusIn);
        rail.removeEventListener('click', onSkip);
        ScrollTrigger.removeEventListener('refreshInit', layout);
        trigger.kill();
        tl.revert();
        ctx.revert();
        ghosts.forEach((ghost) => ghost.remove());
        fronts.forEach((face) => face.style.removeProperty('--cut-path'));
        panels.forEach((panel) => { delete panel.dataset.past; delete panel.dataset.cutting; delete panel.dataset.visible; });
        stack.style.height = '';
        delete wrap.dataset.split;
      };
    };

    void start();
    motion.addEventListener('change', start);
    return () => { cancelled = true; cleanup?.(); motion.removeEventListener('change', start); };
  }, []);

  return <div ref={root} className="knife-story">
    <div className="split-stack">
      <div className="split-rail">
        {children}
        <div className="cut-layer" aria-hidden="true"><Knife className="knife-traveler"/></div>
      </div>
    </div>
  </div>;
}
