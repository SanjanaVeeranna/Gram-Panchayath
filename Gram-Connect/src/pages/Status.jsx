import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useInitialData } from '../context/InitialDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { STATUS } from '../utils/constants.js';
import BackButton from '../components/BackButton.jsx';
import Photo from '../components/Photo.jsx';
import Spinner from '../components/Spinner.jsx';
import { LocationMeta, StatusBadge, Stars, useFormatDate } from '../components/ComplaintParts.jsx';

function FeedbackForm({ id, onDone }) {
  const { t } = useLanguage();
  const showToast = useToast();
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!rating) { showToast(t('fb.pickRating')); return; }
    setBusy(true);
    try {
      await api.complaints.feedback(id, { rating: Number(rating), comment: comment.trim() });
      showToast(t('fb.done'));
      onDone();
    } catch (err) {
      showToast(err.message || t('toast.genericFail'));
    } finally { setBusy(false); }
  }

  return (
    <form className="feedback-box" onSubmit={submit}>
      <h4>{t('fb.title')}</h4>
      <label htmlFor={`rating-${id}`}>{t('fb.question')}</label>
      <select id={`rating-${id}`} required value={rating} onChange={(e) => setRating(e.target.value)}>
        <option value="">{t('fb.select')}</option>
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{t(`fb.${n}`)}</option>)}
      </select>
      <label htmlFor={`fb-${id}`}>{t('fb.comments')}</label>
      <textarea id={`fb-${id}`} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('fb.commentsPh')} />
      <button className="btn primary" type="submit" disabled={busy}>{busy && <Spinner small />}{t('fb.submit')}</button>
    </form>
  );
}

export default function Status() {
  const { t } = useLanguage();
  const fmt = useFormatDate();
  // Rendered on the server with data preloaded by server.js; the effect below then refreshes it.
  const initial = useInitialData();
  const [items, setItems] = useState(initial.complaints ?? null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api.complaints.list();
      setItems(data.complaints || []);
      setError('');
    } catch (e) { setError(e.message); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <section className="page">
      <BackButton to="/access" />
      <div className="page-heading"><h2>{t('status.title')}</h2><p>{t('status.sub')}</p></div>
      <div className="complaint-list">
        {error && <div className="empty">{error}</div>}
        {!error && items === null && <Spinner label={t('common.loading')} />}
        {items && !items.length && <div className="empty">{t('status.empty')}</div>}
        {items?.map((c) => (
          <article key={c.id} className="item-card">
            <div className="item-top">
              <div>
                <h4>{c.icon || '📋'} {c.categoryKey ? t(`cat.${c.categoryKey}`) : c.category}</h4>
                <div className="meta">{c.id} · {fmt(c.submittedAt)}</div>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <p>{c.description}</p>
            <LocationMeta complaint={c} />
            <div className="meta">{t(`msg.${c.status}`)}</div>
            {c.status === STATUS.ACCEPTED && <p className="meta">{t('status.working')}</p>}
            {c.status === STATUS.SOLVED && (
              <div className="feedback-box">
                <h4>{t('status.done')}</h4>
                <p>{c.resolution || t('status.doneDefault')}</p>
                {c.solvedPhoto && (
                  <p><strong>{t('status.photoBy')}</strong><br /><Photo src={c.solvedPhoto} alt={t('c.doneAlt')} className="feedback-photo" /></p>
                )}
                {c.feedback ? (
                  <>
                    <h4>{t('fb.yours')}</h4>
                    <Stars rating={c.feedback.rating} />
                    <p>{c.feedback.comment || t('fb.thanks')}</p>
                  </>
                ) : <FeedbackForm id={c.id} onDone={load} />}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
