import { Navigate, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../utils/constants.js';
import AuthPanel from '../components/AuthForms.jsx';
import BackButton from '../components/BackButton.jsx';

export default function MemberLogin() {
  const { t } = useLanguage();
  const { tokens } = useAuth();
  const navigate = useNavigate();
  if (tokens[ROLES.MEMBER]) return <Navigate to="/member/dashboard" replace />;
  return (
    <section className="page">
      <BackButton to="/access" />
      <AuthPanel role={ROLES.MEMBER} title={t('auth.memberTitle')} subtitle={t('auth.memberSub')}
        placeholderId="e.g. member_ravi" createdKey="auth.created" onLoggedIn={() => navigate('/member/dashboard')} />
    </section>
  );
}
