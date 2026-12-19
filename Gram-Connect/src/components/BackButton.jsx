import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function BackButton({ to, label }) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  return (
    <button type="button" className="btn back" onClick={() => navigate(to)}>
      {label || t('common.back')}
    </button>
  );
}
