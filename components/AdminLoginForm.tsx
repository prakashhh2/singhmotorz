'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { safeAdminRedirect } from '@/lib/safe-redirect';

export default function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password, rememberMe });
      if (result.error) {
        setError('Unable to sign in with those credentials. Please try again.');
        return;
      }
      const requestedPath = new URLSearchParams(window.location.search).get('next');
      router.replace(safeAdminRedirect(requestedPath));
      router.refresh();
    } catch {
      setError('Authentication is temporarily unavailable. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return <main className="admin-login-page"><section className="admin-login-brand"><div className="admin-login-brand-inner"><Link className="admin-login-logo" href="/" aria-label="Singh Motors home"><span className="brand-mark">SM</span><span>Singh <em>Motors</em></span></Link><div className="admin-login-brand-copy"><p className="admin-login-kicker">Singh Motors · Staff portal</p><h1>Your dealership.<br /><em>In control.</em></h1><p>Keep inventory, customer conversations, appointments, and every next step moving with clarity.</p></div><div className="admin-login-brand-foot"><ShieldCheck size={17} /><span>Secure staff access<br /><small>Protected by Better Auth</small></span></div></div></section><section className="admin-login-panel"><div className="admin-login-form-wrap"><div className="admin-login-mobile-logo"><span className="brand-mark">SM</span><strong>Singh Motors</strong></div><p className="eyebrow admin-login-eyebrow">Staff access</p><h2>Welcome back.</h2><p className="admin-login-subtitle">Sign in to manage your dealership.</p><form className="admin-login-form" onSubmit={submit} noValidate><label>Email address<input autoComplete="username" inputMode="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Password<div className="admin-password-field"><input autoComplete="current-password" type={showPassword ? 'text' : 'password'} required minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label><div className="admin-login-options"><label className="admin-remember"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /> <span>Remember me</span></label><Link href="/admin/forgot-password">Forgot password?</Link></div>{error && <p className="admin-login-error" role="alert">{error}</p>}<button className="button button-green admin-login-submit" disabled={loading}><LockKeyhole size={16} /> {loading ? 'Signing in…' : 'Sign in'}</button></form><Link className="admin-login-back" href="/"><ArrowLeft size={15} /> Back to public website</Link><p className="admin-login-note">Authorized Singh Motors staff only.</p></div></section></main>;
}
