import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <section className="page">
      <div className="panel success-panel">
        <div className="success-icon">🧭</div>
        <h2 style={{ color: 'var(--navy)' }}>{t('notFound.title')}</h2>
        <p>{t('notFound.desc')}</p>
        <Link to="/" className="btn primary">{t('nav.home')}</Link>
      </div>
    </section>
  );
}
