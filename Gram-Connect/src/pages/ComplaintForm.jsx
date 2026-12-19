import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { CATEGORIES } from '../utils/constants.js';
import { readAsDataURL, validateImage } from '../utils/image.js';
import BackButton from '../components/BackButton.jsx';
import Spinner from '../components/Spinner.jsx';

export default function ComplaintForm() {
  const { categoryKey } = useParams();
  const category = CATEGORIES.find((c) => c.key === categoryKey);
  const { t } = useLanguage();
  const showToast = useToast();
  const navigate = useNavigate();

  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [location, setLocation] = useState(null);
  const [locStatus, setLocStatus] = useState({ key: 'form.locHint' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!category) return <Navigate to="/report" replace />;

  async function onPhotoChange(e) {
    const file = e.target.files[0];
    setPhoto(null); setPreview('');
    if (!file) return;
    const problem = validateImage(file);
    if (problem) { e.target.value = ''; showToast(t(problem)); return; }
    try {
      setPreview(await readAsDataURL(file));
      setPhoto(file);
    } catch { showToast(t('toast.imageRead')); }
  }

  function captureLocation() {
    if (!navigator.geolocation) { setLocStatus({ key: 'form.locNoGeo' }); return; }
    setLocStatus({ key: 'form.locGetting' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setLocation(loc);
        setLocStatus({ key: 'form.latLng', vars: { lat: loc.latitude.toFixed(6), lng: loc.longitude.toFixed(6) } });
      },
      (err) => {
        setLocation(null);
        setLocStatus({ key: { 1: 'form.loc1', 2: 'form.loc2', 3: 'form.loc3' }[err.code] || 'form.locUnknown' });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    const desc = description.trim(), addr = address.trim();
    if (!desc || (!addr && !location)) { setError(t('form.required')); return; }
    setBusy(true);
    try {
      const data = await api.complaints.create({
        category: category.name,
        categoryKey: category.key,
        icon: category.icon,
        description: desc,
        address: addr,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        photo, // optional; original file, any size
      });
      showToast(t('reg.title'));
      navigate(`/registered/${encodeURIComponent(data.complaint.id)}`);
    } catch (err) {
      setError(err.message || t('form.saveFail'));
    } finally { setBusy(false); }
  }

  return (
    <section className="page">
      <BackButton to="/report" label={t('cat.back')} />
      <div className="panel">
        <div className="form-title"><h3>{category.icon} {t(`cat.${category.key}`)}</h3><p>{t('form.title')}</p></div>
        <form onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="description">{t('form.desc')}</label>
            <textarea id="description" required maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('form.descPh')} />
          </div>
          <div className="field">
            <label htmlFor="photo">{t('form.photo')}</label>
            <input id="photo" type="file" accept="image/*" onChange={onPhotoChange} />
            <div className="hint">{t('form.photoHint')}</div>
            {preview && <img className="preview" src={preview} alt={t('form.photoAlt')} />}
          </div>
          <div className="field">
            <label htmlFor="manualAddress">{t('form.address')}</label>
            <div className="location-box">
              <input id="manualAddress" type="text" maxLength={500} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('form.addressPh')} />
              <button className="btn soft" type="button" onClick={captureLocation}>{t('form.capture')}</button>
              <div className="coords">{t(locStatus.key, locStatus.vars)}</div>
            </div>
          </div>
          <button className="btn success" type="submit" disabled={busy}>{busy && <Spinner small />}{t('form.submit')}</button>
          <div className="error" role="alert">{error}</div>
        </form>
      </div>
    </section>
  );
}
