// Field network: the ministry's (or any organisation's) own offices, kinds of place, places, officers and roles.
import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Base, loadBase } from './registryApi';
import PlacesTab from './PlacesTab';
import { KindsTab, StructureTab } from './StructureTabs';
import { PeopleTab } from './PeopleTabs';

const TABS = [
  { id: 'places', label: 'Places' }, { id: 'kinds', label: 'Kinds of place' },
  { id: 'structure', label: 'Offices & areas' }, { id: 'people', label: 'Officers & roles' },
] as const;

export default function FieldNetwork() {
  const [base, setBase] = useState<Base | null>(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<typeof TABS[number]['id']>('places');
  const reload = useCallback(async () => { try { setBase(await loadBase()); setErr(''); } catch (e: any) { setErr(e?.message ?? 'Could not load'); } }, []);
  useEffect(() => { reload(); }, [reload]);
  if (err) return <div className="p-6"><div className="flex items-center gap-2 p-3 rounded-xl text-sm border bg-red-50 border-red-200 text-red-700"><AlertTriangle className="w-4 h-4" />{err}</div></div>;
  if (!base) return <div className="p-6 flex items-center gap-2 text-slate-500 text-sm"><Loader2 className="w-4 h-4 animate-spin" />Loading…</div>;
  const mine = new Set(base.access.permissions);
  const can = (p: string) => mine.has(p);
  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Field network</h1>
        <p className="text-sm text-slate-500">Offices, camps, centres and the officers who run them.
          {base.access.isAdmin ? ' You can change everything.' : ` Your role: ${base.access.roleName || 'viewer'}${base.access.unitName ? ` · ${base.access.unitName}` : ''}.`}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map(t => <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 text-sm font-medium rounded-xl ${tab === t.id ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-white'}`}>{t.label}</button>)}
      </div>
      {tab === 'places' && <PlacesTab base={base} can={can} reload={reload} />}
      {tab === 'kinds' && <KindsTab base={base} can={can} reload={reload} />}
      {tab === 'structure' && <StructureTab base={base} can={can} reload={reload} />}
      {tab === 'people' && <PeopleTab base={base} can={can} reload={reload} />}
    </div>
  );
}
