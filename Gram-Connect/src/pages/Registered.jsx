import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Registered() {
  const { id } = useParams();
  const { t } = useLanguage();
  return (
    <section className="page">
      <div className="panel success-panel">
        <div className="success-icon">✅</div>
        <h2>{t('reg.title')}</h2>
        <p>{t('reg.desc')}</p>
        <div className="complaint-id">{t('reg.id')} {id}</div>
        <p className="meta">{t('reg.keep')}</p>
        <div className="inline-actions" style={{ justifyContent: 'center' }}>
          <Link to="/status" className="btn primary">{t('reg.view')}</Link>
          <Link to="/access" className="btn soft">{t('reg.portal')}</Link>
        </div>
      </div>
    </section>
  );
}
