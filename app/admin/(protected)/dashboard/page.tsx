import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getStaffContext } from '@/lib/api-auth';

export const runtime = 'nodejs';

export default async function DashboardPage() {
  const context = await getStaffContext();
  if (!context) redirect('/admin/login');
  const [vehicles, deals, appointments, inquiries] = await Promise.all([
    context.supabase.from('vehicles').select('id, status', { count: 'exact' }),
    context.supabase.from('vehicle_deals').select('id', { count: 'exact', head: true }).eq('active', true),
    context.supabase.from('appointments').select('id, status', { count: 'exact' }).in('status', ['Pending', 'Confirmed', 'Rescheduled']),
    context.supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'New'),
  ]);
  const vehicleRows = vehicles.data || [];
  const count = (status: string) => vehicleRows.filter((vehicle) => vehicle.status === status).length;
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Overview</span><span style={{fontSize:12,color:'var(--muted)'}}>Today at a glance</span></header><main className="admin-content"><div className="admin-heading"><div><h1>Dashboard</h1><p>Live dealership activity from Supabase.</p></div></div><div className="admin-stats dashboard-stats"><div className="stat-card"><small>Available vehicles</small><strong>{count('Available')}</strong><Link href="/admin/vehicles">Manage inventory →</Link></div><div className="stat-card"><small>Pending appointments</small><strong>{(appointments.data || []).filter((item) => item.status === 'Pending').length}</strong><Link href="/admin/appointments">Review requests →</Link></div><div className="stat-card"><small>Active deals</small><strong>{deals.count || 0}</strong><Link href="/admin/deals">Manage promotions →</Link></div><div className="stat-card"><small>New inquiries</small><strong>{inquiries.count || 0}</strong><Link href="/admin/leads">Open leads →</Link></div></div><div className="dashboard-panels"><section className="settings-card"><h2>Inventory health</h2><p>Available {count('Available')} · Pending {count('Pending')} · Drafts {count('Draft')} · Sold {count('Sold')} · Hidden {count('Hidden')}</p><Link className="button button-green" href="/admin/vehicles">Open inventory</Link></section><section className="settings-card"><h2>Appointment queue</h2><p>{(appointments.data || []).length ? `${(appointments.data || []).length} upcoming request${(appointments.data || []).length === 1 ? '' : 's'} need attention.` : 'No pending or confirmed appointments.'}</p><Link className="button button-green" href="/admin/appointments">Open appointments</Link></section></div></main></>;
}
