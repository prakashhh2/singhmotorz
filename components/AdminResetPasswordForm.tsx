'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export default function AdminResetPasswordForm({ resetPath = '/admin/reset-password' }: { resetPath?: string }) {
  return <Suspense><ResetPasswordForm resetPath={resetPath} /></Suspense>;
}

function ResetPasswordForm({ resetPath }: { resetPath: string }) {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const result = token
        ? await authClient.resetPassword({ newPassword: password, token })
        : await authClient.requestPasswordReset({ email: email.trim(), redirectTo: `${window.location.origin}${resetPath}` });
      if (result.error) setError('We could not complete that request.');
      else setMessage(token ? 'Password reset. You can sign in now.' : 'If that account exists, a reset link has been sent.');
    } catch { setError('We could not complete that request.'); }
    finally { setLoading(false); }
  }

  return <main className="admin-login-page admin-reset-page"><section className="admin-login-brand"><div className="admin-login-brand-inner"><Link className="admin-login-logo" href="/" aria-label="Singh Motors home"><span className="brand-mark">SM</span><span>Singh <em>Motors</em></span></Link><div className="admin-login-brand-copy"><p className="admin-login-kicker">Singh Motors · Staff portal</p><h1>Keep your<br /><em>access secure.</em></h1><p>Use the protected recovery flow to restore access to your dealership workspace.</p></div></div></section><section className="admin-login-panel"><div className="admin-login-form-wrap"><div className="admin-login-mobile-logo"><span className="brand-mark">SM</span><strong>Singh Motors</strong></div><p className="eyebrow admin-login-eyebrow">Account recovery</p><h2>{token ? 'Choose a new password.' : 'Reset your password.'}</h2><p className="admin-login-subtitle">{token ? 'Use at least 12 characters.' : 'Enter your staff email and we’ll send a reset link when email delivery is configured.'}</p><form className="admin-login-form" onSubmit={submit} noValidate>{!token && <label>Email address<input autoComplete="username" inputMode="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>}{token && <label>New password<input autoComplete="new-password" type="password" required minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} /></label>}{message && <p className="admin-login-success" role="status">{message}</p>}{error && <p className="admin-login-error" role="alert">{error}</p>}<button className="button button-green admin-login-submit" disabled={loading}>{loading ? 'Working…' : token ? 'Set new password' : 'Send reset link'}</button></form><Link className="admin-login-back" href="/admin/login"><span aria-hidden="true">←</span> Back to sign in</Link></div></section></main>;
}
