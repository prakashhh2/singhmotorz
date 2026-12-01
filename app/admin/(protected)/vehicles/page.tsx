import AdminVehicleManager from '@/components/AdminVehicleManager';

export default function AdminVehiclesPage() {
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Inventory</span><span style={{fontSize:12,color:'var(--muted)'}}>Manage inventory</span></header><main className="admin-content"><AdminVehicleManager initialVehicles={[]} /></main></>;
}
