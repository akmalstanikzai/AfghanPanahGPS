import React, { useId, useState } from 'react';

const normalize = value => String(value || '').normalize('NFKC').toLowerCase()
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F\u0670\u200c]/g, '').trim();

export default function SearchableSelect({ options, value, onChange, disabled, label, placeholder, emptyText }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const selected = options.find(option => option.value === value);
  const search = normalize(query);
  const matches = options.filter(option => normalize(option.label).includes(search))
    .sort((a, b) => Number(normalize(b.label).startsWith(search)) - Number(normalize(a.label).startsWith(search)));
  const choose = option => {
    onChange(option.value);
    setOpen(false);
    setQuery('');
  };

  return <div className="relative" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setQuery(''); }
  }}>
    <input
      role="combobox" aria-label={label} aria-expanded={open && !disabled}
      aria-autocomplete="list" aria-controls={`${id}-list`}
      aria-activedescendant={open && matches[active] ? `${id}-${active}` : undefined}
      autoComplete="off" disabled={disabled} placeholder={placeholder}
      value={open ? query : selected?.label || ''}
      className="w-full border p-1.5 rounded-md bg-white disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
      onFocus={() => { setQuery(''); setActive(0); setOpen(true); }}
      onClick={() => { if (!open) { setQuery(''); setActive(0); setOpen(true); } }}
      onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); }}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          setOpen(true);
          setActive(index => !open ? 0 : Math.max(0, Math.min(matches.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))));
        } else if (event.key === 'Enter' && open) {
          event.preventDefault();
          if (matches[active]) choose(matches[active]);
        } else if (event.key === 'Escape') { event.preventDefault(); setOpen(false); setQuery(''); }
      }}
    />
    {open && !disabled && <ul id={`${id}-list`} role="listbox" aria-label={label}
      className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg">
      {matches.map((option, index) => <li key={option.value} id={`${id}-${index}`} role="option"
        aria-selected={option.value === value}
        ref={element => { if (index === active) element?.scrollIntoView({ block: 'nearest' }); }}
        className={`cursor-pointer px-3 py-2 ${index === active ? 'bg-blue-100 text-blue-900' : 'text-slate-900'}`}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}
        onMouseEnter={() => setActive(index)}>{option.label}</li>)}
      {!matches.length && <li role="presentation" className="px-3 py-2 text-slate-500">{emptyText}</li>}
    </ul>}
  </div>;
}
