import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { CATEGORIES } from '../utils/constants.js';
import BackButton from '../components/BackButton.jsx';

export default function Categories() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  return (
    <section className="page">
      <BackButton to="/access" />
      <div className="page-heading"><h2>{t('cat.title')}</h2><p>{t('cat.sub')}</p></div>
      <div className="grid category-grid">
        {CATEGORIES.map((c) => (
          <button key={c.key} type="button" className="card category-card" onClick={() => navigate(`/report/${c.key}`)}>
            <div className="big-icon">{c.icon}</div>
            <h3>{t(`cat.${c.key}`)}</h3>
          </button>
        ))}
      </div>
    </section>
  );
}
