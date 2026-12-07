import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  MapPin,
  MessageCircle,
  CheckCircle2,
  XCircle,
  Star,
  LogIn,
  RefreshCw
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatDateIndo,
  getInquiryStatusBadge,
  formatWhatsAppUrl
} from '../utils/formatters';

export default function BookingHistory({ onOpenAuth, onNotify }) {
  const { user } = useAuth();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(false);

  const [reviewModalInquiry, setReviewModalInquiry] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadInquiries = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.get('/inquiries/my');
      setInquiries(res.data?.data || []);
    } catch {
      onNotify('Gagal memuat riwayat booking.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, onNotify]);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  const handleStatusChange = async (inquiryId, nextStatus) => {
    try {
      const res = await api.patch(`/inquiries/${inquiryId}/status`, { status: nextStatus });
      setInquiries((prev) =>
        prev.map((item) =>
          item.inquiry_id === inquiryId ? { ...item, status: nextStatus } : item
        )
      );
      onNotify(res.data?.message || 'Status booking diperbarui.', 'success');
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal memperbarui status.', 'error');
    }
  };

  const handleSubmitInquiryReview = async (e) => {
    e.preventDefault();
    if (!reviewModalInquiry) return;
    setSubmittingReview(true);
    try {
      const res = await api.post('/reviews', {
        photographer_id: reviewModalInquiry.photographer_id,
        inquiry_id: reviewModalInquiry.inquiry_id,
        rating,
        comment
      });
      onNotify(res.data?.message || 'Ulasan terverifikasi berhasil dikirim.', 'success');
      setReviewModalInquiry(null);
      setComment('');
      setRating(5);
      await loadInquiries();
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal mengirim ulasan.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 shadow-sm">
          <CalendarClock className="mx-auto h-10 w-10 text-[#C26D1F]" />
          <h1 className="mt-3 text-xl font-extrabold text-[#141413]">
            Riwayat Booking & Permintaan Sesi
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
            Silakan masuk ke akun klien atau fotografer untuk memantau jadwal sesi foto yang telah
            dihubungi melalui WhatsApp.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#C26D1F] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#9A5416]"
          >
            <LogIn className="h-4 w-4" />
            <span>Masuk ke Akun</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2DC] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141413]">
            Riwayat Booking & Koordinasi Sesi
          </h1>
          <p className="mt-1 text-xs text-[#57534E]">
            Seluruh riwayat klik WhatsApp tercatat otomatis sebagai validasi sesi pemotretan.
          </p>
        </div>
        <button
          type="button"
          onClick={loadInquiries}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-bold text-[#141413] hover:bg-[#F8F7F4]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Muat Ulang</span>
        </button>
      </div>

      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-[#E5E2DC] bg-white"
            />
          ))}
        </div>
      ) : inquiries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#E5E2DC] bg-white p-10 text-center">
          <CalendarClock className="mx-auto h-8 w-8 text-[#57534E]" />
          <h3 className="mt-2 text-base font-extrabold text-[#141413]">
            Belum Ada Riwayat Permintaan Sesi
          </h3>
          <p className="mt-1 text-xs text-[#57534E]">
            Pilih spot foto di peta atau buka daftar fotografer untuk mulai menghubungi fotografer.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {inquiries.map((item) => {
            const badge = getInquiryStatusBadge(item.status);
            const isIncoming = item.direction === 'incoming';
            const targetPhone = isIncoming ? item.client_phone : item.business_whatsapp;
            const waText = isIncoming
              ? `Halo Kak ${item.client_name}, saya dari ${item.studio_name} menindaklanjuti permintaan booking sesi foto tanggal ${formatDateIndo(item.session_date)}.`
              : `Halo ${item.studio_name}, saya ${user.full_name} ingin menindaklanjuti jadwal sesi foto tanggal ${formatDateIndo(item.session_date)}.`;

            return (
              <div
                key={item.inquiry_id}
                className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          isIncoming
                            ? 'bg-sky-50 text-sky-800'
                            : 'bg-[#FDF4EB] text-[#C26D1F]'
                        }`}
                      >
                        {isIncoming ? 'Pesanan Masuk' : 'Permintaan Keluar'}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          item.session_location_type === 'studio'
                            ? 'bg-violet-50 text-violet-800'
                            : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {item.session_location_type === 'studio'
                          ? 'Sesi di Studio'
                          : 'Sesi di Spot'}
                      </span>
                      <span className="font-mono text-[11px] text-[#57534E]">
                        #{item.inquiry_id}
                      </span>
                    </div>

                    <h2 className="mt-2 text-base font-extrabold text-[#141413]">
                      {isIncoming
                        ? `Klien: ${item.client_name}`
                        : `Fotografer: ${item.studio_name}`}
                    </h2>

                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E]">
                      <span>
                        Tanggal Sesi:{' '}
                        <strong className="text-[#141413]">
                          {formatDateIndo(item.session_date)}
                        </strong>
                      </span>
                      {item.spot_name && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#C26D1F]" />
                          <strong className="text-[#141413]">{item.spot_name}</strong>
                        </span>
                      )}
                      {item.category_name && <span>Kategori: {item.category_name}</span>}
                    </div>

                    {item.notes && (
                      <p className="mt-2 rounded-xl bg-[#F8F7F4] px-3 py-2 text-xs text-[#57534E]">
                        Catatan: "{item.notes}"
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={formatWhatsAppUrl(targetPhone, waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Chat WhatsApp</span>
                    </a>

                    {isIncoming && item.status === 'contacted' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(item.inquiry_id, 'confirmed')}
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Konfirmasi Jadwal</span>
                      </button>
                    )}

                    {(item.status === 'contacted' || item.status === 'confirmed') && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(item.inquiry_id, 'completed')}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Sesi Selesai</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(item.inquiry_id, 'cancelled')}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Batalkan</span>
                        </button>
                      </>
                    )}

                    {!isIncoming && item.status === 'completed' && (
                      <button
                        type="button"
                        onClick={() => setReviewModalInquiry(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#141413] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#C26D1F]"
                      >
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>Beri Ulasan Fotografer</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Verified Review Modal */}
      {reviewModalInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-[#141413]">
              Ulasan Sesi: {reviewModalInquiry.studio_name}
            </h3>
            <p className="mt-1 text-xs text-[#57534E]">
              Ulasan ini terhubung langsung dengan ID Booking #{reviewModalInquiry.inquiry_id}.
            </p>
            <form onSubmit={handleSubmitInquiryReview} className="mt-4 space-y-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setRating(n)}>
                    <Star
                      className={`h-6 w-6 ${
                        n <= rating ? 'fill-amber-400 text-amber-500' : 'text-stone-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ceritakan hasil foto, ketepatan waktu, dan pelayanan fotografer..."
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3 text-xs text-[#141413] outline-none focus:border-[#C26D1F]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalInquiry(null)}
                  className="rounded-xl border border-[#E5E2DC] px-4 py-2 text-xs font-bold text-[#57534E]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-xl bg-[#C26D1F] px-4 py-2 text-xs font-bold text-white hover:bg-[#9A5416]"
                >
                  {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
