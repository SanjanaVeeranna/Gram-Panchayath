import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Home() {
  const { t } = useLanguage();
  return (
    <section className="page hero">
      <div className="hero-content">
        <div className="eyebrow">{t('home.eyebrow')}</div>
        <h2>{t('home.l1')}<br />{t('home.l2')}<br />{t('home.l3')}</h2>
        <p>{t('home.desc')}</p>
        <Link to="/access" className="btn gold">{t('home.start')}</Link>
      </div>
      <div className="orb one" /><div className="orb two" /><div className="orb three" />
    </section>
  );
}
