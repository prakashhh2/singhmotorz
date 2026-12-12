import { redirect } from 'next/navigation';
import { getStaffContext } from '@/lib/api-auth';

export const runtime = 'nodejs';

export default async function LeadsPage() {
  const context = await getStaffContext();
  if (!context) redirect('/admin/login');
  const { data, error } = await context.supabase.from('inquiries').select('id, name, email, phone, message, lead_source, status, created_at, vehicle:vehicles(year, make, model), financing_request:financing_requests(location)').order('created_at', { ascending: false });
  if (error) console.error('Admin inquiries query failed:', error.message);
  const leads = data || [];
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Leads</span><span style={{fontSize:12,color:'var(--muted)'}}>Inbox</span></header><main className="admin-content"><div className="admin-heading"><div><h1>Leads</h1><p>Customer inquiries and financing requests saved in Supabase.</p></div></div>{error ? <p className="admin-error">Unable to load inquiries. Check the database migration and try again.</p> : <div className="admin-table"><table><thead><tr><th>Customer</th><th>Source</th><th>Vehicle</th><th>Message</th><th>Received</th><th>Status</th></tr></thead><tbody>{leads.length ? leads.map((lead) => { const vehicle = Array.isArray(lead.vehicle) ? lead.vehicle[0] : lead.vehicle; const financing = Array.isArray(lead.financing_request) ? lead.financing_request[0] : lead.financing_request; return <tr key={lead.id}><td><strong>{lead.name}</strong><br/><small>{lead.email || 'No email provided'}<br/>{lead.phone}{financing?.location && <><br/>{financing.location}</>}</small></td><td><span className={`lead-source ${lead.lead_source === 'Financing' ? 'financing' : ''}`}>{lead.lead_source || 'Website inquiry'}</span></td><td>{vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : 'General inquiry'}</td><td style={{maxWidth:300}}>{lead.message}</td><td>{new Date(lead.created_at).toLocaleDateString()}</td><td><span className={`admin-status ${String(lead.status).toLowerCase()}`}>{lead.status}</span></td></tr>; }) : <tr><td colSpan={6} style={{textAlign:'center',padding:60,color:'var(--muted)'}}>No leads yet.</td></tr>}</tbody></table></div>}</main></>;
}
