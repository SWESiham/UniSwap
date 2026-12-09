import { useContext, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Mail, ShieldCheck, Store } from 'lucide-react';
import axios from 'axios';
import { api } from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import campusImage from '../../assets/img1.jpg';
import './AuthPage.css';

export function PasswordPage({ reset = false }: { reset?: boolean }) {
  const [params, setParams] = useSearchParams();
  const token = params.get('token') || '';
  const validToken = /^[a-f0-9]{64}$/.test(token);
  const { setUser } = useContext(AuthContext);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [visible, setVisible] = useState(false);
  const brokenLink = reset && (!validToken || invalid);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (reset && brokenLink)) return;
    const form = new FormData(event.currentTarget);
    setError('');
    const password = String(form.get('password') || '');
    if (reset && password !== form.get('confirmPassword')) {
      setError("Your passwords don't match. Please try again."); return;
    }
    if (reset && new TextEncoder().encode(password).length > 72) {
      setError('Please choose a shorter password (maximum 72 bytes).'); return;
    }
    setBusy(true);
    try {
      if (reset) {
        await api.post('/auth/reset-password', { token, password });
        // الباك بيلغي الجلسات القديمة، فنمسح الجلسة المحلية كمان.
        localStorage.removeItem('token');
        setUser(null);
        setDone(true);
        setParams({}, { replace: true });
      } else {
        await api.post('/auth/forgot-password', { email: String(form.get('email')).trim() });
        setDone(true);
      }
    } catch (failure) {
      if (reset && axios.isAxiosError(failure) && failure.response?.data?.error === 'Invalid or expired reset token') {
        setInvalid(true);
      } else {
        setError(axios.isAxiosError(failure)
          ? failure.response?.data?.error || "We couldn't connect. Please try again in a moment."
          : 'Something went wrong. Please try again.');
      }
    } finally { setBusy(false); }
  }

  const title = done ? (reset ? 'Password updated' : 'Check your inbox')
    : brokenLink ? 'This link is not valid' : reset ? 'Choose a new password' : 'Forgot your password?';
  return <main className="auth-page">
    <header className="auth-header"><Link className="auth-brand" to="/"><span><Store size={23} /></span>UniSwap</Link><Link className="auth-back" to="/login"><ArrowLeft size={16} /> Back to log in</Link></header>
    <div className="auth-layout">
      <aside className="auth-story"><span className="auth-badge"><ShieldCheck size={16} /> LET'S GET YOU BACK IN</span><h1>New password.<br /><em>Same campus community.</em></h1><p>Your next great find is still waiting.<br />We'll help you get back to it.</p><div className="auth-photo"><img src={campusImage} alt="Students sharing items on campus" /><span>A fresh start, just a few steps away.</span></div><div className="auth-story-footer"><ShieldCheck size={19} /> Reset links expire after 15 minutes.</div></aside>
      <section className="auth-card" aria-labelledby="password-title">
        <div className="auth-card-icon">{reset ? <KeyRound size={26} /> : <Mail size={26} />}</div>
        <span className="auth-eyebrow">ACCOUNT RECOVERY</span><h2 id="password-title">{title}</h2>
        {done ? <div role="status">
          <p className="auth-subtitle">{reset ? 'Your password has been changed. Log in again with your new password.' : 'We sent a password reset link to your email. Check your inbox and spam folder. The link expires in 15 minutes.'}</p>
          <Link className="auth-submit" to="/login">Back to log in <ArrowRight size={18} /></Link>
          {!reset && <button type="button" className="auth-text-button" onClick={() => { setDone(false); setError(''); }}>Try another email</button>}
        </div> : brokenLink ? <div role="alert"><p className="auth-subtitle">The reset link is missing, expired, or already used. Request a new one to continue.</p><Link className="auth-submit" to="/forgot-password">Request a new link <ArrowRight size={18} /></Link></div> : <>
          <p className="auth-subtitle">{reset ? 'Use at least 8 characters and confirm your new password below.' : "Enter your account email and we'll send you a password reset link."}</p>
          <form onSubmit={submit}><fieldset disabled={busy}>
            {!reset ? <label htmlFor="recovery-email">Email address<input id="recovery-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label> : <>
              <label htmlFor="recovery-password">New password</label><div className="auth-password"><input id="recovery-password" name="password" type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8} placeholder="Create a strong password" /><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
              <label htmlFor="recovery-confirm">Confirm new password<input id="recovery-confirm" name="confirmPassword" type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8} placeholder="Enter your new password again" /></label>
            </>}
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" type="submit">{busy ? 'Please wait…' : reset ? 'Save new password' : 'Send reset link'}{!busy && <ArrowRight size={18} />}</button>
          </fieldset></form>
          <p className="auth-switch">Remember your password? <Link to="/login">Log in</Link></p>
        </>}
      </section>
    </div><footer className="auth-footer">UniSwap · Buy less. Share more. Stay connected.</footer>
  </main>;
}
