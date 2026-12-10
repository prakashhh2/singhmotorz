import ReviewsManager from '@/components/ReviewsManager';

export default function ReviewsPage() {
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Reviews</span><span style={{fontSize:12,color:'var(--muted)'}}>Customer voices</span></header><main className="admin-content"><ReviewsManager /></main></>;
}
