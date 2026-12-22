import React, { useState } from 'react';
import { Plus, Trash2, X, ChevronRight } from 'lucide-react';
import { Base, FieldDef, PlaceType, Unit, run } from './registryApi';

const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500';
const btn = 'px-3 py-2 rounded-lg text-sm font-medium';

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-3">
        <div className="flex justify-between"><h3 className="font-bold text-slate-900">{title}</h3><button onClick={onClose}><X className="w-5 h-5 text-slate-400" /></button></div>
        {children}
      </div>
    </div>
  );
}
export { Modal };

/* ── Kinds of place ───────────────────────────────────────────────── */
const TYPES: FieldDef['type'][] = ['text', 'textarea', 'number', 'select', 'date', 'boolean'];
const TYPE_LABEL: Record<string, string> = { text: 'Short text', textarea: 'Long text', number: 'Number', select: 'Choice list', date: 'Date', boolean: 'Yes / No' };

function TypeForm({ t, onClose, onSaved }: { t?: PlaceType; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: t?.name || '', description: t?.description || '', icon: t?.icon || '📍', color: t?.color || '#16a34a', isPublic: t?.isPublic ?? false, isActive: t?.isActive ?? true });
  const [fields, setFields] = useState<(FieldDef & { optText?: string })[]>((t?.fields || []).map(x => ({ ...x, optText: (x.options || []).join(', ') })));
  const [err, setErr] = useState('');
  const upd = (i: number, p: any) => setFields(fields.map((x, j) => (j === i ? { ...x, ...p } : x)));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try {
      const out = fields.map(x => ({ key: x.key || x.label, label: x.label, type: x.type, required: !!x.required, options: x.type === 'select' ? (x.optText || '').split(',').map(s => s.trim()).filter(Boolean) : undefined }));
      await run(`mutation($i: PlaceTypeInput!){ savePlaceType(input:$i){ ok } }`, { i: { id: t?.id, ...f, fields: JSON.stringify(out) } });
      onSaved();
    } catch (x: any) { setErr(x.message); }
  }
  return (
    <Modal title={t ? `Edit ${t.name}` : 'New kind of place'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <div className="grid sm:grid-cols-[1fr_80px_80px] gap-3">
          <div><label className="text-xs text-slate-500">Name *</label><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="e.g. Research site" /></div>
          <div><label className="text-xs text-slate-500">Icon</label><input className={inp} value={f.icon} maxLength={4} onChange={e => setF({ ...f, icon: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Colour</label><input type="color" className="w-full h-10 border border-slate-300 rounded-lg" value={f.color} onChange={e => setF({ ...f, color: e.target.value })} /></div>
        </div>
        <div><label className="text-xs text-slate-500">What is it?</label><input className={inp} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isPublic} onChange={e => setF({ ...f, isPublic: e.target.checked })} /> Farmers can find these places in the public directory</label>
        {t && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={e => setF({ ...f, isActive: e.target.checked })} /> In use</label>}
        <div className="border-t pt-3">
          <div className="flex items-center justify-between mb-2"><div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Information to keep for each one</div><button type="button" onClick={() => setFields([...fields, { key: '', label: '', type: 'text' }])} className="text-xs text-amber-700 flex items-center gap-1"><Plus className="w-3 h-3" />Add a question</button></div>
          {fields.map((x, i) => (
            <div key={i} className="grid grid-cols-[1fr_130px_auto_auto] gap-2 mb-2 items-start">
              <div><input className={inp} placeholder="Question, e.g. Number of staff" value={x.label} onChange={e => upd(i, { label: e.target.value, key: t?.fields[i]?.key || '' })} />
                {x.type === 'select' && <input className={`${inp} mt-1`} placeholder="Choices, separated by commas" value={x.optText || ''} onChange={e => upd(i, { optText: e.target.value })} />}</div>
              <select className={inp} value={x.type} onChange={e => upd(i, { type: e.target.value })}>{TYPES.map(k => <option key={k} value={k}>{TYPE_LABEL[k]}</option>)}</select>
              <label className="text-xs flex items-center gap-1 pt-2"><input type="checkbox" checked={!!x.required} onChange={e => upd(i, { required: e.target.checked })} />Must fill</label>
              <button type="button" onClick={() => setFields(fields.filter((_, j) => j !== i))} className="pt-2 text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
            </div>))}
          {!fields.length && <p className="text-xs text-slate-400">No extra questions. Name, location, phone and the unit it falls under are always kept.</p>}
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2"><button type="button" onClick={onClose} className={`${btn} flex-1 border border-slate-300`}>Cancel</button><button className={`${btn} flex-1 bg-amber-600 text-white`}>Save</button></div>
      </form>
    </Modal>
  );
}

export function KindsTab({ base, can, reload }: { base: Base; can: (p: string) => boolean; reload: () => void }) {
  const [edit, setEdit] = useState<PlaceType | 'new' | null>(null); const [err, setErr] = useState('');
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><p className="text-sm text-slate-600 max-w-2xl">Each kind of place has its own questions. Add what the ministry, a project or a study needs: a vet camp, a research site, a cold room. No developer is needed.</p>
        {can('place_types.manage') && <button onClick={() => setEdit('new')} className={`${btn} bg-amber-600 text-white flex items-center gap-1.5`}><Plus className="w-4 h-4" />New kind</button>}</div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {base.types.map(t => (
          <div key={t.id} className={`bg-white border rounded-2xl p-4 ${t.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60'}`}>
            <div className="flex items-start gap-3"><div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: t.color + '22' }}>{t.icon}</div>
              <div className="flex-1 min-w-0"><div className="font-semibold text-slate-900 truncate">{t.name}</div><div className="text-xs text-slate-500">{t.places} places · {t.fields.length} questions{t.isPublic ? ' · public' : ''}</div></div></div>
            <div className="text-xs text-slate-500 mt-2 line-clamp-2">{t.fields.map(f => f.label).join(', ') || 'No extra questions'}</div>
            {can('place_types.manage') && <div className="flex gap-3 mt-3 text-xs"><button onClick={() => setEdit(t)} className="text-amber-700 font-medium">Edit</button>
              <button onClick={async () => { if (!window.confirm(`Delete ${t.name}?`)) return; try { await run(`mutation($i: ID!){ deletePlaceType(id:$i){ ok } }`, { i: t.id }); reload(); } catch (x: any) { setErr(x.message); } }} className="text-slate-400 hover:text-red-500">Delete</button></div>}
          </div>))}
      </div>
      {edit && <TypeForm t={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </div>
  );
}

/* ── Structure: levels + unit tree ────────────────────────────────── */
function UnitForm({ base, u, parent, onClose, onSaved }: { base: Base; u?: Unit; parent?: Unit; onClose: () => void; onSaved: () => void }) {
  const lowerThan = parent ? base.levels.filter(l => l.rank > parent.levelRank) : base.levels;
  const [f, setF] = useState({ name: u?.name || '', levelId: u?.levelId || lowerThan[0]?.id || '', parentId: u?.parentId || parent?.id || '', code: u?.code || '', province: u?.province || parent?.province || '', district: u?.district || parent?.district || '', latitude: u?.latitude?.toString() || '', longitude: u?.longitude?.toString() || '' });
  const [err, setErr] = useState('');
  const num = (s: string) => (s === '' ? null : Number(s));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await run(`mutation($i: UnitInput!){ saveAuthorityUnit(input:$i){ ok } }`, { i: { id: u?.id, name: f.name, levelId: f.levelId, parentId: f.parentId || null, code: f.code, province: f.province, district: f.district, latitude: num(f.latitude), longitude: num(f.longitude) } }); onSaved(); } catch (x: any) { setErr(x.message); }
  }
  return (
    <Modal title={u ? `Edit ${u.name}` : parent ? `New unit under ${parent.name}` : 'New unit'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="text-xs text-slate-500">Name *</label><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Level *</label><select className={inp} value={f.levelId} onChange={e => setF({ ...f, levelId: e.target.value })}>{(u ? base.levels : lowerThan).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
          <div><label className="text-xs text-slate-500">Sits under</label><select className={inp} value={f.parentId} onChange={e => setF({ ...f, parentId: e.target.value })}><option value="">Top level</option>{base.units.filter(x => x.id !== u?.id).map(x => <option key={x.id} value={x.id}>{x.levelName}: {x.name}</option>)}</select></div>
          <div><label className="text-xs text-slate-500">Code</label><input className={inp} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Province</label><input className={inp} value={f.province} onChange={e => setF({ ...f, province: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">District</label><input className={inp} value={f.district} onChange={e => setF({ ...f, district: e.target.value })} /></div>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2"><button type="button" onClick={onClose} className={`${btn} flex-1 border border-slate-300`}>Cancel</button><button className={`${btn} flex-1 bg-amber-600 text-white`}>Save</button></div>
      </form>
    </Modal>
  );
}

export function StructureTab({ base, can, reload }: { base: Base; can: (p: string) => boolean; reload: () => void }) {
  const [edit, setEdit] = useState<{ u?: Unit; parent?: Unit } | null>(null);
  const [lvl, setLvl] = useState({ name: '', rank: '' }); const [err, setErr] = useState('');
  const manage = can('units.manage');
  const kids = (pid: string | null) => base.units.filter(u => (u.parentId || null) === pid);
  const known = new Set(base.units.map(u => u.id));
  const roots = base.units.filter(u => !u.parentId || !known.has(u.parentId));
  const Node = ({ u, depth }: { u: Unit; depth: number }) => (
    <div>
      <div className="flex items-center gap-2 py-1.5 hover:bg-slate-50 rounded-lg pr-2" style={{ paddingLeft: depth * 20 + 8 }}>
        <ChevronRight className="w-3.5 h-3.5 text-slate-300" /><span className="text-sm font-medium text-slate-800">{u.name}</span>
        <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">{u.levelName}</span>
        <span className="text-xs text-slate-400">{u.places} places · {u.officers} officers</span>
        {manage && <span className="ml-auto flex gap-3 text-xs"><button onClick={() => setEdit({ parent: u })} className="text-amber-700">+ Add under</button><button onClick={() => setEdit({ u })} className="text-slate-500">Edit</button>
          <button onClick={async () => { if (!window.confirm(`Delete ${u.name}?`)) return; try { await run(`mutation($i: ID!){ deleteAuthorityUnit(id:$i){ ok } }`, { i: u.id }); reload(); } catch (x: any) { setErr(x.message); } }} className="text-slate-300 hover:text-red-500">Delete</button></span>}
      </div>
      {kids(u.id).map(k => <Node key={k.id} u={k} depth={depth + 1} />)}
    </div>
  );
  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 h-fit">
        <h3 className="font-semibold text-slate-800">Levels</h3>
        <p className="text-xs text-slate-500">Your own chain of command, from the top down.</p>
        {base.levels.map(l => <div key={l.id} className="flex items-center gap-2 text-sm"><span className="w-5 text-xs text-slate-400">{l.rank + 1}</span><span className="flex-1">{l.name}</span><span className="text-xs text-slate-400">{l.units}</span>
          {manage && <button onClick={async () => { try { await run(`mutation($i: ID!){ deleteAuthorityLevel(id:$i){ ok } }`, { i: l.id }); reload(); } catch (x: any) { setErr(x.message); } }} className="text-slate-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>}</div>)}
        {manage && <form className="flex gap-2 pt-2 border-t" onSubmit={async e => { e.preventDefault(); try { await run(`mutation($n: String!, $r: Int!){ saveAuthorityLevel(name:$n, rank:$r){ ok } }`, { n: lvl.name, r: Number(lvl.rank || base.levels.length + 1) - 1 }); setLvl({ name: '', rank: '' }); reload(); } catch (x: any) { setErr(x.message); } }}>
          <input required className={inp} placeholder="New level" value={lvl.name} onChange={e => setLvl({ ...lvl, name: e.target.value })} />
          <input className={`${inp} w-16`} type="number" min={1} placeholder={String(base.levels.length + 1)} value={lvl.rank} onChange={e => setLvl({ ...lvl, rank: e.target.value })} title="Position, 1 = top" />
          <button className={`${btn} bg-amber-600 text-white`}>Add</button></form>}
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-2"><h3 className="font-semibold text-slate-800">Offices and areas</h3>{manage && <button onClick={() => setEdit({})} className={`${btn} bg-amber-600 text-white flex items-center gap-1.5`}><Plus className="w-4 h-4" />New unit</button>}</div>
        {err && <p className="text-sm text-red-600 mb-2">{err}</p>}
        {roots.map(u => <Node key={u.id} u={u} depth={0} />)}
        {!roots.length && <p className="text-sm text-slate-400 py-6 text-center">Nothing here yet.</p>}
      </div>
      {edit && <UnitForm base={base} u={edit.u} parent={edit.parent} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </div>
  );
}
