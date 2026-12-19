import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { STATUS } from '../utils/constants.js';

const CLASS = { [STATUS.PENDING]: 'pending', [STATUS.ACCEPTED]: 'accepted', [STATUS.SOLVED]: 'solved' };

export function StatusBadge({ status }) {
  const { t } = useLanguage();
  return <span className={`status ${CLASS[status] || 'pending'}`}>{t(`status.${status}`)}</span>;
}

export function Stars({ rating }) {
  const { t } = useLanguage();
  const n = Math.max(0, Math.min(5, Number(rating || 0)));
  return <div className="feedback-rating">{t('c.rating')} {'★'.repeat(n)}{'☆'.repeat(5 - n)}</div>;
}

export function LocationMeta({ complaint: c }) {
  const { t } = useLanguage();
  const hasCoords = c.latitude != null && c.longitude != null;
  if (!c.address && !hasCoords) return null;
  return (
    <div className="meta">
      {c.address && <div>{t('c.address')} {c.address}</div>}
      {hasCoords && <div>{t('c.lat')} {c.latitude} · {t('c.lng')} {c.longitude}</div>}
    </div>
  );
}

/**
 * Local-time formatting depends on the viewer's timezone, which the server
 * doesn't know. Render a stable UTC date first (identical on server and client),
 * then switch to the viewer's local format once mounted.
 */
export function useFormatDate() {
  const { lang } = useLanguage();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (iso) => {
    if (!iso) return '—';
    return mounted ? new Date(iso).toLocaleString(lang === 'kn' ? 'kn-IN' : undefined) : iso.slice(0, 10);
  };
}
