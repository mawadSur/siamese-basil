'use client';

import { useEffect, useRef, useState } from 'react';
import { Leaf, Plus, Search, X } from 'lucide-react';
import { categories, defaultOptions, inCategory, menu, money, resolveOptions, type MenuItem } from '@/lib/catalog';
import { useCart } from './cart';
import { DishPhoto } from './dish-photo';

const spiceLevels = [...new Set(menu.flatMap((item) => item.spiceLevels ?? []))];
const searchText = new Map(menu.map((item) => [item.id, [item.name, item.description, item.category, ...(item.categories ?? [])].filter(Boolean).join(' ').toLowerCase()]));

export function MenuBrowser() {
  const [query,setQuery] = useState('');
  const [searchTerm,setSearchTerm] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const normalized = query.trim().toLowerCase();
  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(normalized), 250);
    return () => window.clearTimeout(timer);
  }, [normalized]);
  const [category,setCategory] = useState('');
  const [spice,setSpice] = useState('');
  const [vegetarian,setVegetarian] = useState(false);
  const [selected,setSelected] = useState<MenuItem | null>(null);
  const visible = menu.filter((item) => (!category || inCategory(item,category)) && (!spice || item.spiceLevels?.includes(spice)) && (!vegetarian || item.vegetarian) && searchText.get(item.id)?.includes(searchTerm));
  function clearFilters() {
    setQuery(''); setSearchTerm(''); setCategory(''); setSpice(''); setVegetarian(false);
    searchInput.current?.focus();
  }
  const groups = category ? [category] : [...new Set(visible.map((item) => item.category))];
  return <section className="menu-browser container-wide" aria-label="Browse the menu"><div className="menu-controls"><label><span>Search dishes</span><span className="search-field"><Search size={18} aria-hidden="true"/><input ref={searchInput} type="search" placeholder="Try Pad Thai or curry" value={query} onChange={(e) => setQuery(e.target.value)}/></span></label><label><span>Spice option</span><select value={spice} onChange={(e) => setSpice(e.target.value)}><option value="">Any spice level</option>{spiceLevels.map((level) => <option key={level}>{level}</option>)}</select></label><label className="checkbox-label"><input type="checkbox" checked={vegetarian} onChange={(e) => setVegetarian(e.target.checked)}/> Listed vegetarian only</label></div>
  <div className="menu-categories" role="group" aria-label="Menu categories">{['',...categories].map((name) => <button type="button" key={name} aria-pressed={category===name} onClick={() => setCategory(name)}>{name || 'All dishes'}</button>)}</div>
  <p className="result-count" role="status" aria-live="polite" aria-atomic="true">{visible.length} {visible.length === 1 ? 'dish' : 'dishes'}</p>
  {visible.length ? groups.map((group) => <section key={group} className="menu-group" aria-label={group}><h2>{group}</h2><div className="menu-grid">{visible.filter((item) => category || item.category === group).map((item) => <article className="menu-card" key={item.id}><div><DishPhoto dish={item}/><h3>{item.name}</h3>{item.description && <p>{item.description}</p>}<p className="menu-tags">{item.vegetarian && <span><Leaf size={14}/> Vegetarian</span>}{item.spiceLevels && <span>Choose spice level</span>}</p></div><div className="menu-card-bottom"><strong className="price">{item.options.some((g) => g.values.some((v) => v.extraCents !== 0)) ? 'From ' : ''}{money(item.priceCents + item.options.reduce((sum,g) => sum + Math.min(...g.values.map((v) => v.extraCents)),0))}</strong><button type="button" className="button button-secondary" aria-label={`Add ${item.name}`} onClick={() => setSelected(item)}><Plus size={16}/> Add</button></div></article>)}</div></section>) : <div className="empty-state"><h2>No dishes found.</h2><p>Try another search or clear the filters.</p><button type="button" className="button button-secondary" onClick={clearFilters}>Clear filters</button></div>}
  {selected && <ItemDialog key={selected.id} item={selected} spice={spice} dismiss={() => setSelected(null)}/>}</section>;
}
function ItemDialog({ item, spice, dismiss }: { item: MenuItem; spice: string; dismiss: () => void }) {
  const [options,setOptions] = useState(() => defaultOptions(item).map((id,index) => item.options[index].name === 'Spicy' ? item.options[index].values.find((v) => v.name === spice)?.id ?? id : id));
  const [quantity,setQuantity] = useState(1);
  const [note,setNote] = useState('');
  const ref = useRef<HTMLDialogElement>(null);
  const { add } = useCart();
  const result = resolveOptions(item,options);
  useEffect(() => { const dialog = ref.current; if (!dialog?.open) dialog?.showModal(); return () => { if (dialog?.open) dialog.close(); }; },[]);
  // `close` is delivered asynchronously, so a dialog that has been re-opened (React Strict Mode re-runs the effect) must stay mounted.
  return <dialog ref={ref} className="item-dialog" aria-labelledby="item-title" onClose={() => { if (!ref.current?.open) dismiss(); }}><header><div><p className="eyebrow">CUSTOMIZE YOUR PICKUP</p><h2 id="item-title">{item.name}</h2></div><button className="icon-button" type="button" aria-label="Close item options" onClick={() => ref.current?.close()}><X size={20}/></button></header><form onSubmit={(event) => { event.preventDefault(); if (!result) return; ref.current?.close(); dismiss(); add({id: item.id,options,quantity,note: note.trim()}); }}>
    {item.options.map((group,i) => <label key={group.name}>{group.name === 'Spicy' ? 'Spice level' : group.name}<select value={options[i]} onChange={(e) => setOptions(options.map((id,j) => i === j ? e.target.value : id))}>{group.values.map((value) => <option key={value.id} value={value.id}>{value.name}{value.extraCents ? ` (${value.extraCents > 0 ? '+' : '−'}${money(Math.abs(value.extraCents))})` : ''}</option>)}</select></label>)}
    <label>Quantity<select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>{Array.from({length:20},(_,i) => <option key={i + 1}>{i + 1}</option>)}</select></label><label>Item note (optional)<textarea maxLength={200} rows={2} value={note} onChange={(e) => setNote(e.target.value)}/></label>
    {!result && <p role="alert" className="form-error">This combination is unavailable.</p>}
    <button type="submit" className="button button-primary" disabled={!result}>Add to bag {result && `· ${money(result.priceCents * quantity)}`}</button>
  </form></dialog>;
}
