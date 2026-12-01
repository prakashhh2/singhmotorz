'use client';

import Image from 'next/image';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Plus, Search, Trash2, X } from 'lucide-react';
import { Vehicle, VehicleStatus, money, miles } from '@/lib/data';

const emptyForm = { year: '', make: '', model: '', trim: '', price: '', mileage: '', body_style: 'SUV', status: 'Draft', stock_number: '', vin: '', color: '', engine: '', transmission: '', drivetrain: '', fuel_type: '', down_payment: '', image_url: '', features: '', description: '', featured: 'false' };

async function responseError(response: Response, fallback: string) {
  try { return (await response.json()).error || fallback; } catch { return fallback; }
}

export default function AdminVehicleManager({ initialVehicles }: { initialVehicles: Vehicle[] }) {
  const [list, setList] = useState<Vehicle[]>(initialVehicles);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<VehicleStatus>('Available');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/vehicles', { cache: 'no-store' });
      if (!response.ok) throw new Error(await responseError(response, 'Unable to load inventory.'));
      setList(await response.json());
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load inventory.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => list.filter((v) => `${v.stock} ${v.vin} ${v.make} ${v.model}`.toLowerCase().includes(query.toLowerCase())), [list, query]);
  const toggle = (id: string) => setSelected((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  const selectAll = () => setSelected(selected.length === filtered.length ? [] : filtered.map((v) => v.id));

  async function update(id: string, patch: Partial<Vehicle>) {
    const response = await fetch(`/api/admin/vehicles/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    if (!response.ok) throw new Error(await responseError(response, 'Unable to update vehicle.'));
    setList((items) => items.map((v) => v.id === id ? { ...v, ...patch } : v));
  }

  async function applyBulk() {
    if (!selected.length) return;
    setBusy(true); setError('');
    try {
      await Promise.all(selected.map((id) => update(id, { status: bulkStatus })));
      setMessage(`${selected.length} vehicle${selected.length === 1 ? '' : 's'} updated.`); setSelected([]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to update vehicles.'); }
    finally { setBusy(false); }
  }

  async function removeSelected() {
    if (!selected.length || !window.confirm(`Delete ${selected.length} selected vehicle${selected.length === 1 ? '' : 's'}? This cannot be undone.`)) return;
    setBusy(true); setError('');
    try {
      for (const id of selected) {
        const response = await fetch(`/api/admin/vehicles/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error(await responseError(response, 'Unable to delete vehicle.'));
      }
      setList((items) => items.filter((v) => !selected.includes(v.id))); setSelected([]); setMessage('Vehicle(s) deleted.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to delete vehicles.'); }
    finally { setBusy(false); }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const data = new FormData(event.currentTarget);
    const status = String(data.get('status')) as VehicleStatus;
    const image = String(data.get('image_url') || '');
    const files = data.getAll('photos').filter((file) => file instanceof File && file.size > 0);
    if (status !== 'Draft' && !image && !files.length) { setError('A cover photo is required before publishing.'); setBusy(false); return; }
    try {
      const response = await fetch('/api/admin/vehicles', { method: 'POST', body: data });
      if (!response.ok) throw new Error(await responseError(response, 'Unable to create vehicle.'));
      const created = await response.json();
      setList((items) => [created, ...items]); setForm(emptyForm); setShowForm(false); setMessage('Vehicle saved.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to create vehicle.'); }
    finally { setBusy(false); }
  }

  return <>
    <div className="admin-heading"><div><h1>Vehicles</h1><p>Manage, publish, and remove inventory without editing code.</p></div><button className="button button-green" onClick={() => setShowForm((open) => !open)}><Plus size={17}/> Add vehicle</button></div>
    {message && <p className="admin-message">{message}</p>}{error && <p className="admin-error">{error}</p>}
    {showForm && <form className="settings-card admin-create-form" onSubmit={create}>
      <div className="form-section-head"><div><h2>New vehicle</h2><p>Save as Draft while details are incomplete, or publish when a cover photo is ready.</p></div><button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <div className="admin-form-grid">
        <label>Year<input name="year" required type="number" value={form.year} onChange={(e) => setForm({...form,year:e.target.value})}/></label><label>Make<input name="make" required value={form.make} onChange={(e) => setForm({...form,make:e.target.value})}/></label><label>Model<input name="model" required value={form.model} onChange={(e) => setForm({...form,model:e.target.value})}/></label><label>Trim<input name="trim" value={form.trim} onChange={(e) => setForm({...form,trim:e.target.value})}/></label><label>Price<input name="price" required type="number" min="0" value={form.price} onChange={(e) => setForm({...form,price:e.target.value})}/></label><label>Mileage<input name="mileage" required type="number" min="0" value={form.mileage} onChange={(e) => setForm({...form,mileage:e.target.value})}/></label><label>Body style<select name="body_style" value={form.body_style} onChange={(e) => setForm({...form,body_style:e.target.value})}><option>SUV</option><option>Sedan</option><option>Truck</option><option>Coupe</option><option>Van</option></select></label><label>Status<select name="status" value={form.status} onChange={(e) => setForm({...form,status:e.target.value})}><option>Draft</option><option>Available</option><option>Pending</option><option>Sold</option></select></label><label>Stock number<input name="stock_number" required value={form.stock_number} onChange={(e) => setForm({...form,stock_number:e.target.value})}/></label><label>VIN<input name="vin" required value={form.vin} onChange={(e) => setForm({...form,vin:e.target.value})}/></label><label>Color<input name="color" value={form.color} onChange={(e) => setForm({...form,color:e.target.value})}/></label><label>Down payment<input name="down_payment" type="number" min="0" value={form.down_payment} onChange={(e) => setForm({...form,down_payment:e.target.value})}/></label>
      </div>
      <label>Cover image URL <input name="image_url" type="url" placeholder="Optional when uploading a photo" value={form.image_url} onChange={(e) => setForm({...form,image_url:e.target.value})}/></label><label>Upload photos <input name="photos" type="file" accept="image/*" multiple /></label><label>Features <input name="features" placeholder="Apple CarPlay, Backup camera, Heated seats" value={form.features} onChange={(e) => setForm({...form,features:e.target.value})}/></label><label>Description <textarea name="description" rows={4} value={form.description} onChange={(e) => setForm({...form,description:e.target.value})}/></label><button className="button button-green" disabled={busy}>{busy ? 'Saving…' : form.status === 'Draft' ? 'Save draft' : 'Publish vehicle'}</button>
    </form>}
    <div className="admin-stats"><div className="stat-card"><small>Active listings</small><strong>{list.filter((v) => v.status === 'Available').length}</strong></div><div className="stat-card"><small>Pending</small><strong>{list.filter((v) => v.status === 'Pending').length}</strong></div><div className="stat-card"><small>Drafts</small><strong>{list.filter((v) => v.status === 'Draft').length}</strong></div></div>
    <div className="filter-bar" style={{marginBottom:18}}><div className="search-field"><Search size={17}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search stock, VIN, make, or model"/></div></div>
    <div className="bulk-bar"><label className="select-all"><input type="checkbox" checked={selected.length > 0 && selected.length === filtered.length} onChange={selectAll}/><CheckSquare size={16}/> Select all</label><span>{selected.length} selected</span><select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value as VehicleStatus)}><option>Available</option><option>Pending</option><option>Sold</option><option>Draft</option></select><button className="admin-action" disabled={!selected.length || busy} onClick={applyBulk}>Update status</button><button className="admin-action danger-action" disabled={!selected.length || busy} onClick={removeSelected}><Trash2 size={14}/> Delete</button></div>
    {loading ? <p className="empty-state">Loading inventory…</p> : <div className="admin-table"><table><thead><tr><th></th><th>Vehicle</th><th>Price</th><th>Status</th><th>Mileage</th><th>Quick actions</th></tr></thead><tbody>{filtered.map((v) => <tr key={v.id}><td><input type="checkbox" checked={selected.includes(v.id)} onChange={() => toggle(v.id)} aria-label={`Select ${v.year} ${v.make} ${v.model}`}/></td><td><div className="admin-vehicle"><Image width={58} height={42} src={v.image || '/Glossy Singh Motors Badge Logo.png'} alt=""/><div><strong>{v.year} {v.make} {v.model} {v.trim}</strong><small>{v.stock} · {v.vin}</small></div></div></td><td><strong>{money(v.price)}</strong></td><td><select className={`admin-status ${v.status.toLowerCase()}`} value={v.status} onChange={(e) => update(v.id, { status: e.target.value as VehicleStatus }).catch((e) => setError(e.message))}><option>Available</option><option>Pending</option><option>Sold</option><option>Draft</option></select></td><td>{miles(v.mileage)}</td><td><button className="admin-action" onClick={() => update(v.id, { price: v.price - 500 }).catch((e) => setError(e.message))}>− $500</button></td></tr>)}</tbody></table></div>}
  </>;
}
