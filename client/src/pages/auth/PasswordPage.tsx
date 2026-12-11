import { LanguageSwitcher } from "../../components/ThemeLanguageControls";
import { accountErrorKey } from "./accountErrorKey";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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
      setError("account.mismatch"); return;
    }
    if (reset && new TextEncoder().encode(password).length > 72) {
      setError("account.shorter"); return;
    }
    setBusy(true);
    try {
      if (reset) {
        await api.post('/api/auth/reset-password', { token, password });
        // الباك بيلغي الجلسات القديمة، فنمسح الجلسة المحلية كمان.
        localStorage.removeItem('token');
        setUser(null);
        setDone(true);
        setParams({}, { replace: true });
      } else {
        await api.post('/api/auth/forgot-password', { email: String(form.get('email')).trim() });
        setDone(true);
      }
    } catch (failure) {
      if (reset && axios.isAxiosError(failure) && failure.response?.data?.error === 'Invalid or expired reset token') {
        setInvalid(true);
      } else {
        setError(axios.isAxiosError(failure)
          ? accountErrorKey(failure.response?.data?.error, failure.response ? "account.generic" : "account.network")
          : "account.generic");
      }
    } finally { setBusy(false); }
  }

  const title = done ? (reset ? t("account.updated") : t("account.inbox"))
    : brokenLink ? t("account.invalidLink") : reset ? t("account.choose") : t("account.forgot");
  return <main className="auth-page">
    <header className="auth-header"><Link className="auth-brand" to="/"><span><Store size={23} /></span>UniSwap</Link><div className="auth-header-actions"><Link className="auth-back" to="/login"><ArrowLeft size={16} /> {t("account.backLogin")}</Link><LanguageSwitcher /></div></header>
    <div className="auth-layout">
      <aside className="auth-story"><span className="auth-badge"><ShieldCheck size={16} /> {t("account.backIn")}</span><h1>{t("account.newPasswordLine")}<br /><em>{t("account.sameCampus")}</em></h1><p>{t("account.waiting")}<br />{t("account.helpBack")}</p><div className="auth-photo"><img src={campusImage} alt={t("account.photo")} /><span>{t("account.fresh")}</span></div><div className="auth-story-footer"><ShieldCheck size={19} /> {t("account.expires")}</div></aside>
      <section className="auth-card" aria-labelledby="password-title">
        <div className="auth-card-icon">{reset ? <KeyRound size={26} /> : <Mail size={26} />}</div>
        <span className="auth-eyebrow">{t("account.recovery")}</span><h2 id="password-title">{title}</h2>
        {done ? <div role="status">
          <p className="auth-subtitle">{reset ? t("account.resetDone") : t("account.sent")}</p>
          <Link className="auth-submit" to="/login">{t("account.backLogin")} <ArrowRight size={18} /></Link>
          {!reset && <button type="button" className="auth-text-button" onClick={() => { setDone(false); setError(''); }}>{t("account.another")}</button>}
        </div> : brokenLink ? <div role="alert"><p className="auth-subtitle">{t("account.badLink")}</p><Link className="auth-submit" to="/forgot-password">{t("account.requestLink")} <ArrowRight size={18} /></Link></div> : <>
          <p className="auth-subtitle">{reset ? t("account.resetHint") : t("account.forgotHint")}</p>
          <form onSubmit={submit}><fieldset disabled={busy}>
            {!reset ? <label htmlFor="recovery-email">{t("account.email")}<input id="recovery-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label> : <>
              <label htmlFor="recovery-password">{t("account.newPassword")}</label><div className="auth-password"><input id="recovery-password" name="password" type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8} placeholder={t("account.strong")} /><button type="button" aria-label={visible ? t("account.hide") : t("account.show")} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
              <label htmlFor="recovery-confirm">{t("account.confirmNew")}<input id="recovery-confirm" name="confirmPassword" type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8} placeholder={t("account.againNew")} /></label>
            </>}
            {error && <div className="auth-error" role="alert">{t(error)}</div>}
            <button className="auth-submit" type="submit">{busy ? t("account.wait") : reset ? t("account.savePassword") : t("account.sendLink")}{!busy && <ArrowRight size={18} />}</button>
          </fieldset></form>
          <p className="auth-switch">{t("account.remember")} <Link to="/login">{t("account.login")}</Link></p>
        </>}
      </section>
    </div><footer className="auth-footer">{t("account.footer")}</footer>
  </main>;
}
