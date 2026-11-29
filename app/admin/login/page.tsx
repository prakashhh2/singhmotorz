'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password, rememberMe });
      if (result.error) setError('Unable to sign in with those credentials.');
      else { router.replace('/admin/vehicles'); router.refresh(); }
    } catch { setError('Unable to sign in with those credentials.'); }
    finally { setLoading(false); }
  }

  return <main className="content-narrow"><p className="eyebrow">Staff access</p><h1>Sign in to Singh Motors.</h1><p>Use your Singh Motors staff account.</p><form className="inquiry-form" onSubmit={submit}><label>Email<input autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label><label>Password<div style={{position:'relative'}}><input autoComplete="current-password" style={{paddingRight:44,width:'100%'}} type={showPassword ? 'text' : 'password'} required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)} style={{position:'absolute',right:8,top:8,border:0,background:'transparent',color:'var(--muted)',padding:4}}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label><label style={{display:'flex',alignItems:'center',gap:8,fontWeight:500}}><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /> Remember me</label>{error && <p role="alert" style={{color:'#a03636',fontSize:13}}>{error}</p>}<button className="button button-green" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button><Link className="text-link" href="/reset-password">Forgot password?</Link><Link className="text-link" href="/">← Back to public site</Link></form></main>;
}
