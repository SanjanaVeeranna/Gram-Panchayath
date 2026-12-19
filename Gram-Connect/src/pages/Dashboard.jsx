import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { ROLES, STATUS } from '../utils/constants.js';
import { validateImage } from '../utils/image.js';
import Photo from '../components/Photo.jsx';
import Spinner from '../components/Spinner.jsx';
import { LocationMeta, StatusBadge, Stars, useFormatDate } from '../components/ComplaintParts.jsx';

function SolveBox({ onSolve }) {
  const { t } = useLanguage();
  const showToast = useToast();
  const [file, setFile] = useState(null);
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);

  function onFile(e) {
    const f = e.target.files[0];
    if (!f) { setFile(null); return; }
    const problem = validateImage(f);
    if (problem) { e.target.value = ''; setFile(null); showToast(t(problem)); return; }
    setFile(f);
  }

  async function submit() {
    setBusy(true);
    try { await onSolve({ solvedPhoto: file, resolution: resolution.trim() }); }
    finally { setBusy(false); }
  }

  return (
    <div className="feedback-box">
      <h4>{t('c.proofTitle')}</h4>
      <p className="meta">{t('c.proofDesc')}</p>
      <input type="file" accept="image/*" onChange={onFile} aria-label={t('c.proofTitle')} />
      <textarea maxLength={1000} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder={t('c.resolutionPh')} />
      <button className="btn success" type="button" disabled={busy} onClick={submit}>{busy && <Spinner small />}{t('c.markSolved')}</button>
    </div>
  );
}

function ComplaintCard({ c, working, onAccept, onSolve, onDelete }) {
  const { t } = useLanguage();
  const fmt = useFormatDate();
  const deleteBtn = (
    <button className="btn danger" type="button" disabled={working} onClick={() => onDelete(c.id)}>
      {working === 'delete' && <Spinner small />}{t('common.delete')}
    </button>
  );

  return (
    <article className="item-card">
      <div className="item-top">
        <div>
          <h4>{c.icon || '📋'} {c.categoryKey ? t(`cat.${c.categoryKey}`) : c.category}</h4>
          <div className="meta">{c.id} · {t('c.submitted')} {fmt(c.submittedAt)}</div>
        </div>
        <StatusBadge status={c.status} />
      </div>
      <p>{c.description}</p>
      <LocationMeta complaint={c} />
      {c.photo && <p><Photo src={c.photo} alt={t('c.photoAlt')} /></p>}

      {c.status === STATUS.PENDING && (
        <div className="item-actions">
          <button className="btn success" type="button" disabled={working} onClick={() => onAccept(c.id)}>
            {working === 'accept' && <Spinner small />}{t('c.accept')}
          </button>
          {deleteBtn}
        </div>
      )}

      {c.status === STATUS.ACCEPTED && (
        <>
          <div className="meta">{t('c.accepted')} {fmt(c.acceptedAt)}<br />{t('msg.Accepted')}</div>
          <SolveBox onSolve={(p) => onSolve(c.id, p)} />
          <div className="item-actions">{deleteBtn}</div>
        </>
      )}

      {c.status === STATUS.SOLVED && (
        <>
          <div className="meta">
            {t('c.accepted')} {fmt(c.acceptedAt)}<br />
            {t('c.solved')} {fmt(c.solvedAt)}<br />
            {c.resolution || t('c.doneDefault')}
          </div>
          {c.solvedPhoto && <p><strong>{t('c.donePhoto')}</strong><br /><Photo src={c.solvedPhoto} alt={t('c.doneAlt')} /></p>}
          {c.feedback ? (
            <div className="feedback-box">
              <h4>{t('c.vFeedback')}</h4>
              <Stars rating={c.feedback.rating} />
              <p>{c.feedback.comment || t('c.noComment')}</p>
            </div>
          ) : <div className="meta">{t('c.waitingFeedback')}</div>}
          <div className="item-actions">{deleteBtn}</div>
        </>
      )}
    </article>
  );
}

export default function Dashboard() {
  const { t } = useLanguage();
  const { tokens, users, logout } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();
  const token = tokens[ROLES.MEMBER];

  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [working, setWorking] = useState({}); // complaint id -> 'accept' | 'solve' | 'delete'

  const handleAuthError = useCallback((e) => {
    if (e.status === 401) { logout(ROLES.MEMBER); navigate('/member/login'); }
    showToast(e.message || t('toast.genericFail'));
  }, [logout, navigate, showToast, t]);

  const load = useCallback(async () => {
    try {
      const data = await api.complaints.list();
      setItems(data.complaints || []);
      setError('');
    } catch (e) { setError(e.message); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const list = items || [];
    return {
      total: list.length,
      pending: list.filter((c) => c.status === STATUS.PENDING).length,
      accepted: list.filter((c) => c.status === STATUS.ACCEPTED).length,
      solved: list.filter((c) => c.status === STATUS.SOLVED).length,
    };
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items || []).filter((c) =>
      (filter === 'all' || c.status === filter) &&
      (!q || [c.id, c.description, c.address, c.category].some((v) => (v || '').toLowerCase().includes(q)))
    );
  }, [items, filter, query]);

  const run = (action, fn, okMsg) => async (...args) => {
    const id = args[0];
    setWorking((w) => ({ ...w, [id]: action }));
    try { await fn(...args); await load(); showToast(t(okMsg)); } catch (e) { handleAuthError(e); }
    finally { setWorking((w) => { const { [id]: _done, ...rest } = w; return rest; }); }
  };
  const accept = run('accept', (id) => api.complaints.accept(id, token), 'c.acceptedToast');
  const solve = run('solve', (id, p) => api.complaints.solve(id, p, token), 'c.solvedToast');
  const remove = (id) => {
    if (!window.confirm(t('c.confirmDelete'))) return;
    return run('delete', (i) => api.complaints.remove(i, token), 'c.deleted')(id);
  };

  const FILTERS = [['all', t('dash.filter.all')], [STATUS.PENDING, t('dash.pending')], [STATUS.ACCEPTED, t('dash.accepted')], [STATUS.SOLVED, t('dash.solved')]];

  return (
    <section className="page">
      <div className="page-top">
        <div>
          <h2 style={{ color: 'var(--navy)', margin: 0 }}>{t('dash.title')}</h2>
          <p style={{ color: 'var(--muted)', margin: '6px 0' }}>
            {users[ROLES.MEMBER] ? `${t('auth.welcome', { name: users[ROLES.MEMBER].fullName })} · ` : ''}{t('dash.sub')}
          </p>
        </div>
        <button className="btn danger" type="button" onClick={() => { logout(ROLES.MEMBER); navigate('/access'); showToast(t('auth.loggedOut')); }}>{t('common.logout')}</button>
      </div>

      <div className="stats">
        <div className="stat"><span>{t('dash.total')}</span><strong>{counts.total}</strong></div>
        <div className="stat s-pending"><span>{t('dash.pending')}</span><strong>{counts.pending}</strong></div>
        <div className="stat s-accepted"><span>{t('dash.accepted')}</span><strong>{counts.accepted}</strong></div>
        <div className="stat s-solved"><span>{t('dash.solved')}</span><strong>{counts.solved}</strong></div>
      </div>

      <div className="section-title"><h3>{t('dash.list')}</h3></div>
      <div className="toolbar">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('dash.search')} aria-label={t('dash.search')} />
        <div className="chips">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" className={`chip${filter === key ? ' active' : ''}`} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="complaint-list">
        {error && <div className="empty">{error}</div>}
        {!error && items === null && <Spinner label={t('common.loading')} />}
        {items && !items.length && <div className="empty">{t('dash.empty')}</div>}
        {items && items.length > 0 && !visible.length && <div className="empty">{t('dash.noMatch')}</div>}
        {visible.map((c) => <ComplaintCard key={c.id} c={c} working={working[c.id]} onAccept={accept} onSolve={solve} onDelete={remove} />)}
      </div>
    </section>
  );
}
