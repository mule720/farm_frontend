import { gqlRequest } from '@/lib/api';

export const parse = <T = any>(v: any, fallback: T): T => {
  if (v == null) return fallback;
  if (typeof v !== 'string') return v as T;
  try { return JSON.parse(v) as T; } catch { return fallback; }
};

export interface FieldDef { key: string; label: string; type: 'text' | 'textarea' | 'number' | 'select' | 'date' | 'boolean'; required?: boolean; options?: string[] }
export interface Level { id: string; name: string; rank: number; units: number }
export interface Unit { id: string; name: string; code: string; levelId: string; levelName: string; levelRank: number; parentId: string | null; province: string; district: string; latitude: number | null; longitude: number | null; isActive: boolean; places: number; officers: number }
export interface PlaceType { id: string; key: string; name: string; description: string; icon: string; color: string; fields: FieldDef[]; isPublic: boolean; isActive: boolean; places: number }
export interface Place { id: string; name: string; code: string; status: string; placeTypeId: string; placeTypeName: string; icon: string; color: string; unitId: string | null; unitName: string; province: string; district: string; latitude: number | null; longitude: number | null; phone: string; data: Record<string, any>; officerNames: string[] }
export interface Role { id: string; name: string; description: string; permissions: string[]; scope: string; officers: number }
export interface Officer { id: string; userId: string; fullName: string; email: string; phone: string; title: string; roleId: string | null; roleName: string; unitId: string | null; unitName: string; placeIds: string[]; extraPermissions: string[]; deniedPermissions: string[]; effectivePermissions: string[]; isActive: boolean }
export interface PermDef { key: string; label: string; group: string }
export interface MyAccess { isAdmin: boolean; permissions: string[]; roleName: string; unitName: string; scope: string }

export const SCOPES: Record<string, string> = { all: 'Whole organisation', unit: 'Own unit and everything below', assigned: 'Only places assigned to them' };

export const q = {
  base: `{ myRegistryAccess { isAdmin permissions roleName unitName scope } registryPermissions { key label group }
    authorityLevels { id name rank units }
    authorityUnits { id name code levelId levelName levelRank parentId province district latitude longitude isActive places officers }
    placeTypes { id key name description icon color fields isPublic isActive places }
    registryRoles { id name description permissions scope officers }
    registryOfficers { id userId fullName email phone title roleId roleName unitId unitName placeIds extraPermissions deniedPermissions effectivePermissions isActive } }`,
  places: `query($t: ID, $u: ID, $s: String, $st: String, $o: Int){ registryPlaces(placeTypeId:$t, unitId:$u, search:$s, status:$st, limit:50, offset:$o){ total items { id name code status placeTypeId placeTypeName icon color unitId unitName province district latitude longitude phone data officerNames } } }`,
};

export async function loadBase() {
  const d: any = await gqlRequest(q.base);
  return {
    access: d.myRegistryAccess as MyAccess,
    perms: d.registryPermissions as PermDef[],
    levels: d.authorityLevels as Level[],
    units: d.authorityUnits as Unit[],
    types: (d.placeTypes as any[]).map(t => ({ ...t, fields: parse<FieldDef[]>(t.fields, []) })) as PlaceType[],
    roles: d.registryRoles as Role[],
    officers: d.registryOfficers as Officer[],
  };
}
export type Base = Awaited<ReturnType<typeof loadBase>>;

export const run = <T = any>(query: string, variables?: Record<string, any>) => gqlRequest<T>(query, variables);

/** Minimal CSV reader: quoted fields, commas, CRLF. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []; let cur: string[] = []; let f = ''; let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else inQ = false; } else f += c; }
    else if (c === '"') inQ = true;
    else if (c === ',') { cur.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; cur.push(f); f = ''; if (cur.some(x => x.trim())) rows.push(cur); cur = []; }
    else f += c;
  }
  cur.push(f); if (cur.some(x => x.trim())) rows.push(cur);
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  return rows.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}
