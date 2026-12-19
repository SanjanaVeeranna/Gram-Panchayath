import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../utils/constants.js';
import BackButton from '../components/BackButton.jsx';

export default function Access() {
  const { t } = useLanguage();
  const { tokens } = useAuth();
  const cards = [
    { icon: '👨‍🌾', title: 'access.villager', desc: 'access.villagerDesc', btn: 'access.villagerBtn', to: '/report' },
    { icon: '🏛️', title: 'access.member', desc: 'access.memberDesc', btn: 'access.memberBtn', to: tokens[ROLES.MEMBER] ? '/member/dashboard' : '/member/login' },
    { icon: '🤝', title: 'access.shg', desc: 'access.shgDesc', btn: 'access.shgBtn', to: tokens[ROLES.SHG] ? '/shg/groups' : '/shg/login' },
  ];
  return (
    <section className="page">
      <BackButton to="/" />
      <div className="page-heading"><h2>{t('access.title')}</h2><p>{t('access.sub')}</p></div>
      <div className="grid access-grid">
        {cards.map((c) => (
          <article key={c.title} className="card access-card">
            <div className="big-icon">{c.icon}</div>
            <h3>{t(c.title)}</h3>
            <p>{t(c.desc)}</p>
            <Link to={c.to} className="btn primary">{t(c.btn)}</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
