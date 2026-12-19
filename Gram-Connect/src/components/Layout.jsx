import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Layout() {
  const { t, toggleLanguage } = useLanguage();
  const { pathname } = useLocation();

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pathname]);

  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand">
          <img className="logo" src="/logo.png" alt="GramConnect logo" width="56" height="56" />
          <div>
            <h1>GramConnect</h1>
            <p>{t('brand.tagline')}</p>
          </div>
        </Link>
        <div className="header-actions">
          <button type="button" onClick={toggleLanguage}>{t('nav.toggle')}</button>
          <Link to="/"><button type="button">{t('nav.home')}</button></Link>
          <Link to="/status"><button type="button">{t('nav.status')}</button></Link>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer">{t('footer')}</footer>
    </>
  );
}
