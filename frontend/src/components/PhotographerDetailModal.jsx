import React, { useEffect, useState } from 'react';
import {
  X,
  Star,
  MapPin,
  Radar,
  Building2,
  Compass,
  MessageCircle,
  Send,
  Camera
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRupiah, formatPriceUnit, formatDateIndo } from '../utils/formatters';

export default function PhotographerDetailModal({
  photographer: initialPhotographer,
  onClose,
  onOpenBooking,
  onOpenAuth,
  onNotify
}) {
  const { user } = useAuth();
  const [detail, setDetail] = useState(null);
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!initialPhotographer?.photographer_id) return;
    let active = true;
    setDetail(null);
    setStats(null);
    setReviews([]);

    Promise.allSettled([
      api.get(`/photographers/${initialPhotographer.photographer_id}`),
      api.get('/reviews', { params: { photographer_id: initialPhotographer.photographer_id } })
    ]).then(([detailResult, reviewResult]) => {
      if (!active) return;
      setDetail(detailResult.status === 'fulfilled' ? detailResult.value.data?.data || null : null);
      setReviews(reviewResult.status === 'fulfilled' ? reviewResult.value.data?.data || [] : []);
    });

    return () => {
      active = false;
    };
  }, [initialPhotographer]);

  if (!initialPhotographer) return null;

  const photographer = detail || initialPhotographer;
  const displayRating = Number(stats?.avg_rating ?? photographer.avg_rating ?? 0);
  const displayTotal = stats?.total_reviews ?? photographer.total_reviews ?? reviews.length;

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/reviews', {
        photographer_id: photographer.photographer_id,
        rating,
        comment
      });
      const reviewData = res.data?.data;
      if (reviewData?.review) {
        setReviews((prev) => [reviewData.review, ...prev]);
      }
      if (reviewData?.avg_rating !== undefined) {
        setStats({
          avg_rating: reviewData.avg_rating,
          total_reviews: reviewData.total_reviews
        });
      }
      setComment('');
      onNotify(res.data?.message || 'Ulasan fotografer berhasil ditambahkan.', 'success');
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal mengirim ulasan.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#E5E2DC] bg-[#F8F7F4] px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  (photographer.service_type === 'studio' || photographer.service_type === 'both' || photographer.has_physical_studio)
                    ? 'border-sky-200 bg-sky-50 text-sky-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                }`}
              >
                {photographer.service_type === 'studio' ? (
                  <>
                    <Building2 className="h-3 w-3" />
                    <span>Studio Fisik</span>
                  </>
                ) : photographer.service_type === 'both' ? (
                  <>
                    <Building2 className="h-3 w-3" />
                    <span>Studio Fisik + Mobile</span>
                  </>
                ) : photographer.has_physical_studio ? (
                  <>
                    <Building2 className="h-3 w-3" />
                    <span>Memiliki Studio Fisik</span>
                  </>
                ) : (
                  <>
                    <Compass className="h-3 w-3" />
                    <span>Fotografer Mobile / On-Location</span>
                  </>
                )}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#141413]">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                {displayRating > 0 ? displayRating.toFixed(1) : 'Baru'} ({displayTotal} ulasan)
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold text-[#141413]">
              {photographer.studio_name}
            </h2>
            <p className="text-xs text-[#57534E]">
              Dikelola oleh {photographer.owner_name} • Basis {photographer.base_city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E5E2DC] bg-white p-2 text-[#57534E] hover:text-[#141413]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="drawer-scroll flex-1 space-y-5 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
              <div className="text-[11px] font-semibold text-[#57534E]">Tarif Mulai</div>
              <div className="mt-0.5 text-base font-extrabold text-[#C26D1F] tabular-nums">
                {formatRupiah(photographer.price_start)}
              </div>
              <div className="text-[11px] text-[#57534E]">
                {formatPriceUnit(photographer.price_unit)}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#57534E]">
                <Radar className="h-3.5 w-3.5 text-[#C26D1F]" />
                <span>Radius Jangkauan</span>
              </div>
              <div className="mt-0.5 text-base font-extrabold text-[#141413] tabular-nums">
                {photographer.service_radius_km} km
              </div>
              <div className="text-[11px] text-[#57534E]">Dari titik basis {photographer.base_city}</div>
            </div>

            <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#57534E]">
                <MapPin className="h-3.5 w-3.5 text-[#C26D1F]" />
                <span>Alamat / Titik Basis</span>
              </div>
              <div className="mt-0.5 line-clamp-2 text-xs font-bold text-[#141413]">
                {photographer.has_physical_studio && photographer.studio_address
                  ? photographer.studio_address
                  : `Area ${photographer.base_city}`}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
              Tentang Layanan
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#141413]">
              {photographer.description || 'Belum ada deskripsi layanan.'}
            </p>
            {photographer.skills_list && photographer.skills_list.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {photographer.skills_list.map((skill, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-[#E5E2DC] bg-[#FDF4EB] px-2.5 py-1 text-xs font-bold text-[#9A5416]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          {photographer.portfolios && photographer.portfolios.length > 0 && (
            <div>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-extrabold text-[#141413]">
                <Camera className="h-4 w-4 text-[#C26D1F]" />
                <span>Galeri Portofolio ({photographer.portfolios.length})</span>
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {photographer.portfolios.map((pf) => (
                  <div
                    key={pf.portfolio_id}
                    className="overflow-hidden rounded-xl border border-[#E5E2DC] bg-[#F8F7F4]"
                  >
                    <img
                      src={pf.photo_url}
                      alt={pf.title}
                      className="h-40 w-full object-cover"
                    />
                    <div className="p-3">
                      <div className="text-xs font-extrabold text-[#141413]">{pf.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#57534E]">
                        {pf.category_name} {pf.spot_name ? `• Lokasi: ${pf.spot_name}` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="border-t border-[#E5E2DC] pt-4">
            <h3 className="mb-3 text-sm font-extrabold text-[#141413]">
              Ulasan Klien ({reviews.length})
            </h3>
            <form
              onSubmit={handleSubmitReview}
              className="mb-4 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#141413]">Tulis Ulasan Fotografer</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setRating(n)}>
                      <Star
                        className={`h-4 w-4 ${
                          n <= rating ? 'fill-amber-400 text-amber-500' : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Bagaimana pengalaman sesi foto bersama fotografer ini?"
                className="w-full rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs text-[#141413] outline-none focus:border-[#C26D1F]"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#C26D1F]"
                >
                  <Send className="h-3 w-3" />
                  <span>{user ? 'Publikasikan Ulasan' : 'Masuk & Ulas'}</span>
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {reviews.map((rev) => (
                <div
                  key={rev.review_id}
                  className="rounded-xl border border-[#E5E2DC] bg-white p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#141413]">{rev.reviewer_name}</span>
                    <span className="flex items-center gap-0.5 text-xs font-bold text-[#141413]">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      {rev.rating}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">{rev.comment}</p>
                  <div className="mt-1 text-[10px] text-stone-400">
                    {formatDateIndo(rev.created_at)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E2DC] bg-[#F8F7F4] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E5E2DC] bg-white px-4 py-2 text-xs font-bold text-[#57534E] hover:text-[#141413]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBooking(photographer, null);
            }}
            className="flex items-center gap-2 rounded-xl bg-[#C26D1F] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#9A5416]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Booking / Hubungi via WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
}
