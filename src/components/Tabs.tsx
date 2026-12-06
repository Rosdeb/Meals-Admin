import { useSearchParams } from 'react-router-dom';
import type { ReactNode } from 'react';

export interface TabDef { id: string; label: ReactNode }

/** Tab state lives in ?tab= so dashboard cards can deep-link into a tab. */
export function useTab(valid: string[], fallback: string): [string, (t: string) => void] {
  const [sp, setSp] = useSearchParams();
  const raw = sp.get('tab') ?? fallback;
  const tab = valid.includes(raw) ? raw : fallback;
  return [tab, (t) => setSp({ tab: t }, { replace: true })];
}

export function Tabs({ tabs, active, onChange }: { tabs: TabDef[]; active: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" className="no-print mb-4 inline-flex rounded-xl bg-slate-200/70 p-1">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={active === t.id} onClick={() => onChange(t.id)}
          className={`rounded-lg px-4 py-1.5 text-sm font-bold transition ${active === t.id ? 'bg-white text-brand-dark shadow' : 'text-slate-600'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
