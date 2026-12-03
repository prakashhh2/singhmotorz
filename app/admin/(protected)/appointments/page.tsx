import AppointmentsManager from '@/components/AppointmentsManager';

export default function AppointmentsPage() {
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Appointments</span><span style={{fontSize:12,color:'var(--muted)'}}>Booking requests</span></header><main className="admin-content"><AppointmentsManager /></main></>;
}
