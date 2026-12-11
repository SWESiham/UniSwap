import { LanguageSwitcher } from "../../components/ThemeLanguageControls";
import { accountErrorKey } from "./accountErrorKey";
import { useTranslation } from "react-i18next";
import { useContext, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck, Store } from 'lucide-react';
import axios from 'axios';
import { api } from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import campusImage from '../../assets/img1.jpg';
import './AuthPage.css';

export function AuthPage({ register = false }: { register?: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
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
      setError("account.mismatch"); return;
    }
    if (register && new TextEncoder().encode(password).length > 72) {
      setError("account.shorter"); return;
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
        setError(accountErrorKey(failure.response?.data?.error, failure.response ? "account.generic" : "account.network"));
      } else if (failure instanceof Error && failure.message.includes('Invalid URL')) {
        setError("account.config");
      } else {
        setError("account.generic");
      }
    } finally { setBusy(false); }
  }
  return <main className="auth-page">
    <header className="auth-header">
      <Link className="auth-brand" to="/"><span><Store size={23} /></span>UniSwap</Link>
      <div className="auth-header-actions"><Link className="auth-back" to="/"><ArrowLeft size={16} /> {t("account.backMarket")}</Link><LanguageSwitcher /></div>
    </header>
    <div className="auth-layout">
      <aside className="auth-story">
        <span className="auth-badge"><GraduationCap size={16} /> {t("account.campus")}</span>
        <h1>{t("account.less")}<br /><em>{t("account.more")}</em></h1>
        <p>{t("account.find")}<br />{t("account.nextFind")}</p>
        <div className="auth-photo"><img src={campusImage} alt={t("account.photo")} /><span>{t("account.secondChapter")}</span></div>
        <div className="auth-story-footer"><ShieldCheck size={19} /> {t("account.community")}</div>
      </aside>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-icon"><GraduationCap size={27} /></div>
        <span className="auth-eyebrow">{register ? t("account.join") : t("account.connected")}</span>
        <h2 id="auth-title">{created ? t("account.created") : register ? t("account.createTitle") : t("account.welcome")}</h2>
        <p className="auth-subtitle">{created ? t("account.ready") : register ? t("account.finds") : t("account.resume")}</p>
        {created ? <Link className="auth-submit" to="/login">{t("account.continueLogin")} <ArrowRight size={18} /></Link> : <>
          {!register && state?.passwordChanged && <p role="status">{t("account.changed")}</p>}
          <form onSubmit={submit}><fieldset disabled={busy}>
            {register && <label htmlFor="auth-name">{t("account.fullName")}<input id="auth-name" name="name" autoComplete="name" placeholder={t("account.nameHint")} required maxLength={100} pattern=".*\S.*" /></label>}
            <label htmlFor="auth-email">{t("account.email")}<input id="auth-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
            <label htmlFor="auth-password">{t("account.password")}</label>
            <div className="auth-password"><input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? t("account.strong") : t("account.enterPassword")} required minLength={register ? 8 : 1} aria-describedby={register ? 'password-help' : undefined} /><button type="button" aria-label={showPassword ? t("account.hide") : t("account.show")} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            {register && <><small id="password-help">{t("account.minimum")}</small><label htmlFor="auth-confirm">{t("account.confirm")}<input id="auth-confirm" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder={t("account.againPassword")} required minLength={8} /></label></>}
            {!register && <Link className="auth-forgot" to="/forgot-password">{t("account.forgotShort")}</Link>}
            {error && <div className="auth-error" role="alert">{t(error)}</div>}
            <button className="auth-submit" type="submit">{busy ? t("account.wait") : register ? t("account.create") : t("account.login")}{!busy && <ArrowRight size={18} />}</button>
          </fieldset></form>
          <p className="auth-switch">{register ? t("account.already") : t("account.newHere")} <Link to={register ? '/login' : '/register'}>{register ? t("account.login") : t("account.createLink")}</Link></p>
        </>}
        <div className="auth-note"><ShieldCheck size={16} /> {t("account.campusNote")}</div>
      </section>
    </div>
    <footer className="auth-footer">{t("account.footer")}</footer>
  </main>;
}
