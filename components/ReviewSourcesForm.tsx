'use client';

import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';

type Source = {
  provider: 'google' | 'facebook' | 'yelp' | 'dealerrater';
  label: string;
  description: string;
  profileUrl: string;
  externalId: string;
  enabled: boolean;
  displayOrder: number;
  configuration: { supported: boolean; ready: boolean; missing: string[] };
};

type CheckResult = { provider: string; message: string; status: string; rating?: { displayValue: string }; reviewCount?: number };

export default function ReviewSourcesForm() {
  const [sources, setSources] = useState<Source[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [checks, setChecks] = useState<Record<string, CheckResult>>({});

  useEffect(() => { fetch('/api/admin/review-sources', { cache: 'no-store' }).then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to load review sources.'); setSources(result.sources); }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load review sources.')).finally(() => setBusy(false)); }, []);
  function update(provider: Source['provider'], change: Partial<Source>) { setSources((current) => current.map((source) => source.provider === provider ? { ...source, ...change } : source)); }
  async function save(event: React.FormEvent) { event.preventDefault(); setSaving(true); setError(''); setMessage(''); try { const response = await fetch('/api/admin/review-sources', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sources }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to save review sources.'); setSources(result.sources); setMessage('Review sources saved.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save review sources.'); } finally { setSaving(false); } }
  async function check(provider: Source['provider']) { setChecks((current) => ({ ...current, [provider]: { provider, status: 'checking', message: 'Checking…' } })); try { const response = await fetch('/api/admin/review-sources', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to check this source.'); setChecks((current) => ({ ...current, [provider]: { provider, ...result } })); } catch (reason) { setChecks((current) => ({ ...current, [provider]: { provider, status: 'error', message: reason instanceof Error ? reason.message : 'Unable to check this source.' } })); } }
  return <section className="settings-card review-sources-card"><div className="settings-section-heading"><div><h2>Review sources</h2><p>Keep approved provider profiles and connection checks separate from imported customer testimonials.</p></div><a className="button button-small button-outline" href="/#reviews" target="_blank" rel="noreferrer">Preview public section <ExternalLink size={14} /></a></div>{message && <p className="admin-message">{message}</p>}{error && <p className="admin-error">{error}</p>}{busy ? <p className="field-note">Loading review sources…</p> : <form onSubmit={save}><div className="review-source-admin-list">{sources.map((source) => { const checkResult = checks[source.provider]; const statusLabel = !source.configuration.supported ? (source.profileUrl ? 'Profile link only' : 'Add profile URL') : source.configuration.ready ? 'Ready to check' : `Needs ${source.configuration.missing.join(', ')}`; return <div className="review-source-admin-row" key={source.provider}><div className="review-source-admin-title"><div><strong>{source.label}</strong><p>{source.description}</p></div><label className="check-label"><input type="checkbox" checked={source.enabled} onChange={(event) => update(source.provider, { enabled: event.target.checked })} /> Enabled</label></div><div className="admin-form-grid"><label>Official profile URL<input type="url" value={source.profileUrl} onChange={(event) => update(source.provider, { profileUrl: event.target.value })} placeholder="https://…" /></label>{source.provider === 'google' && <label>Google Place ID<input value={source.externalId} onChange={(event) => update(source.provider, { externalId: event.target.value })} placeholder="ChIJ…" /><small className="field-note">Uses this value before the GOOGLE_PLACE_ID environment fallback.</small></label>}</div><div className="review-source-admin-footer"><label>Display order<input className="order-input" type="number" min="0" max="1000" value={source.displayOrder} onChange={(event) => update(source.provider, { displayOrder: Number(event.target.value) })} /></label><span className={`review-status ${source.configuration.ready ? 'ready' : 'needs-setup'}`}>{statusLabel}</span>{source.configuration.supported && <button type="button" className="button button-small button-outline" onClick={() => check(source.provider)} disabled={!source.configuration.ready || checkResult?.status === 'checking'}>{checkResult?.status === 'checking' ? 'Checking…' : 'Check status'}</button>}{checkResult && checkResult.status !== 'checking' && <span className="field-note">{checkResult.message}{checkResult.rating ? ` ${checkResult.rating.displayValue}/5` : ''}{typeof checkResult.reviewCount === 'number' ? ` · ${checkResult.reviewCount.toLocaleString()} total reviews` : ''}</span>}</div></div>; })}</div><button className="button button-green" disabled={saving}>{saving ? 'Saving…' : 'Save review sources'}</button></form>}</section>;
}
