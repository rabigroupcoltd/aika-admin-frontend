import { CornerDownLeft, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/components/ui';
import type { NavSection } from './nav';

/** Ctrl/⌘ K to jump to any page by typing part of its name or what it does. */
export function CommandPalette({
  open,
  onClose,
  sections,
}: {
  open: boolean;
  onClose: () => void;
  sections: NavSection[];
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    return sections.flatMap((section) =>
      section.items
        .filter(
          (item) =>
            !term ||
            item.label.toLowerCase().includes(term) ||
            item.hint.toLowerCase().includes(term) ||
            section.heading.toLowerCase().includes(term),
        )
        .map((item) => ({ ...item, heading: section.heading })),
    );
  }, [query, sections]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const t = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  function go(index: number) {
    const item = results[index];
    if (!item) return;
    navigate(item.to);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Jump to page">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-aiko-dark-950/50 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-aiko-dark-200 bg-white shadow-2xl dark:border-aiko-dark-700 dark:bg-aiko-dark-900">
        <div className="flex items-center gap-3 border-b border-aiko-dark-100 px-4 dark:border-aiko-dark-800">
          <Search className="h-5 w-5 text-aiko-dark-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActive((i) => Math.min(i + 1, results.length - 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                go(active);
              } else if (event.key === 'Escape') {
                onClose();
              }
            }}
            placeholder="Jump to… (orders, KYC, work hours)"
            className="h-14 flex-1 bg-transparent text-[15px] text-aiko-dark-900 placeholder:text-aiko-dark-400 focus:outline-none focus-visible:ring-0 dark:text-white"
          />
          <kbd className="rounded-md border border-aiko-dark-200 px-1.5 py-0.5 text-[10px] font-semibold text-aiko-dark-500 dark:border-aiko-dark-700">
            ESC
          </kbd>
        </div>

        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-aiko-dark-500">No page matches “{query}”.</li>
          ) : (
            results.map((item, index) => (
              <li key={item.to}>
                <button
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(index)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left',
                    index === active ? 'bg-aiko-green-50 dark:bg-aiko-green-900/30' : '',
                  )}>
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                      index === active
                        ? 'bg-aiko-green-600 text-white'
                        : 'bg-aiko-dark-100 text-aiko-dark-500 dark:bg-aiko-dark-800 dark:text-aiko-dark-300',
                    )}>
                    <item.icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-aiko-dark-900 dark:text-white">
                      {item.label}
                    </span>
                    <span className="block truncate text-xs text-aiko-dark-500">
                      {item.heading} · {item.hint}
                    </span>
                  </span>
                  {index === active ? <CornerDownLeft className="h-4 w-4 text-aiko-green-600" /> : null}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
