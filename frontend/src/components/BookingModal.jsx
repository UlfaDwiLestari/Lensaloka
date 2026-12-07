import React, { useEffect, useState } from 'react';
import { X, Calendar, MapPin, MessageCircle, ExternalLink, Camera } from 'lucide-react';
import api from '../services/api';
import { formatRupiah, formatPriceUnit } from '../utils/formatters';

function toLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BookingModal({
  isOpen,
  onClose,
  photographer,
  preselectedSpot = null,
  spots = [],
  categories = [],
  onNotify,
  onSuccess
}) {
  const [spotId, setSpotId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [sessionLocationType, setSessionLocationType] = useState('spot');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultLocation = photographer?.service_type === 'studio' ? 'studio' : 'spot';
      const hasPreselectedSpot = Boolean(preselectedSpot?.spot_id);
      setSpotId(
        defaultLocation === 'spot' && hasPreselectedSpot
          ? String(preselectedSpot.spot_id)
          : ''
      );
      const defaultSkill = photographer?.skill_ids?.[0] ? String(photographer.skill_ids[0]) : '';
      setCategoryId(defaultSkill);
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 2);
      setSessionDate(toLocalDateString(targetDate));
      setSessionLocationType(defaultLocation);
      setNotes('');
      setWhatsappUrl('');
    }
  }, [isOpen, photographer, preselectedSpot]);

  if (!isOpen || !photographer) return null;

  const photographerCategories = categories.filter(
    (c) => c.target_type === 'photographer' || c.target_type === 'both'
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        photographer_id: photographer.photographer_id,
        spot_id:
          sessionLocationType === 'studio' || !spotId ? null : Number(spotId),
        session_location_type: sessionLocationType,
        category_id: categoryId ? Number(categoryId) : null,
        session_date: sessionDate,
        notes
      };
      const res = await api.post('/inquiries', payload);
      const url = res.data?.data?.whatsapp_url || '';
      setWhatsappUrl(url);
      onNotify(res.data?.message || 'Permintaan booking berhasil dicatat.', 'success');
      if (onSuccess) onSuccess(res.data?.data?.inquiry);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal membuat permintaan booking.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#E5E2DC] bg-[#F8F7F4] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C26D1F] text-white">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#141413]">
                Booking & Tanya Jadwal Fotografer
              </h2>
              <p className="text-xs font-medium text-[#57534E]">
                {photographer.studio_name} • Mulai{' '}
                <span className="font-bold text-[#141413] tabular-nums">
                  {formatRupiah(photographer.price_start)}
                </span>{' '}
                ({formatPriceUnit(photographer.price_unit)})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E5E2DC] bg-white p-2 text-[#57534E] transition hover:text-[#141413]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {whatsappUrl ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#141413]">
                  Permintaan Tercatat di Riwayat Booking
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                  Sistem telah mencatat rencana sesi Anda agar nanti dapat divalidasi untuk
                  pengisian ulasan. Jika tab WhatsApp tidak terbuka otomatis, klik tombol di bawah.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Lanjutkan Chat di WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-4 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#E5E2DC]/60"
                >
                  Selesai
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#141413]">
                    <Calendar className="h-3.5 w-3.5 text-[#C26D1F]" />
                    <span>Tanggal Rencana Sesi</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={sessionDate}
                    min={toLocalDateString(new Date())}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141413]">
                    Kategori Layanan
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {photographerCategories.map((cat) => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.category_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#141413]">
                    <MapPin className="h-3.5 w-3.5 text-[#C26D1F]" />
                    <span>Spot Foto Tujuan (Opsional)</span>
                  </label>
                  <select
                    value={spotId}
                    onChange={(e) => setSpotId(e.target.value)}
                    disabled={sessionLocationType === 'studio'}
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {sessionLocationType === 'studio'
                        ? 'Lokasi Studio Fotografer'
                        : 'Lokasi Bebas / Diskusikan di WhatsApp'}
                    </option>
                    {spots.map((sp) => (
                      <option key={sp.spot_id} value={sp.spot_id}>
                        {sp.spot_name} ({sp.category_name})
                      </option>
                    ))}
                  </select>
                  {sessionLocationType === 'studio' && (
                    <p className="mt-1 text-[10px] font-medium text-[#8A857D]">
                      Sesi berlangsung di studio fotografer, spot tidak diperlukan.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141413]">
                    Lokasi Sesi
                  </label>
                  <select
                    value={sessionLocationType}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSessionLocationType(next);
                      if (next === 'studio') {
                        setSpotId('');
                      }
                    }}
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
                  >
                    <option value="spot">Di Spot / Outdoor</option>
                    <option value="studio">Di Studio Fotografer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#141413]">
                  Catatan & Konsep Pemotretan
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Sesi foto wisuda berdua mulai pukul 07.00 pagi, butuh arahan pose."
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#E5E2DC] bg-white px-4 py-2.5 text-xs font-bold text-[#57534E] hover:text-[#141413]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 rounded-xl bg-[#C26D1F] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#9A5416] disabled:opacity-60"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{submitting ? 'Mencatat...' : 'Catat & Hubungi via WhatsApp'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
