'use client';

import Link from 'next/link';
import { ArrowRight, Check, MapPin, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';

type FinancingStatus = 'form' | 'processing' | 'success';
const processingMessages = ['Saving your request securely', 'Preparing your dealership follow-up', 'Almost there'];

export default function FinancingForm({ initialVehicleId, vehicleLabel }: { initialVehicleId?: string; vehicleLabel?: string }) {
  const [status, setStatus] = useState<FinancingStatus>('form');
  const [processingStep, setProcessingStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const idempotencyKey = useRef('');

  useEffect(() => {
    if (status !== 'processing') return;
    const messageTimer = window.setInterval(() => setProcessingStep((current) => (current + 1) % processingMessages.length), 1250);
    const completeTimer = window.setTimeout(() => setStatus('success'), 4000);
    return () => { window.clearInterval(messageTimer); window.clearTimeout(completeTimer); };
  }, [status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID();
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/financing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: data.get('fullName'), location: data.get('location'), phone: data.get('phone'), vehicleId: data.get('vehicleId') || null, consentToContact: data.get('consent') === 'on', idempotencyKey: idempotencyKey.current }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send your request.');
      setStatus('processing');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to send your request.');
    } finally {
      setBusy(false);
    }
  }

  if (status !== 'form') {
    const complete = status === 'success';
    return <div className={`financing-overlay${complete ? ' is-success' : ''}`} role="dialog" aria-modal="true" aria-live="polite" aria-label={complete ? 'Application received' : 'Processing financing request'}><div className="financing-overlay-card">{complete ? <span className="financing-success-mark" aria-hidden="true"><Check size={48} strokeWidth={2.5} /></span> : <div className="financing-progress" aria-hidden="true"><div className="financing-progress-inner"><ShieldCheck size={32} /></div></div>}<p className="eyebrow">{complete ? 'Singh Motorz financing' : 'Secure submission'}</p><h2>{complete ? 'Application Received' : processingMessages[processingStep]}</h2><p>{complete ? 'Your request is with the Singh Motorz team. We&apos;ll be in touch to discuss the next step.' : 'Please wait while we save your request.'}</p>{complete ? <p className="financing-overlay-disclosure">No credit inquiry was performed. Financing eligibility is subject to further review.</p> : <><div className="financing-progress-bar" aria-hidden="true"><span /></div><small>This is a visual submission transition only — no credit bureau check is being performed.</small></>}</div></div>;
  }

  return <form className="financing-form" onSubmit={submit}><div className="financing-form-header"><div className="financing-form-icon"><ShieldCheck size={22} aria-hidden="true" /></div><div><p className="eyebrow">Start the conversation</p><h2>Get started</h2></div></div><p className="financing-form-lead">Tell us where to reach you. We&apos;ll help you understand your options.</p><div className="financing-field"><label htmlFor="financing-full-name"><span><UserRound size={16} aria-hidden="true" /> Full legal name</span></label><input id="financing-full-name" name="fullName" required minLength={2} maxLength={120} autoComplete="name" placeholder="First and last name" /></div><div className="financing-field"><label htmlFor="financing-phone"><span><Phone size={16} aria-hidden="true" /> Phone number</span></label><input id="financing-phone" name="phone" required minLength={7} maxLength={30} type="tel" autoComplete="tel" placeholder="(555) 000-0000" /></div><div className="financing-field"><label htmlFor="financing-location"><span><MapPin size={16} aria-hidden="true" /> Location or ZIP code</span></label><input id="financing-location" name="location" required minLength={2} maxLength={160} autoComplete="postal-code" placeholder="City, state or ZIP code" /></div>{initialVehicleId && <div className="financing-field"><label htmlFor="financing-vehicle"><span>Vehicle of interest</span></label><input id="financing-vehicle" name="vehicleLabel" value={vehicleLabel || 'Selected vehicle'} readOnly /><input type="hidden" name="vehicleId" value={initialVehicleId} /></div>}<label className="financing-consent"><input name="consent" required type="checkbox" /><span>I agree to be contacted about financing options. <Link href="/privacy">Privacy policy</Link>.</span></label>{error && <p className="financing-error" role="alert">{error}</p>}<button className="button button-green financing-submit" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Get started'} <ArrowRight size={17} aria-hidden="true" /></button><p className="financing-disclosure">Financing eligibility is subject to further review. No credit inquiry is performed by this form.</p></form>;
}
