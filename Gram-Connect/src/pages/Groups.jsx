import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { ROLES } from '../utils/constants.js';
import BackButton from '../components/BackButton.jsx';
import Spinner from '../components/Spinner.jsx';
import { useFormatDate } from '../components/ComplaintParts.jsx';

const EMPTY_FORM = {
  name: '', leaderName: '', leaderPhone: '', bankAccountNumber: '', accountOpenDate: '',
  loanTaken: '', loanPaid: '', loanPending: '', loanPurpose: '',
};

function GroupForm({ onSaved, onCancel, token }) {
  const { t } = useLanguage();
  const [form, setForm] = useState(EMPTY_FORM);
  const [members, setMembers] = useState(['']);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    const names = members.map((m) => m.trim());
    if (!names.length || names.some((n) => !n)) { setError(t('shg.errMembers')); return; }
    const leaderPhone = form.leaderPhone.trim();
    if (!/^[0-9]{10}$/.test(leaderPhone)) { setError(t('shg.errPhone')); return; }
    const [loanTaken, loanPaid, loanPending] = [form.loanTaken, form.loanPaid, form.loanPending].map((v) => Number(v || 0));
    if ([loanTaken, loanPaid, loanPending].some((n) => !Number.isFinite(n) || n < 0)) { setError(t('shg.errLoan')); return; }

    setBusy(true);
    try {
      await api.groups.create({
        name: form.name.trim(),
        leaderName: form.leaderName.trim(),
        leaderPhone,
        members: names.map((name) => ({ name })),
        bankAccountNumber: form.bankAccountNumber.trim(),
        accountOpenDate: form.accountOpenDate,
        loanTaken, loanPaid, loanPending,
        loanPurpose: form.loanPurpose.trim(),
      }, token);
      onSaved();
    } catch (err) {
      setError(err.message || t('toast.genericFail'));
    } finally { setBusy(false); }
  }

  return (
    <div className="panel" style={{ marginTop: 24 }}>
      <div className="form-title"><h3>{t('shg.addTitle')}</h3><p>{t('shg.addSub')}</p></div>
      <form onSubmit={submit}>
        <div className="field"><label htmlFor="groupName">{t('shg.name')}</label>
          <input id="groupName" required maxLength={100} value={form.name} onChange={set('name')} placeholder={t('shg.namePh')} /></div>

        <div className="subheading">{t('shg.leaderDetails')}</div>
        <div className="field"><label htmlFor="leaderName">{t('shg.leaderName')}</label>
          <input id="leaderName" required maxLength={100} value={form.leaderName} onChange={set('leaderName')} /></div>
        <div className="field"><label htmlFor="leaderPhone">{t('shg.leaderPhone')}</label>
          <input id="leaderPhone" type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} required value={form.leaderPhone} onChange={set('leaderPhone')} placeholder={t('shg.phonePh')} /></div>

        <div className="divider" />
        <div className="page-top">
          <h3 className="subheading" style={{ margin: 0 }}>{t('shg.members')}</h3>
          <button type="button" className="btn soft" onClick={() => setMembers((m) => [...m, ''])}>{t('shg.addMember')}</button>
        </div>
        {members.map((m, i) => (
          <div className="member-row" key={i}>
            <input aria-label={t('shg.memberPh')} placeholder={t('shg.memberPh')} required maxLength={100} value={m}
              onChange={(e) => setMembers((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))} />
            {members.length > 1 && (
              <button type="button" className="btn danger" onClick={() => setMembers((arr) => arr.filter((_, j) => j !== i))}>{t('shg.removeMember')}</button>
            )}
          </div>
        ))}
        <div className="hint">{t('shg.memberHint')}</div>

        <div className="divider" />
        <div className="subheading">{t('shg.bankTitle')}</div>
        <div className="field"><label htmlFor="bankAccountNumber">{t('shg.account')}</label>
          <input id="bankAccountNumber" maxLength={50} value={form.bankAccountNumber} onChange={set('bankAccountNumber')} placeholder={t('shg.accountPh')} /></div>
        <div className="field"><label htmlFor="accountOpenDate">{t('shg.openDate')}</label>
          <input id="accountOpenDate" type="date" value={form.accountOpenDate} onChange={set('accountOpenDate')} /></div>
        {[['loanTaken', 'shg.loanTaken'], ['loanPaid', 'shg.loanPaid'], ['loanPending', 'shg.loanPending']].map(([k, label]) => (
          <div className="field" key={k}><label htmlFor={k}>{t(label)}</label>
            <input id={k} type="number" min="0" step="0.01" value={form[k]} onChange={set(k)} placeholder="0" /></div>
        ))}
        <div className="field"><label htmlFor="loanPurpose">{t('shg.purpose')}</label>
          <textarea id="loanPurpose" maxLength={1000} value={form.loanPurpose} onChange={set('loanPurpose')} placeholder={t('shg.purposePh')} /></div>

        <div className="error" role="alert">{error}</div>
        <div className="inline-actions">
          <button className="btn success" type="submit" disabled={busy}>{busy && <Spinner small />}{t('shg.save')}</button>
          <button className="btn soft" type="button" onClick={onCancel}>{t('common.cancel')}</button>
        </div>
      </form>
    </div>
  );
}

export default function Groups() {
  const { t } = useLanguage();
  const fmt = useFormatDate();
  const { tokens, logout } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();

  const isShg = Boolean(tokens[ROLES.SHG]);
  const token = tokens[ROLES.SHG] || tokens[ROLES.MEMBER];
  const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api.groups.list(token);
      setGroups(data.groups || []);
      setError('');
    } catch (e) {
      if (e.status === 401 || e.status === 403) { logout(ROLES.SHG); navigate('/shg/login'); return; }
      setError(e.message);
    }
  }, [token, logout, navigate]);

  useEffect(() => { load(); }, [load]);

  async function remove(id) {
    if (!window.confirm(t('shg.confirmDelete'))) return;
    setDeletingId(id);
    try {
      await api.groups.remove(id, token);
      await load();
      showToast(t('shg.deleted'));
    } catch (e) { showToast(e.message || t('toast.genericFail')); }
    finally { setDeletingId(''); }
  }

  return (
    <section className="page">
      <div className="page-top">
        <BackButton to="/access" />
        {isShg && (
          <button className="btn danger" type="button" style={{ marginBottom: 22 }}
            onClick={() => { logout(ROLES.SHG); navigate('/access'); showToast(t('auth.loggedOut')); }}>{t('common.logout')}</button>
        )}
      </div>
      <div className="page-heading"><h2>{t('shg.title')}</h2><p>{t('shg.sub')}</p></div>
      <div className="section-title">
        <h3>{t('shg.registered')}</h3>
        <button className="btn primary" type="button" onClick={() => setShowForm(true)}>{t('shg.add')}</button>
      </div>

      <div className="group-list">
        {error && <div className="empty">{error}</div>}
        {!error && groups === null && <Spinner label={t('common.loading')} />}
        {groups && !groups.length && <div className="empty">{t('shg.empty')}</div>}
        {groups?.map((g) => (
          <article className="item-card" key={g.id}>
            <div className="item-top">
              <div>
                <h4>🤝 {g.name}</h4>
                <div className="meta">{t('shg.leader')} {g.leaderName} · {g.leaderPhone}</div>
              </div>
              <span className="status accepted">{t('shg.memberCount', { n: (g.members || []).length })}</span>
            </div>
            <div className="group-details">
              <div className="detail"><strong>{t('shg.leaderLabel')}</strong>{g.leaderName}<br />{g.leaderPhone}</div>
              <div className="detail"><strong>{t('shg.numMembers')}</strong>{(g.members || []).length}</div>
              <div className="detail"><strong>{t('shg.accountL')}</strong>{g.bankAccountNumber || t('common.notProvided')}</div>
              <div className="detail"><strong>{t('shg.openDateL')}</strong>{g.accountOpenDate || t('common.notProvided')}</div>
              <div className="detail"><strong>{t('shg.loanTakenL')}</strong>{money(g.loanTaken)}</div>
              <div className="detail"><strong>{t('shg.paidL')}</strong>{money(g.loanPaid)}</div>
              <div className="detail"><strong>{t('shg.pendingL')}</strong>{money(g.loanPending)}</div>
              <div className="detail"><strong>{t('shg.purposeL')}</strong>{g.loanPurpose || t('common.notProvided')}</div>
            </div>
            <div className="subheading">{t('shg.memberNames')}</div>
            <div className="group-details">
              {(g.members || []).map((m, i) => (
                <div className="detail" key={i}><strong>{t('shg.memberN', { n: i + 1 })}</strong>{m.name}</div>
              ))}
            </div>
            <div className="meta" style={{ marginTop: 12 }}>{t('shg.added')} {fmt(g.createdAt)}</div>
            <div className="item-actions">
              <button className="btn danger" type="button" disabled={deletingId === g.id} onClick={() => remove(g.id)}>
                {deletingId === g.id && <Spinner small />}{t('shg.deleteGroup')}
              </button>
            </div>
          </article>
        ))}
      </div>

      {showForm && (
        <GroupForm token={token} onCancel={() => setShowForm(false)}
          onSaved={async () => { setShowForm(false); await load(); showToast(t('shg.saved')); }} />
      )}
    </section>
  );
}
