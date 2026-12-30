import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Info, Loader2, Upload, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LoadingSpinner } from '../../components/Feedback';
import { CATEGORIES, CONDITIONS } from '../../utils/constants';
import { getErrorMessage } from '../../utils/formatters';

export const ListingFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'product',
    category: CATEGORIES[0],
    condition: 'good',
    offering: '',
    wantedExchange: '',
    wantedCategories: [],
    location: user?.location || '',
    status: 'active',
  });
  const [existingImages, setExistingImages] = useState([]);
  const [removedImages, setRemovedImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(true);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/listings/meta').then(({ data }) => {
      setCloudinaryConfigured(Boolean(data.cloudinaryConfigured));
    }).catch(() => {});

    if (isEdit) {
      api
        .get(`/listings/${id}`)
        .then(({ data }) => {
          const l = data.listing;
          setForm({
            title: l.title || '',
            description: l.description || '',
            type: l.type || 'product',
            category: l.category || CATEGORIES[0],
            condition: l.condition || 'good',
            offering: l.offering || '',
            wantedExchange: l.wantedExchange || '',
            wantedCategories: l.wantedCategories || [],
            location: l.location || '',
            status: l.status || 'active',
          });
          setExistingImages(l.images || []);
        })
        .catch((err) => {
          setError(getErrorMessage(err));
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const toggleWantedCategory = (cat) => {
    setForm((prev) => ({
      ...prev,
      wantedCategories: prev.wantedCategories.includes(cat)
        ? prev.wantedCategories.filter((c) => c !== cat)
        : [...prev.wantedCategories, cat].slice(0, 5),
    }));
  };

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    const remainingSlots = 6 - existingImages.length - newFiles.length;
    if (picked.length > remainingSlots) {
      toast.error(`You can upload at most ${remainingSlots} more image(s).`);
    }
    setNewFiles((prev) => [...prev, ...picked.slice(0, Math.max(0, remainingSlots))]);
  };

  const removeExistingImage = (img) => {
    setExistingImages((prev) => prev.filter((i) => i.url !== img.url));
    setRemovedImages((prev) => [...prev, img.publicId || img.url]);
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('description', form.description);
      formData.append('type', form.type);
      formData.append('category', form.category);
      formData.append('condition', form.type === 'service' ? 'not_applicable' : form.condition);
      formData.append('offering', form.offering);
      formData.append('wantedExchange', form.wantedExchange);
      formData.append('wantedCategories', JSON.stringify(form.wantedCategories));
      formData.append('location', form.location);
      if (isEdit) {
        formData.append('status', form.status);
        if (removedImages.length > 0) {
          formData.append('removeImages', JSON.stringify(removedImages));
        }
      }
      newFiles.forEach((file) => formData.append('images', file));

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      const { data } = isEdit
        ? await api.put(`/listings/${id}`, formData, config)
        : await api.post('/listings', formData, config);

      toast.success(isEdit ? 'Listing updated!' : 'Listing published!');
      navigate(`/listings/${data.listing._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading listing..." />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {isEdit ? 'Edit Listing' : 'Create a Barter Listing'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Describe what you are offering and clearly state what you would like in exchange.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card space-y-6 p-6 sm:p-8">
        {/* Listing Type */}
        <div>
          <label className="label-text">What are you listing?</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'product', label: 'Product / Item' },
              { value: 'service', label: 'Service / Skill' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    type: opt.value,
                    condition: opt.value === 'service' ? 'not_applicable' : prev.condition === 'not_applicable' ? 'good' : prev.condition,
                  }))
                }
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  form.type === opt.value
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="title" className="label-text">Title *</label>
          <input
            id="title"
            type="text"
            required
            minLength={3}
            maxLength={120}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input-field"
            placeholder={
              form.type === 'service'
                ? 'e.g., Full-stack Web Development (10 hours)'
                : 'e.g., Acoustic Guitar (Yamaha F310)'
            }
          />
        </div>

        {/* Category & Condition */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="label-text">Category *</label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {form.type === 'product' && (
            <div>
              <label htmlFor="condition" className="label-text">Condition *</label>
              <select
                id="condition"
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="input-field"
              >
                {CONDITIONS.filter((c) => c.value !== 'not_applicable').map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Offering & Wanted Exchange */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="offering" className="label-text">What you are offering *</label>
            <input
              id="offering"
              type="text"
              required
              maxLength={240}
              value={form.offering}
              onChange={(e) => setForm({ ...form, offering: e.target.value })}
              className="input-field"
              placeholder="e.g., Laptop with charger & sleeve"
            />
          </div>
          <div>
            <label htmlFor="wantedExchange" className="label-text">What you want in exchange *</label>
            <input
              id="wantedExchange"
              type="text"
              required
              maxLength={400}
              value={form.wantedExchange}
              onChange={(e) => setForm({ ...form, wantedExchange: e.target.value })}
              className="input-field"
              placeholder="e.g., Smartphone, iPad, or UI design help"
            />
          </div>
        </div>

        {/* Preferred categories in exchange */}
        <div>
          <label className="label-text">Preferred categories in exchange (optional, up to 5)</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const selected = form.wantedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleWantedCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    selected
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="label-text">Detailed description *</label>
          <textarea
            id="description"
            required
            minLength={10}
            maxLength={2500}
            rows={5}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
            placeholder="Share specs, usage history, what's included, and any exchange preferences..."
          />
        </div>

        {/* Location & Status */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="location" className="label-text">Location *</label>
            <input
              id="location"
              type="text"
              required
              maxLength={120}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="input-field"
              placeholder="e.g., Pune, India or Remote"
            />
          </div>
          {isEdit && (form.status === 'active' || form.status === 'reserved') && (
            <div>
              <label htmlFor="status" className="label-text">Availability</label>
              <select
                id="status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field"
              >
                <option value="active">Active (Open for offers)</option>
                <option value="reserved">Reserved (Temporarily paused)</option>
              </select>
            </div>
          )}
        </div>

        {/* Images */}
        <div>
          <label className="label-text">Photos (up to 6, JPEG/PNG/WebP, max 5 MB each)</label>
          {!cloudinaryConfigured && (
            <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Cloudinary image storage is not configured on this server yet. You can still publish
                this listing without images.
              </span>
            </div>
          )}

          {(existingImages.length > 0 || newFiles.length > 0) && (
            <div className="mb-3 flex flex-wrap gap-3">
              {existingImages.map((img) => (
                <div key={img.url} className="relative h-20 w-24 overflow-hidden rounded-xl border border-slate-200">
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(img)}
                    className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-0.5 text-white hover:bg-rose-600"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {newFiles.map((file, idx) => (
                <div key={`${file.name}-${idx}`} className="relative h-20 w-24 overflow-hidden rounded-xl border border-brand-200">
                  <img
                    src={URL.createObjectURL(file)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewFile(idx)}
                    className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-0.5 text-white hover:bg-rose-600"
                    aria-label="Remove selected image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {existingImages.length + newFiles.length < 6 && (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-brand-400 hover:bg-brand-50/40">
              <Upload className="h-6 w-6 text-slate-400" />
              <span className="mt-2 text-sm font-medium text-slate-700">
                Click to upload images
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                PNG, JPG, or WebP up to 5 MB
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary !px-6">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Publish Listing'}
          </button>
        </div>
      </form>
    </div>
  );
};
