import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Upload, Search, Trash2, MapPin, X } from 'lucide-react';
import { Base, Place, PlaceType, FieldDef, Unit, parse, parseCsv, q, run } from './registryApi';

const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500';
const btn = 'px-3 py-2 rounded-lg text-sm font-medium';

export function FieldInput({ f, value, onChange }: { f: FieldDef; value: any; onChange: (v: any) => void }) {
  if (f.type === 'boolean') return <label className="flex items-center gap-2 text-sm py-2"><input type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked)} /> Yes</label>;
  if (f.type === 'select') return <select className={inp} value={value ?? ''} onChange={e => onChange(e.target.value)}><option value="">Choose…</option>{(f.options || []).map(o => <option key={o}>{o}</option>)}</select>;
  if (f.type === 'textarea') return <textarea className={inp} rows={2} value={value ?? ''} onChange={e => onChange(e.target.value)} />;
  return <input className={inp} type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} value={value ?? ''} onChange={e => onChange(e.target.value)} />;
}

function PlaceForm({ base, types, place, onClose, onSaved }: { base: Base; types: PlaceType[]; place?: Place; onClose: () => void; onSaved: () => void }) {
  const [typeId, setTypeId] = useState(place?.placeTypeId || types[0]?.id || '');
  const type = types.find(t => t.id === typeId);
  const [f, setF] = useState({ name: place?.name || '', code: place?.code || '', unitId: place?.unitId || '', status: place?.status || 'active', phone: place?.phone || '', latitude: place?.latitude?.toString() || '', longitude: place?.longitude?.toString() || '' });
  const [data, setData] = useState<Record<string, any>>(place?.data || {});
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const num = (s: string) => (s.trim() === '' ? null : Number(s));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await run(`mutation($i: PlaceInput!){ saveRegistryPlace(input:$i){ ok } }`, { i: { id: place?.id, placeTypeId: typeId, name: f.name, code: f.code, unitId: f.unitId || null, status: f.status, phone: f.phone, latitude: num(f.latitude), longitude: num(f.longitude), data: JSON.stringify(data) } });
      onSaved();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={save} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-3">
        <div className="flex justify-between"><h3 className="font-bold text-slate-900">{place ? 'Edit place' : 'Add a place'}</h3><button type="button" onClick={onClose}><X className="w-5 h-5 text-slate-400" /></button></div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="text-xs text-slate-500">Kind of place *</label><select className={inp} value={typeId} disabled={!!place} onChange={e => { setTypeId(e.target.value); setData({}); }}>{types.map(t => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}</select></div>
          <div><label className="text-xs text-slate-500">Name *</label><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Falls under</label><select className={inp} value={f.unitId} onChange={e => setF({ ...f, unitId: e.target.value })}><option value="">Not set</option>{base.units.map(u => <option key={u.id} value={u.id}>{u.levelName}: {u.name}</option>)}</select></div>
          <div><label className="text-xs text-slate-500">Code</label><input className={inp} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Status</label><select className={inp} value={f.status} onChange={e => setF({ ...f, status: e.target.value })}><option value="active">Active</option><option value="planned">Planned</option><option value="inactive">Inactive</option></select></div>
          <div><label className="text-xs text-slate-500">Phone</label><input className={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Latitude</label><input className={inp} type="number" step="any" value={f.latitude} onChange={e => setF({ ...f, latitude: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Longitude</label><input className={inp} type="number" step="any" value={f.longitude} onChange={e => setF({ ...f, longitude: e.target.value })} /></div>
        </div>
        {!!type?.fields.length && <div className="border-t pt-3"><div className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">{type.name} details</div>
          <div className="grid sm:grid-cols-2 gap-3">{type.fields.map(fd => <div key={fd.key} className={fd.type === 'textarea' ? 'sm:col-span-2' : ''}><label className="text-xs text-slate-500">{fd.label}{fd.required ? ' *' : ''}</label><FieldInput f={fd} value={data[fd.key]} onChange={v => setData({ ...data, [fd.key]: v })} /></div>)}</div></div>}
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2"><button type="button" onClick={onClose} className={`${btn} flex-1 border border-slate-300`}>Cancel</button><button disabled={busy} className={`${btn} flex-1 bg-amber-600 text-white disabled:opacity-60`}>{busy ? 'Saving…' : 'Save'}</button></div>
      </form>
    </div>
  );
}

function ImportDialog({ types, onClose, onDone }: { types: PlaceType[]; onClose: () => void; onDone: () => void }) {
  const [typeId, setTypeId] = useState(types[0]?.id || '');
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [res, setRes] = useState<{ created: number; skipped: any[] } | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const type = types.find(t => t.id === typeId);
  const cols = ['name', 'unit', 'code', 'province', 'district', 'latitude', 'longitude', 'phone', ...(type?.fields.map(f => f.key) || [])];
  async function go() {
    setBusy(true); setErr('');
    try {
      let created = 0; const skipped: any[] = [];
      for (let i = 0; i < rows.length; i += 500) {
        const r: any = await run(`mutation($t: ID!, $r: JSONString!){ importRegistryPlaces(placeTypeId:$t, rows:$r){ created skipped } }`, { t: typeId, r: JSON.stringify(rows.slice(i, i + 500)) });
        created += r.importRegistryPlaces.created;
        parse<any[]>(r.importRegistryPlaces.skipped, []).forEach(s => skipped.push({ ...s, row: s.row + i }));
      }
      setRes({ created, skipped }); onDone();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-3">
        <div className="flex justify-between"><h3 className="font-bold text-slate-900">Import places from a spreadsheet</h3><button onClick={onClose}><X className="w-5 h-5 text-slate-400" /></button></div>
        <div><label className="text-xs text-slate-500">All rows are this kind of place</label><select className={inp} value={typeId} onChange={e => { setTypeId(e.target.value); setRes(null); }}>{types.map(t => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}</select></div>
        <p className="text-xs text-slate-500">Save the spreadsheet as CSV. First row = column names. Columns used for this kind of place: <b>{cols.join(', ')}</b>. The <b>unit</b> column should match a unit name or code (for example a province or district).</p>
        <input type="file" accept=".csv,text/csv" onChange={async e => { const f = e.target.files?.[0]; if (f) { setRows(parseCsv(await f.text())); setRes(null); } }} />
        {rows.length > 0 && !res && <p className="text-sm text-slate-700">{rows.length} rows ready. First: <b>{rows[0].name || '(no name)'}</b></p>}
        {err && <p className="text-sm text-red-600">{err}</p>}
        {res && <div className="text-sm"><p className="text-green-700 font-medium">{res.created} places saved.</p>{res.skipped.length > 0 && <div className="mt-2"><p className="text-amber-700 font-medium">{res.skipped.length} rows were not saved:</p><ul className="max-h-40 overflow-y-auto text-xs text-slate-600 list-disc pl-5">{res.skipped.map((s, i) => <li key={i}>Row {s.row} {s.name && `(${s.name})`}: {s.reason}</li>)}</ul></div>}</div>}
        <div className="flex gap-2"><button onClick={onClose} className={`${btn} flex-1 border border-slate-300`}>Close</button><button disabled={!rows.length || busy || !!res} onClick={go} className={`${btn} flex-1 bg-amber-600 text-white disabled:opacity-50`}>{busy ? 'Importing…' : 'Import'}</button></div>
      </div>
    </div>
  );
}

export default function PlacesTab({ base, can, reload }: { base: Base; can: (p: string) => boolean; reload: () => void }) {
  const types = base.types.filter(t => t.isActive);
  const [typeId, setTypeId] = useState(''); const [unitId, setUnitId] = useState(''); const [search, setSearch] = useState('');
  const [page, setPage] = useState(0); const [data, setData] = useState<{ total: number; items: Place[] }>({ total: 0, items: [] });
  const [edit, setEdit] = useState<Place | 'new' | null>(null); const [imp, setImp] = useState(false); const [err, setErr] = useState('');
  const timer = useRef<any>();
  const load = useCallback(async () => {
    try {
      const d: any = await run(q.places, { t: typeId || null, u: unitId || null, s: search || null, st: null, o: page * 50 });
      setData({ total: d.registryPlaces.total, items: d.registryPlaces.items.map((p: any) => ({ ...p, data: parse(p.data, {}) })) }); setErr('');
    } catch (e: any) { setErr(e.message); }
  }, [typeId, unitId, search, page]);
  useEffect(() => { clearTimeout(timer.current); timer.current = setTimeout(load, 250); return () => clearTimeout(timer.current); }, [load]);
  const after = () => { setEdit(null); setImp(false); load(); reload(); };
  const provinces = base.units.filter(u => u.levelRank <= 2);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative"><Search className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" /><input value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Search name or code" className="border border-slate-300 rounded-lg pl-8 pr-3 py-2 text-sm w-56" /></div>
        <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={typeId} onChange={e => { setTypeId(e.target.value); setPage(0); }}><option value="">All kinds</option>{types.map(t => <option key={t.id} value={t.id}>{t.icon} {t.name} ({t.places})</option>)}</select>
        <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={unitId} onChange={e => { setUnitId(e.target.value); setPage(0); }}><option value="">Everywhere</option>{provinces.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
        <div className="ml-auto flex gap-2">
          {can('places.import') && <button onClick={() => setImp(true)} className={`${btn} border border-slate-300 flex items-center gap-1.5`}><Upload className="w-4 h-4" />Import spreadsheet</button>}
          {can('places.create') && <button onClick={() => setEdit('new')} disabled={!types.length} className={`${btn} bg-amber-600 text-white flex items-center gap-1.5 disabled:opacity-50`}><Plus className="w-4 h-4" />Add place</button>}
        </div>
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {!types.length && <p className="text-sm text-slate-500">No kinds of place yet. Create them in the "Kinds of place" tab first.</p>}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="text-left p-3">Place</th><th className="text-left p-3">Kind</th><th className="text-left p-3">Falls under</th><th className="text-left p-3">Officers</th><th className="text-left p-3">Status</th><th /></tr></thead>
          <tbody>{data.items.map(p => (
            <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer" onClick={() => can('places.edit') && setEdit(p)}>
              <td className="p-3"><div className="font-medium text-slate-900">{p.name}</div><div className="text-xs text-slate-500 flex items-center gap-1">{p.code && <span>{p.code}</span>}{p.latitude != null && <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{p.latitude.toFixed(3)}, {p.longitude?.toFixed(3)}</span>}</div></td>
              <td className="p-3"><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ background: p.color + '22', color: p.color }}>{p.icon} {p.placeTypeName}</span></td>
              <td className="p-3 text-slate-600">{p.unitName || '—'}<div className="text-xs text-slate-400">{[p.district, p.province].filter(Boolean).join(', ')}</div></td>
              <td className="p-3 text-slate-600 text-xs">{p.officerNames.join(', ') || '—'}</td>
              <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>{p.status}</span></td>
              <td className="p-3 text-right">{can('places.delete') && <button onClick={async e => { e.stopPropagation(); if (!window.confirm(`Remove ${p.name}?`)) return; try { await run(`mutation($i: ID!){ deleteRegistryPlace(id:$i){ ok } }`, { i: p.id }); after(); } catch (x: any) { setErr(x.message); } }} className="text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>}</td>
            </tr>))}
            {!data.items.length && <tr><td colSpan={6} className="p-8 text-center text-slate-400">No places yet. Add one, or import a spreadsheet.</td></tr>}
          </tbody></table>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500"><span>{data.total} places</span><div className="flex gap-2"><button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-2 py-1 border rounded disabled:opacity-40">Previous</button><button disabled={(page + 1) * 50 >= data.total} onClick={() => setPage(page + 1)} className="px-2 py-1 border rounded disabled:opacity-40">Next</button></div></div>
      {edit && <PlaceForm base={base} types={types} place={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} onSaved={after} />}
      {imp && <ImportDialog types={types} onClose={() => setImp(false)} onDone={() => { load(); reload(); }} />}
    </div>
  );
}
