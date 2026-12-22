import React, { useState } from 'react';
import { Plus, Trash2, Copy } from 'lucide-react';
import { Base, Officer, Role, SCOPES, run } from './registryApi';
import { Modal } from './StructureTabs';

const inp = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500';
const btn = 'px-3 py-2 rounded-lg text-sm font-medium';

function PermGrid({ base, value, onChange, disabled }: { base: Base; value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const groups = Array.from(new Set(base.perms.map(p => p.group)));
  const mine = new Set(base.access.permissions);
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {groups.map(g => (
        <div key={g} className="border border-slate-200 rounded-xl p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">{g}</div>
          {base.perms.filter(p => p.group === g).map(p => (
            <label key={p.key} className={`flex items-center gap-2 text-sm py-0.5 ${!mine.has(p.key) ? 'opacity-40' : ''}`}>
              <input type="checkbox" disabled={disabled || !mine.has(p.key)} checked={value.includes(p.key)} onChange={e => onChange(e.target.checked ? [...value, p.key] : value.filter(x => x !== p.key))} />{p.label}
            </label>))}
        </div>))}
    </div>
  );
}

function RoleForm({ base, r, onClose, onSaved }: { base: Base; r?: Role; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: r?.name || '', description: r?.description || '', scope: r?.scope || 'unit' });
  const [perms, setPerms] = useState<string[]>(r?.permissions || ['places.view']);
  const [err, setErr] = useState('');
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try { await run(`mutation($i: RoleInput!){ saveRegistryRole(input:$i){ ok } }`, { i: { id: r?.id, ...f, permissions: perms } }); onSaved(); } catch (x: any) { setErr(x.message); }
  }
  return (
    <Modal title={r ? `Edit ${r.name}` : 'New role'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="text-xs text-slate-500">Role name *</label><input required className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="e.g. Research coordinator" /></div>
          <div><label className="text-xs text-slate-500">Can see and change</label><select className={inp} value={f.scope} onChange={e => setF({ ...f, scope: e.target.value })}>{Object.entries(SCOPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        </div>
        <div><label className="text-xs text-slate-500">What is this role for?</label><input className={inp} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
        <PermGrid base={base} value={perms} onChange={setPerms} />
        <p className="text-xs text-slate-400">Greyed-out permissions are ones you do not hold yourself, so you cannot hand them on.</p>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2"><button type="button" onClick={onClose} className={`${btn} flex-1 border border-slate-300`}>Cancel</button><button className={`${btn} flex-1 bg-amber-600 text-white`}>Save</button></div>
      </form>
    </Modal>
  );
}

function OfficerForm({ base, o, onClose, onSaved }: { base: Base; o?: Officer; onClose: () => void; onSaved: (temp?: string, email?: string) => void }) {
  const [f, setF] = useState({ fullName: o?.fullName || '', phone: o?.phone || '', email: o?.email?.endsWith('@agrinuxes.local') ? '' : o?.email || '', title: o?.title || '', roleId: o?.roleId || base.roles[0]?.id || '', unitId: o?.unitId || '', isActive: o?.isActive ?? true });
  const [places, setPlaces] = useState<string[]>(o?.placeIds || []);
  const [extra, setExtra] = useState<string[]>(o?.extraPermissions || []); const [denied, setDenied] = useState<string[]>(o?.deniedPermissions || []);
  const [adv, setAdv] = useState(false); const [err, setErr] = useState('');
  const role = base.roles.find(x => x.id === f.roleId);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    try {
      const i: any = { id: o?.id, title: f.title, roleId: f.roleId || null, unitId: f.unitId || null, placeIds: places, extraPermissions: extra, deniedPermissions: denied, isActive: f.isActive };
      if (!o) Object.assign(i, { fullName: f.fullName, phone: f.phone, email: f.email });
      const r: any = await run(`mutation($i: OfficerInput!){ saveRegistryOfficer(input:$i){ ok tempPassword } }`, { i });
      onSaved(r.saveRegistryOfficer.tempPassword, f.email || f.phone);
    } catch (x: any) { setErr(x.message); }
  }
  return (
    <Modal title={o ? `Edit ${o.fullName}` : 'Add an officer'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        {!o && <div className="grid sm:grid-cols-3 gap-3">
          <div><label className="text-xs text-slate-500">Full name *</label><input required className={inp} value={f.fullName} onChange={e => setF({ ...f, fullName: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Phone *</label><input required className={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></div>
          <div><label className="text-xs text-slate-500">Email</label><input type="email" className={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></div>
        </div>}
        <div className="grid sm:grid-cols-3 gap-3">
          <div><label className="text-xs text-slate-500">Job title</label><input className={inp} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. District Veterinary Officer" /></div>
          <div><label className="text-xs text-slate-500">Role</label><select className={inp} value={f.roleId} onChange={e => setF({ ...f, roleId: e.target.value })}>{base.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <div><label className="text-xs text-slate-500">Works in</label><select className={inp} value={f.unitId} onChange={e => setF({ ...f, unitId: e.target.value })}><option value="">Not set</option>{base.units.map(u => <option key={u.id} value={u.id}>{u.levelName}: {u.name}</option>)}</select></div>
        </div>
        {role && <p className="text-xs text-slate-500">{role.description} Sees: <b>{SCOPES[role.scope]}</b>.</p>}
        {role?.scope === 'assigned' && <div><label className="text-xs text-slate-500">Places assigned to this officer</label><PlacePicker base={base} value={places} onChange={setPlaces} /></div>}
        <button type="button" onClick={() => setAdv(!adv)} className="text-xs text-amber-700">{adv ? 'Hide' : 'Show'} extra permissions for this person only</button>
        {adv && <div className="space-y-2"><div className="text-xs font-semibold text-slate-500">Also allow</div><PermGrid base={base} value={extra} onChange={setExtra} /><div className="text-xs font-semibold text-slate-500">Never allow, even if the role does</div><PermGrid base={{ ...base, access: { ...base.access, permissions: base.perms.map(p => p.key) } }} value={denied} onChange={setDenied} /></div>}
        {o && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={e => setF({ ...f, isActive: e.target.checked })} /> Active</label>}
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex gap-2"><button type="button" onClick={onClose} className={`${btn} flex-1 border border-slate-300`}>Cancel</button><button className={`${btn} flex-1 bg-amber-600 text-white`}>Save</button></div>
      </form>
    </Modal>
  );
}

function PlacePicker({ base, value, onChange }: { base: Base; value: string[]; onChange: (v: string[]) => void }) {
  const [list, setList] = useState<{ id: string; name: string }[] | null>(null);
  const [s, setS] = useState('');
  React.useEffect(() => { run(`{ registryPlaces(limit:500){ items { id name placeTypeName } } }`).then((d: any) => setList(d.registryPlaces.items)).catch(() => setList([])); }, []);
  const shown = (list || []).filter(p => p.name.toLowerCase().includes(s.toLowerCase())).slice(0, 60);
  return (
    <div className="border border-slate-200 rounded-lg p-2">
      <input className={inp} placeholder="Search places" value={s} onChange={e => setS(e.target.value)} />
      <div className="max-h-40 overflow-y-auto mt-1">{shown.map(p => <label key={p.id} className="flex items-center gap-2 text-sm py-0.5"><input type="checkbox" checked={value.includes(p.id)} onChange={e => onChange(e.target.checked ? [...value, p.id] : value.filter(x => x !== p.id))} />{p.name}</label>)}
        {list && !shown.length && <p className="text-xs text-slate-400 p-2">No places found.</p>}</div>
      <p className="text-xs text-slate-400 mt-1">{value.length} selected</p>
    </div>
  );
}

export function PeopleTab({ base, can, reload }: { base: Base; can: (p: string) => boolean; reload: () => void }) {
  const [roleEdit, setRoleEdit] = useState<Role | 'new' | null>(null); const [offEdit, setOffEdit] = useState<Officer | 'new' | null>(null);
  const [created, setCreated] = useState<{ pw: string; who: string } | null>(null); const [err, setErr] = useState('');
  return (
    <div className="space-y-6">
      {created && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm"><b>Account created.</b> Sign-in: {created.who}. Temporary password: <code className="bg-white px-2 py-0.5 rounded border">{created.pw}</code>
        <button className="ml-2 text-green-700 inline-flex items-center gap-1" onClick={() => navigator.clipboard?.writeText(created.pw)}><Copy className="w-3 h-3" />Copy</button>
        <p className="text-xs text-green-700 mt-1">Shown once. Give it to the officer and ask them to change it after signing in.</p></div>}
      {err && <p className="text-sm text-red-600">{err}</p>}
      <section>
        <div className="flex items-center justify-between mb-2"><h3 className="font-semibold text-slate-800">Officers ({base.officers.length})</h3>{can('officers.manage') && <button onClick={() => setOffEdit('new')} className={`${btn} bg-amber-600 text-white flex items-center gap-1.5`}><Plus className="w-4 h-4" />Add officer</button>}</div>
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="text-left p-3">Officer</th><th className="text-left p-3">Role</th><th className="text-left p-3">Works in</th><th className="text-left p-3">Access</th><th className="text-left p-3">Status</th></tr></thead>
          <tbody>{base.officers.map(o => (
            <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer" onClick={() => can('officers.manage') && setOffEdit(o)}>
              <td className="p-3"><div className="font-medium text-slate-900">{o.fullName}</div><div className="text-xs text-slate-500">{o.title || o.phone}</div></td>
              <td className="p-3">{o.roleName || <span className="text-slate-400">No role</span>}</td><td className="p-3 text-slate-600">{o.unitName || '—'}</td>
              <td className="p-3 text-xs text-slate-500">{o.effectivePermissions.length} permissions{o.placeIds.length ? ` · ${o.placeIds.length} places` : ''}</td>
              <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded-full ${o.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>{o.isActive ? 'active' : 'off'}</span></td></tr>))}
            {!base.officers.length && <tr><td colSpan={5} className="p-8 text-center text-slate-400">No officers yet.</td></tr>}</tbody></table></div>
      </section>
      <section>
        <div className="flex items-center justify-between mb-2"><h3 className="font-semibold text-slate-800">Roles ({base.roles.length})</h3>{can('roles.manage') && <button onClick={() => setRoleEdit('new')} className={`${btn} border border-slate-300 flex items-center gap-1.5`}><Plus className="w-4 h-4" />New role</button>}</div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{base.roles.map(r => (
          <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-4"><div className="font-semibold text-slate-900">{r.name}</div><div className="text-xs text-slate-500 mt-0.5">{r.description}</div>
            <div className="text-xs text-slate-500 mt-2">{r.permissions.length} permissions · {SCOPES[r.scope]} · {r.officers} officers</div>
            {can('roles.manage') && <div className="flex gap-3 mt-3 text-xs"><button className="text-amber-700 font-medium" onClick={() => setRoleEdit(r)}>Edit</button>
              <button className="text-slate-400 hover:text-red-500" onClick={async () => { if (!window.confirm(`Delete ${r.name}?`)) return; try { await run(`mutation($i: ID!){ deleteRegistryRole(id:$i){ ok } }`, { i: r.id }); reload(); } catch (x: any) { setErr(x.message); } }}><Trash2 className="w-3.5 h-3.5 inline" /></button></div>}</div>))}</div>
      </section>
      {roleEdit && <RoleForm base={base} r={roleEdit === 'new' ? undefined : roleEdit} onClose={() => setRoleEdit(null)} onSaved={() => { setRoleEdit(null); reload(); }} />}
      {offEdit && <OfficerForm base={base} o={offEdit === 'new' ? undefined : offEdit} onClose={() => setOffEdit(null)} onSaved={(pw, who) => { setOffEdit(null); setCreated(pw ? { pw, who: who || '' } : null); reload(); }} />}
    </div>
  );
}
