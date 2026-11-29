'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const result = token
        ? await authClient.resetPassword({ newPassword: password, token })
        : await authClient.requestPasswordReset({ email: email.trim(), redirectTo: `${window.location.origin}/reset-password` });
      if (result.error) setError('We could not complete that request.');
      else setMessage(token ? 'Password reset. You can sign in now.' : 'If that account exists, a reset link has been sent.');
    } catch { setError('We could not complete that request.'); }
    finally { setLoading(false); }
  }

  return <main className="content-narrow"><p className="eyebrow">Staff access</p><h1>{token ? 'Choose a new password.' : 'Reset your password.'}</h1><p>{token ? 'Use at least 12 characters.' : 'Enter your staff email and we’ll send a reset link when email delivery is configured.'}</p><form className="inquiry-form" onSubmit={submit}>{!token && <label>Email<input autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>}{token && <label>New password<input autoComplete="new-password" type="password" required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} /></label>}{message && <p role="status" style={{color:'var(--green)',fontSize:13}}>{message}</p>}{error && <p role="alert" style={{color:'#a03636',fontSize:13}}>{error}</p>}<button className="button button-green" disabled={loading}>{loading ? 'Working…' : token ? 'Set new password' : 'Send reset link'}</button><Link className="text-link" href="/admin/login">← Back to sign in</Link></form></main>;
}

export default function ResetPasswordPage() {
  return <Suspense><ResetPasswordForm /></Suspense>;
}
