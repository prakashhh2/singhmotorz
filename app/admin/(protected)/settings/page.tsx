import SettingsForm from '@/components/SettingsForm';
import ReviewSourcesForm from '@/components/ReviewSourcesForm';

export default function SettingsPage() {
  return <><header className="admin-top"><span className="eyebrow" style={{margin:0}}>Staff dashboard / Settings</span><span style={{fontSize:12,color:'var(--muted)'}}>Dealership details</span></header><main className="admin-content"><SettingsForm /><ReviewSourcesForm /></main></>;
}
