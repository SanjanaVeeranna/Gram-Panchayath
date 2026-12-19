import { Navigate, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../utils/constants.js';
import AuthPanel from '../components/AuthForms.jsx';
import BackButton from '../components/BackButton.jsx';

export default function ShgLogin() {
  const { t } = useLanguage();
  const { tokens } = useAuth();
  const navigate = useNavigate();
  if (tokens[ROLES.SHG]) return <Navigate to="/shg/groups" replace />;
  return (
    <section className="page">
      <BackButton to="/access" />
      <AuthPanel role={ROLES.SHG} title={t('auth.shgTitle')} subtitle={t('auth.shgSub')}
        placeholderId="e.g. shg_lakshmi" createdKey="auth.shgCreated" onLoggedIn={() => navigate('/shg/groups')} />
    </section>
  );
}
