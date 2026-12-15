import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Building2,
  Clock,
  ThumbsUp,
  Upload,
  Send,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_TO_DEPARTMENT,
  CATEGORY_SLA_HOURS,
  BENGALURU_AREAS,
} from '../utils/constants';
import {
  checkDuplicateComplaint,
  createComplaint,
  supportComplaint,
} from '../api/complaintApi';
import { useNotifications } from '../context/NotificationContext';
import MapPicker from '../components/MapPicker';

export default function SubmitComplaint() {
  const navigate = useNavigate();
  const { refreshNotifications } = useNotifications();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Pothole',
    address: '',
    area: 'Koramangala',
  });
  const [coords, setCoords] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [duplicates, setDuplicates] = useState([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller');
      return;
    }
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleAddressSuggest = ({ address, area }) => {
    setForm((prev) => ({
      ...prev,
      address: prev.address ? prev.address : address,
      area: area || prev.area,
    }));
  };

  const submitFormPayload = async (forceCreate = false) => {
    const payload = new FormData();
    payload.append('title', form.title.trim());
    payload.append('description', form.description.trim());
    payload.append('category', form.category);
    payload.append('lat', String(coords.lat));
    payload.append('lng', String(coords.lng));
    payload.append('address', form.address.trim());
    payload.append('area', form.area.trim());
    if (forceCreate) {
      payload.append('forceCreate', 'true');
    }
    if (photo) {
      payload.append('photo', photo);
    }

    const res = await createComplaint(payload);
    await refreshNotifications();
    toast.success(res.message || 'Complaint submitted!');
    navigate(`/complaints/${res.complaint._id}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!coords) {
      toast.error('Please click on the map or use GPS to select the issue location');
      return;
    }

    try {
      setSubmitting(true);
      // Pre-check for duplicate complaints of same category within 50m
      const dupRes = await checkDuplicateComplaint({
        category: form.category,
        lat: coords.lat,
        lng: coords.lng,
      });

      if (dupRes.duplicateFound && dupRes.existingComplaints.length > 0) {
        setDuplicates(dupRes.existingComplaints);
        setShowDuplicateModal(true);
        setSubmitting(false);
        return;
      }

      await submitFormPayload(false);
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.duplicateFound) {
        setDuplicates(err.response.data.existingComplaints || []);
        setShowDuplicateModal(true);
      } else {
        toast.error(err.response?.data?.message || 'Failed to submit complaint');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSupportExisting = async (complaintId) => {
    try {
      setSubmitting(true);
      await supportComplaint(complaintId);
      toast.success('You supported the existing complaint!');
      setShowDuplicateModal(false);
      navigate(`/complaints/${complaintId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to support complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAnyway = async () => {
    try {
      setSubmitting(true);
      setShowDuplicateModal(false);
      await submitFormPayload(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const targetDepartment = CATEGORY_TO_DEPARTMENT[form.category];
  const targetSla = CATEGORY_SLA_HOURS[form.category];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Report a Civic Issue
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Pin the exact location in Bengaluru. Our system automatically routes
          your ticket and checks for nearby duplicates within 50 meters.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Complaint Title *
            </label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={150}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Deep pothole near Sony World signal"
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Issue Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:border-civic-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-civic-200 dark:border-civic-800 bg-civic-50/70 dark:bg-civic-900/30 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-civic-800 dark:text-civic-200">
              <Building2 className="h-4 w-4" />
              Auto-Routed To: {targetDepartment}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-civic-700 dark:text-civic-300">
              <Clock className="h-3.5 w-3.5" />
              Expected SLA Resolution Window: {targetSla} hours
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Detailed Description *
            </label>
            <textarea
              required
              rows={3}
              minLength={10}
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the severity, landmarks, and impact on commuters/residents..."
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:border-civic-500 focus:outline-none focus:ring-2 focus:ring-civic-500/20"
            />
          </div>
        </div>

        {/* Location Picker */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
          <h2 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Location Pin (Bengaluru Map) *
          </h2>
          <MapPicker
            value={coords}
            onChange={setCoords}
            onAddressSuggest={handleAddressSuggest}
          />

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Street / Landmark Address *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="e.g. 80 Feet Road, near Sony World"
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm focus:border-civic-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Area / Locality *
              </label>
              <input
                list="bengaluru-areas"
                required
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                placeholder="e.g. Koramangala"
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm focus:border-civic-500 focus:outline-none"
              />
              <datalist id="bengaluru-areas">
                {BENGALURU_AREAS.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
          </div>
        </div>

        {/* Photo Upload */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Photo Evidence (Optional, max 5 MB)
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-800">
              <Upload className="h-4 w-4" />
              {photo ? 'Change Photo' : 'Upload Photo'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
            {photo && (
              <span className="text-xs text-slate-600 dark:text-slate-400">{photo.name}</span>
            )}
          </div>
          {photoPreview && (
            <img
              src={photoPreview}
              alt="Preview"
              className="mt-3 h-40 w-auto rounded-xl border border-slate-200 dark:border-slate-800 object-cover"
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
          <Link
            to="/dashboard"
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-civic-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-civic-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>

      {/* Duplicate Detection Modal */}
      {showDuplicateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Similar Complaint Nearby (within 50m)
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  An unresolved <strong>{form.category}</strong> complaint already
                  exists near this pin. Supporting it boosts priority without
                  creating duplicate tickets.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {duplicates.map((dup) => (
                <div
                  key={dup._id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {dup.status}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {dup.supportCount || 0} supporter(s)
                    </span>
                  </div>
                  <h4 className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                    {dup.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{dup.address}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSupportExisting(dup._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-civic-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-civic-700"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Support This Existing Complaint
                    </button>
                    <Link
                      to={`/complaints/${dup._id}`}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setShowDuplicateModal(false)}
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Edit Location
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitAnyway}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                Submit Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

