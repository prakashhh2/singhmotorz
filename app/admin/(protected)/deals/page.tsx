import DealsManager from '@/components/DealsManager';

export default function DealsPage() {
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Deals</span><span style={{fontSize:12,color:'var(--muted)'}}>Promotions</span></header><main className="admin-content"><DealsManager /></main></>;
}
