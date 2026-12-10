import { useContext, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck, Store } from 'lucide-react';
import axios from 'axios';
import { api } from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import campusImage from '../../assets/img1.jpg';
import './AuthPage.css';

export function AuthPage({ register = false }: { register?: boolean }) {
  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    setError('');
    if (register && password !== form.get('confirmPassword')) {
      setError("Your passwords don't match. Please try again."); return;
    }
    if (register && new TextEncoder().encode(password).length > 72) {
      setError('Please choose a shorter password (maximum 72 bytes).'); return;
    }
    setBusy(true);
    try {
      // بعد إنشاء الحساب، المستخدم يقدر يدخل بإيميله وباسورده.
      if (register) {
        await api.post('/api/auth/register', { name: String(form.get('name')).trim(), email, password });
        setCreated(true);
      } else {
        const response = await api.post('/api/auth/login', { email, password });
        localStorage.setItem('token', response.data.token);
        setUser({
          ...response.data.user,
          _id: response.data.user.id,
        });
        navigate('/', { replace: true });
      }
    } catch (failure) {
      if (axios.isAxiosError(failure)) {
        setError(
          failure.response?.data?.error
            || "We couldn't connect. Please try again in a moment.",
        );
      } else if (failure instanceof Error && failure.message.includes('Invalid URL')) {
        setError('API URL is misconfigured. Set VITE_API_BASE_URL=http://localhost:5000 in client/.env and restart the dev server.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally { setBusy(false); }
  }
  return <main className="auth-page">
    <header className="auth-header">
      <Link className="auth-brand" to="/"><span><Store size={23} /></span>UniSwap</Link>
      <Link className="auth-back" to="/"><ArrowLeft size={16} /> Back to marketplace</Link>
    </header>
    <div className="auth-layout">
      <aside className="auth-story">
        <span className="auth-badge"><GraduationCap size={16} /> YOUR CAMPUS MARKETPLACE</span>
        <h1>A little less clutter.<br /><em>A lot more possibility.</em></h1>
        <p>Find what you need. Pass on what you don't.<br />Your next great find is right here on campus.</p>
        <div className="auth-photo"><img src={campusImage} alt="Students sharing items on campus" /><span>Good things deserve a second chapter.</span></div>
        <div className="auth-story-footer"><ShieldCheck size={19} /> Made for students. Built around community.</div>
      </aside>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-icon"><GraduationCap size={27} /></div>
        <span className="auth-eyebrow">{register ? 'JOIN YOUR CAMPUS COMMUNITY' : 'YOUR CAMPUS, CONNECTED'}</span>
        <h2 id="auth-title">{created ? "You're part of UniSwap!" : register ? 'Create your account' : 'Welcome back'}</h2>
        <p className="auth-subtitle">{created ? 'Your account is ready. Log in to start exploring.' : register ? 'Good finds and new connections start here.' : 'Log in to pick up where you left off.'}</p>
        {created ? <Link className="auth-submit" to="/login">Continue to log in <ArrowRight size={18} /></Link> : <>
          <form onSubmit={submit}><fieldset disabled={busy}>
            {register && <label htmlFor="auth-name">Full name<input id="auth-name" name="name" autoComplete="name" placeholder="Your full name" required maxLength={100} pattern=".*\S.*" /></label>}
            <label htmlFor="auth-email">Email address<input id="auth-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
            <label htmlFor="auth-password">Password</label>
            <div className="auth-password"><input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'Create a strong password' : 'Enter your password'} required minLength={register ? 8 : 1} aria-describedby={register ? 'password-help' : undefined} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            {register && <><small id="password-help">Use at least 8 characters.</small><label htmlFor="auth-confirm">Confirm password<input id="auth-confirm" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter your password again" required minLength={8} /></label></>}
            {!register && <Link className="auth-forgot" to="/forgot-password">Forgot password?</Link>}
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" type="submit">{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}{!busy && <ArrowRight size={18} />}</button>
          </fieldset></form>
          <p className="auth-switch">{register ? 'Already part of UniSwap?' : 'New to UniSwap?'} <Link to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</Link></p>
        </>}
        <div className="auth-note"><ShieldCheck size={16} /> Your next campus connection starts here.</div>
      </section>
    </div>
    <footer className="auth-footer">UniSwap · Buy less. Share more. Stay connected.</footer>
  </main>;
}
