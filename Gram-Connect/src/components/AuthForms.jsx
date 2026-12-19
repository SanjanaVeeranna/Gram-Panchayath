import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from './Spinner.jsx';

/** Shared login / sign-up panel used by both the Member and SHG portals. */
export default function AuthPanel({ role, title, subtitle, placeholderId, createdKey, onLoggedIn }) {
  const { t } = useLanguage();
  const { login, signup } = useAuth();
  const showToast = useToast();
  const [tab, setTab] = useState('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loginData, setLoginData] = useState({ userId: '', password: '' });
  const [signupData, setSignupData] = useState({ fullName: '', userId: '', password: '', confirm: '' });

  const switchTab = (next) => { setTab(next); setError(''); };

  async function handleLogin(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(role, { userId: loginData.userId.trim(), password: loginData.password });
      onLoggedIn();
    } catch (err) {
      setError(err.status === 401 ? t('auth.invalid') : err.message || t('auth.invalid'));
    } finally { setBusy(false); }
  }

  async function handleSignup(e) {
    e.preventDefault();
    setError('');
    if (signupData.password !== signupData.confirm) { setError(t('auth.mismatch')); return; }
    setBusy(true);
    try {
      const userId = signupData.userId.trim();
      await signup(role, { fullName: signupData.fullName.trim(), userId, password: signupData.password });
      setSignupData({ fullName: '', userId: '', password: '', confirm: '' });
      setLoginData({ userId, password: '' });
      switchTab('login');
      showToast(t(createdKey));
    } catch (err) {
      setError(err.message || t('toast.genericFail'));
    } finally { setBusy(false); }
  }

  const setL = (k) => (e) => setLoginData((d) => ({ ...d, [k]: e.target.value }));
  const setS = (k) => (e) => setSignupData((d) => ({ ...d, [k]: e.target.value }));

  return (
    <div className="panel login-panel">
      <div className="page-heading"><h2>{title}</h2><p>{subtitle}</p></div>
      <div className="auth-tabs">
        <button type="button" className={`auth-tab${tab === 'login' ? ' active' : ''}`} onClick={() => switchTab('login')}>{t('auth.login')}</button>
        <button type="button" className={`auth-tab${tab === 'signup' ? ' active' : ''}`} onClick={() => switchTab('signup')}>{t('auth.signup')}</button>
      </div>

      {tab === 'login' ? (
        <form onSubmit={handleLogin}>
          <div className="field"><label htmlFor={`${role}-uid`}>{t('auth.userId')}</label>
            <input id={`${role}-uid`} autoComplete="username" required value={loginData.userId} onChange={setL('userId')} placeholder={t('auth.userIdPh')} /></div>
          <div className="field"><label htmlFor={`${role}-pw`}>{t('auth.password')}</label>
            <input id={`${role}-pw`} type="password" autoComplete="current-password" required value={loginData.password} onChange={setL('password')} placeholder={t('auth.passwordPh')} /></div>
          <button className="btn primary" type="submit" disabled={busy}>{busy && <Spinner small />}{t('auth.loginBtn')}</button>
          <div className="error" role="alert">{error}</div>
        </form>
      ) : (
        <form onSubmit={handleSignup}>
          <div className="field"><label htmlFor={`${role}-fn`}>{t('auth.fullName')}</label>
            <input id={`${role}-fn`} required minLength={2} maxLength={100} value={signupData.fullName} onChange={setS('fullName')} placeholder={t('auth.fullNamePh')} /></div>
          <div className="field"><label htmlFor={`${role}-suid`}>{t('auth.createId')}</label>
            <input id={`${role}-suid`} required minLength={3} maxLength={50} autoComplete="username" value={signupData.userId} onChange={setS('userId')} placeholder={placeholderId} /></div>
          <div className="field"><label htmlFor={`${role}-spw`}>{t('auth.createPw')}</label>
            <input id={`${role}-spw`} type="password" required minLength={6} maxLength={128} autoComplete="new-password" value={signupData.password} onChange={setS('password')} placeholder={t('auth.minChars')} /></div>
          <div className="field"><label htmlFor={`${role}-scpw`}>{t('auth.confirmPw')}</label>
            <input id={`${role}-scpw`} type="password" required minLength={6} maxLength={128} autoComplete="new-password" value={signupData.confirm} onChange={setS('confirm')} placeholder={t('auth.reenter')} /></div>
          <button className="btn success" type="submit" disabled={busy}>{busy && <Spinner small />}{t('auth.signupBtn')}</button>
          <div className="error" role="alert">{error}</div>
        </form>
      )}
    </div>
  );
}
