'use client';

import { FormEvent, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { dealership } from '@/lib/dealership';

export default function InquiryForm({ vehicleId }: { vehicleId?: string }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: data.get('name'), email: data.get('email'), phone: data.get('phone'), message: data.get('message'), vehicleId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send inquiry.');
      setSent(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to send inquiry.'); }
    finally { setBusy(false); }
  }

  if (sent) return <div className="form-success"><CheckCircle2 size={28} /><h3>Thanks — we’ll be in touch.</h3><p>Your inquiry was saved for the Singh Motors team.</p></div>;
  return <form className="inquiry-form" onSubmit={submit}><label>Your name<input name="name" required placeholder="First and last name" /></label><div className="form-two"><label>Email<input name="email" type="email" required placeholder="you@example.com" /></label><label>Phone<input name="phone" required placeholder={dealership.phone || 'Your phone number'} /></label></div><label>Message<textarea name="message" required rows={4} placeholder="What would you like to know?" defaultValue={vehicleId ? 'I am interested in this vehicle and would like to check availability.' : ''} /></label>{error && <p role="alert" className="admin-error">{error}</p>}<button className="button button-green" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send inquiry'} <span>→</span></button><p className="form-note">By submitting, you agree to be contacted by Singh Motors about your inquiry.</p></form>;
}
