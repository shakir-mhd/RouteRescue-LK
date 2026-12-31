'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface TabNavProps<T extends string> {
  label: string;
  tabs: readonly { id: T; label: string; icon: LucideIcon }[];
  current: T;
  onSelect: (id: T) => void;
  badges?: Partial<Record<T, number>>;
}

// A bar at the bottom on phones, and normal tabs under the header on bigger screens
export default function TabNav<T extends string>({ label, tabs, current, onSelect, badges = {} }: TabNavProps<T>) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-800 bg-slate-950 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 sm:static sm:mx-auto sm:max-w-6xl sm:border-0 sm:px-6 sm:pt-5"
    >
      <div className="flex gap-1 sm:gap-2">
        {tabs.map(({ id, label: text, icon: Icon }) => {
          const badge = badges[id] || 0;
          return (
            <button
              key={id}
              type="button"
              aria-current={current === id ? 'page' : undefined}
              onClick={() => onSelect(id)}
              className={`relative flex min-h-12 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold transition sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:text-sm ${
                current === id ? 'bg-accent-orange/15 text-accent-orange' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon size={18} /> {text}
              {badge > 0 && (
                <span className="absolute right-1/4 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-orange px-1 text-xs font-bold text-slate-950 sm:static">{badge}</span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
