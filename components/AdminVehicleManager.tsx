'use client';

import Image from 'next/image';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { Vehicle, VehicleStatus, money, miles } from '@/lib/data';
import VehiclePhotoUploader, { VehiclePhotoUploaderHandle } from '@/components/VehiclePhotoUploader';

type FormState = { year: string; make: string; model: string; trim: string; price: string; mileage: string; body_style: string; status: VehicleStatus; stock_number: string; vin: string; color: string; engine: string; transmission: string; drivetrain: string; fuel_type: string; down_payment: string; image_url: string; features: string; description: string; featured: boolean };
const blank: FormState = { year:'', make:'', model:'', trim:'', price:'', mileage:'', body_style:'SUV', status:'Draft', stock_number:'', vin:'', color:'', engine:'', transmission:'', drivetrain:'', fuel_type:'', down_payment:'', image_url:'', features:'', description:'', featured:false };
function formFor(vehicle?: Vehicle): FormState { return vehicle ? { year:String(vehicle.year), make:vehicle.make, model:vehicle.model, trim:vehicle.trim, price:String(vehicle.price), mileage:String(vehicle.mileage), body_style:vehicle.body, status:vehicle.status, stock_number:vehicle.stock, vin:vehicle.vin || '', color:vehicle.color, engine:vehicle.engine || '', transmission:vehicle.transmission || '', drivetrain:vehicle.drivetrain || '', fuel_type:vehicle.fuelType || '', down_payment:vehicle.downPayment == null ? '' : String(vehicle.downPayment), image_url:vehicle.image, features:(vehicle.features || []).join(', '), description:vehicle.description || '', featured:Boolean(vehicle.featured) } : blank; }
async function responseError(response: Response, fallback: string) { try { return (await response.json()).error || fallback; } catch { return fallback; } }

function VehicleEditor({ vehicle, onClose, onSaved }: { vehicle?: Vehicle; onClose: () => void; onSaved: (vehicle: Vehicle) => void }) {
  const [form, setForm] = useState<FormState>(() => formFor(vehicle));
  const [createdVehicle, setCreatedVehicle] = useState<Vehicle>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [photoRecords, setPhotoRecords] = useState(vehicle?.photoRecords || []);
  const photoUploaderRef = useRef<VehiclePhotoUploaderHandle>(null);
  const currentVehicle = vehicle || createdVehicle;

  function set(key: keyof FormState, value: string | boolean) { setForm((current) => ({ ...current, [key]: value })); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const data = new FormData(event.currentTarget);
    const desiredStatus = String(data.get('status') || 'Draft');
    const hasPhotos = photoUploaderRef.current?.hasQueuedFiles() ?? false;
    const createAsDraft = !currentVehicle && desiredStatus !== 'Draft' && hasPhotos;
    try {
      let response: Response;
      if (currentVehicle) {
        const payload = Object.fromEntries(data.entries());
        response = await fetch('/api/admin/vehicles/' + currentVehicle.id, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...payload, year:Number(payload.year), price:Number(payload.price), mileage:Number(payload.mileage), down_payment:payload.down_payment ? Number(payload.down_payment) : null, featured:payload.featured === 'true' || payload.featured === 'on', features:String(payload.features || '').split(',').map((item) => item.trim()).filter(Boolean)}) });
      } else {
        if (createAsDraft) data.set('status', 'Draft');
        response = await fetch('/api/admin/vehicles', { method:'POST', body:data });
      }
      if (!response.ok) throw new Error(await responseError(response, 'Unable to save vehicle.'));
      let saved: Vehicle = await response.json();
      if (!currentVehicle) setCreatedVehicle(saved);
      if (hasPhotos) await photoUploaderRef.current?.upload(saved.id);
      if (createAsDraft) {
        const publishResponse = await fetch('/api/admin/vehicles/' + saved.id, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ status: desiredStatus }) });
        if (!publishResponse.ok) throw new Error(await responseError(publishResponse, 'Photos uploaded, but the vehicle could not be published.'));
        saved = await publishResponse.json();
      }
      const refresh = await fetch('/api/admin/vehicles', { cache:'no-store' });
      if (refresh.ok) {
        const list: Vehicle[] = await refresh.json();
        saved = list.find((item) => item.id === saved.id) || saved;
      }
      onSaved(saved);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save vehicle.');
    } finally {
      setBusy(false);
    }
  }

  return <form className="settings-card admin-create-form" onSubmit={submit}><div className="form-section-head"><div><h2>{currentVehicle ? 'Edit vehicle' : 'New vehicle'}</h2><p>VIN is visible only to authenticated staff.</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close form"><X size={18}/></button></div><div className="admin-form-grid"><label>Year<input required name="year" type="number" min="1886" max="2100" value={form.year} onChange={(e) => set('year',e.target.value)}/></label><label>Make<input required name="make" value={form.make} onChange={(e) => set('make',e.target.value)}/></label><label>Model<input required name="model" value={form.model} onChange={(e) => set('model',e.target.value)}/></label><label>Trim<input name="trim" value={form.trim} onChange={(e) => set('trim',e.target.value)}/></label><label>Price<input required name="price" type="number" min="0" value={form.price} onChange={(e) => set('price',e.target.value)}/></label><label>Mileage<input required name="mileage" type="number" min="0" value={form.mileage} onChange={(e) => set('mileage',e.target.value)}/></label><label>Body style<select name="body_style" value={form.body_style} onChange={(e) => set('body_style',e.target.value)}><option>SUV</option><option>Sedan</option><option>Truck</option><option>Coupe</option><option>Van</option></select></label><label>Status<select name="status" value={form.status} onChange={(e) => set('status',e.target.value as VehicleStatus)}><option>Draft</option><option>Available</option><option>Pending</option><option>Sold</option><option>Hidden</option></select></label><label>Stock number<input required name="stock_number" value={form.stock_number} onChange={(e) => set('stock_number',e.target.value)}/></label><label>VIN<input required name="vin" value={form.vin} onChange={(e) => set('vin',e.target.value)}/></label><label>Color<input name="color" value={form.color} onChange={(e) => set('color',e.target.value)}/></label><label>Down payment<input name="down_payment" type="number" min="0" value={form.down_payment} onChange={(e) => set('down_payment',e.target.value)}/></label><label>Engine<input name="engine" value={form.engine} onChange={(e) => set('engine',e.target.value)}/></label><label>Transmission<input name="transmission" value={form.transmission} onChange={(e) => set('transmission',e.target.value)}/></label><label>Drivetrain<input name="drivetrain" value={form.drivetrain} onChange={(e) => set('drivetrain',e.target.value)}/></label><label>Fuel type<input name="fuel_type" value={form.fuel_type} onChange={(e) => set('fuel_type',e.target.value)}/></label></div><label>Cover image URL<input name="image_url" type="url" value={form.image_url} onChange={(e) => set('image_url',e.target.value)}/></label><VehiclePhotoUploader ref={photoUploaderRef} vehicleId={currentVehicle?.id} photoRecords={photoRecords} onPhotoRecordsChange={setPhotoRecords}/><label>Features<input name="features" value={form.features} placeholder="Apple CarPlay, Backup camera" onChange={(e) => set('features',e.target.value)}/></label><label>Description<textarea name="description" rows={4} value={form.description} onChange={(e) => set('description',e.target.value)}/></label><label className="check-label"><input name="featured" type="checkbox" checked={form.featured} onChange={(e) => set('featured',e.target.checked)}/> Featured listing</label>{error && <p className="admin-error">{error}</p>}<button className="button button-green" disabled={busy}>{busy ? 'Saving vehicle and photos…' : currentVehicle ? 'Save vehicle' : 'Create vehicle'}</button></form>;
}

export default function AdminVehicleManager({ initialVehicles }: { initialVehicles: Vehicle[] }) {
  const [list, setList] = useState(initialVehicles); const [query, setQuery] = useState(''); const [status, setStatus] = useState(''); const [sort, setSort] = useState('newest'); const [selected, setSelected] = useState<string[]>([]); const [editing, setEditing] = useState<Vehicle | null | false>(false); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  async function load() { setLoading(true); try { const response = await fetch('/api/admin/vehicles', { cache:'no-store' }); if (!response.ok) throw new Error(await responseError(response,'Unable to load inventory.')); setList(await response.json()); } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load inventory.'); } finally { setLoading(false); } }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => { const result = list.filter((vehicle) => (!status || vehicle.status === status) && `${vehicle.stock} ${vehicle.vin || ''} ${vehicle.make} ${vehicle.model}`.toLowerCase().includes(query.toLowerCase())); return result.sort((a,b) => sort === 'price-low' ? a.price-b.price : sort === 'price-high' ? b.price-a.price : sort === 'name' ? `${a.make}${a.model}`.localeCompare(`${b.make}${b.model}`) : (b.createdAt || '').localeCompare(a.createdAt || '')); }, [list, query, status, sort]);
  function saved(vehicle: Vehicle) { setList((items) => { const exists = items.some((item) => item.id === vehicle.id); return exists ? items.map((item) => item.id === vehicle.id ? vehicle : item) : [vehicle, ...items]; }); setEditing(false); setMessage('Vehicle saved.'); }
  async function removeSelected() { if (!selected.length || !window.confirm(`Delete ${selected.length} selected vehicle${selected.length === 1 ? '' : 's'}?`)) return; for (const id of selected) { const response = await fetch(`/api/admin/vehicles/${id}`, {method:'DELETE'}); if (!response.ok) { setError(await responseError(response,'Unable to delete vehicle.')); return; } } setList((items) => items.filter((item) => !selected.includes(item.id))); setSelected([]); setMessage('Vehicle(s) deleted.'); }
  async function bulkStatus(value: string) { for (const id of selected) { const response = await fetch(`/api/admin/vehicles/${id}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:value})}); if (!response.ok) { setError(await responseError(response,'Unable to update vehicles.')); return; } } await load(); setSelected([]); setMessage('Vehicle statuses updated.'); }
  const toggle = (id: string) => setSelected((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items,id]);
  return <><div className="admin-heading"><div><h1>Vehicles</h1><p>Manage inventory, pricing, images, and visibility.</p></div><button className="button button-green" onClick={() => setEditing(null)}><Plus size={17}/> Add vehicle</button></div>{message && <p className="admin-message">{message}</p>}{error && <p className="admin-error">{error}</p>}{editing !== false && <VehicleEditor vehicle={editing || undefined} onClose={() => setEditing(false)} onSaved={saved}/>}<div className="admin-stats"><div className="stat-card"><small>Active listings</small><strong>{list.filter((v) => v.status === 'Available').length}</strong></div><div className="stat-card"><small>Pending</small><strong>{list.filter((v) => v.status === 'Pending').length}</strong></div><div className="stat-card"><small>Drafts</small><strong>{list.filter((v) => v.status === 'Draft').length}</strong></div></div><div className="filter-bar admin-filter-bar"><div className="search-field"><Search size={17}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search stock, VIN, make, or model"/></div><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>Available</option><option>Pending</option><option>Sold</option><option>Draft</option><option>Hidden</option></select><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest</option><option value="price-low">Lowest price</option><option value="price-high">Highest price</option><option value="name">Name</option></select></div><div className="bulk-bar"><label className="select-all"><input type="checkbox" checked={selected.length > 0 && selected.length === filtered.length} onChange={() => setSelected(selected.length === filtered.length ? [] : filtered.map((v) => v.id))}/><CheckSquare size={16}/> Select all</label><span>{selected.length} selected</span><select defaultValue="" onChange={(e) => { if (e.target.value) bulkStatus(e.target.value); e.target.value = ''; }}><option value="">Update status…</option><option>Available</option><option>Pending</option><option>Sold</option><option>Draft</option><option>Hidden</option></select><button className="admin-action danger-action" disabled={!selected.length} onClick={removeSelected}><Trash2 size={14}/> Delete</button></div>{loading ? <p className="empty-state">Loading inventory…</p> : <div className="admin-table"><table><thead><tr><th></th><th>Vehicle</th><th>Price</th><th>Status</th><th>Mileage</th><th>Actions</th></tr></thead><tbody>{filtered.map((vehicle) => <tr key={vehicle.id}><td><input type="checkbox" checked={selected.includes(vehicle.id)} onChange={() => toggle(vehicle.id)} aria-label={`Select ${vehicle.year} ${vehicle.make} ${vehicle.model}`}/></td><td><div className="admin-vehicle"><Image width={58} height={42} src={vehicle.image || '/Glossy Singh Motors Badge Logo.png'} alt=""/><div><strong>{vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim}</strong><small>{vehicle.stock} · {vehicle.vin}</small></div></div></td><td><strong>{money(vehicle.price)}</strong></td><td><select className={`admin-status ${vehicle.status.toLowerCase()}`} value={vehicle.status} onChange={(e) => bulkStatusForOne(vehicle.id,e.target.value)}><option>Available</option><option>Pending</option><option>Sold</option><option>Draft</option><option>Hidden</option></select></td><td>{miles(vehicle.mileage)}</td><td><button className="admin-action" onClick={() => setEditing(vehicle)}><Edit3 size={14}/> Edit</button></td></tr>)}</tbody></table></div>}</>;
  async function bulkStatusForOne(id: string, value: string) { const response = await fetch(`/api/admin/vehicles/${id}`, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:value})}); if (!response.ok) { setError(await responseError(response,'Unable to update vehicle.')); return; } const updated = await response.json(); setList((items) => items.map((item) => item.id === id ? updated : item)); }
}
