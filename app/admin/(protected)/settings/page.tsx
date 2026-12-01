import { dealership } from '@/lib/dealership';

export default function SettingsPage() {
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Settings</span><span style={{fontSize:12,color:'var(--muted)'}}>Site settings</span></header><main className="admin-content"><div className="admin-heading"><div><h1>Settings</h1><p>Public dealership details are configured through the deployment environment.</p></div></div><div className="settings-card"><h2>Dealership details</h2><p style={{color:'var(--muted)',lineHeight:1.7}}>Update these values in Vercel environment variables, then redeploy. They are intentionally not stored in browser storage.</p><dl><dt>Phone</dt><dd>{dealership.phone || 'Not configured'}</dd><dt>Address</dt><dd>{dealership.address || 'Not configured'}</dd><dt>Hours</dt><dd>{dealership.hours.filter(Boolean).join(' · ')}</dd><dt>Email</dt><dd>{dealership.email || 'Not configured'}</dd></dl></div></main></>;
}
