import React, { useEffect, useState } from 'react';
import {
  X,
  Star,
  Clock,
  Ticket,
  ShieldAlert,
  Car,
  MapPin,
  Radar,
  MessageCircle,
  Send,
  Camera,
  CheckCircle2
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ServiceTypeBadge from './ServiceTypeBadge';
import PortfolioImage from './PortfolioImage';
import {
  formatRupiah,
  formatPriceUnit,
  getPermitBadge,
  getBestTimeLabel,
  getAccessInfoLabel,
  formatDateIndo
} from '../utils/formatters';

export default function SpotDetailDrawer({
  spot,
  onClose,
  onOpenBooking,
  onSelectPhotographerOnMap,
  onOpenAuth,
  onNotify,
  onReviewSubmitted,
  topOffset = null
}) {
  const { user } = useAuth();
  const [matchedPhotographers, setMatchedPhotographers] = useState([]);
  const [spotPortfolios, setSpotPortfolios] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [localStats, setLocalStats] = useState({ avg_rating: 0, total_reviews: 0 });

  useEffect(() => {
    if (!spot) return;
    setLocalStats({
      avg_rating: Number(spot.avg_rating || 0),
      total_reviews: Number(spot.total_reviews || 0)
    });

    let active = true;
    async function loadSpotDetails() {
      setLoadingMatch(true);
      try {
        const [matchRes, revRes] = await Promise.all([
          api.get(`/spots/${spot.spot_id}/match-photographers`),
          api.get('/reviews', { params: { spot_id: spot.spot_id } })
        ]);
        if (!active) return;
        setMatchedPhotographers(matchRes.data?.data?.photographers || []);
        setSpotPortfolios(matchRes.data?.data?.spot_portfolios || []);
        setReviews(revRes.data?.data || []);
      } catch {
        if (active) {
          setMatchedPhotographers([]);
          setSpotPortfolios([]);
          setReviews([]);
        }
      } finally {
        if (active) setLoadingMatch(false);
      }
    }

    loadSpotDetails();
    return () => {
      active = false;
    };
  }, [spot]);

  if (!spot) return null;

  const permitBadge = getPermitBadge(spot.commercial_permit);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post('/reviews', {
        spot_id: spot.spot_id,
        rating,
        comment
      });
      const newReview = res.data?.data?.review;
      if (newReview) {
        setReviews((prev) => [newReview, ...prev]);
      }
      const nextStats = {
        avg_rating: res.data?.data?.avg_rating ?? localStats.avg_rating,
        total_reviews: res.data?.data?.total_reviews ?? localStats.total_reviews + 1
      };
      setLocalStats(nextStats);
      setComment('');
      onNotify(res.data?.message || 'Ulasan spot foto berhasil dikirim.', 'success');
      if (onReviewSubmitted) {
        onReviewSubmitted(spot.spot_id, nextStats);
      }
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal mengirim ulasan.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <aside
      style={topOffset ? { top: `${topOffset}px` } : undefined}
      className="fixed inset-x-0 bottom-0 top-16 z-30 flex flex-col border-l border-[#E5E2DC] bg-white shadow-2xl sm:left-auto sm:w-[460px] lg:w-[490px]"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-[#E5E2DC] bg-[#F8F7F4] px-5 py-4">
        <div className="pr-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[#E5E2DC] bg-white px-2 py-0.5 text-[11px] font-bold text-[#141413]">
              {spot.category_name}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${permitBadge.className}`}
            >
              {permitBadge.label}
            </span>
          </div>
          <h2 className="mt-1.5 text-lg font-extrabold leading-snug text-[#141413]">
            {spot.spot_name}
          </h2>
          <p className="mt-0.5 flex items-start gap-1 text-xs text-[#57534E]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C26D1F]" />
            <span>{spot.address}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel detail"
          className="rounded-xl border border-[#E5E2DC] bg-white p-2 text-[#57534E] transition hover:text-[#141413]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="drawer-scroll flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
        {/* Quick Field Specs Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57534E]">
              <Ticket className="h-3.5 w-3.5 text-[#C26D1F]" />
              <span>Tiket Masuk</span>
            </div>
            <div className="mt-1 text-sm font-extrabold text-[#141413] tabular-nums">
              {formatRupiah(spot.ticket_price, 'Gratis Masuk')}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57534E]">
              <Clock className="h-3.5 w-3.5 text-[#C26D1F]" />
              <span>Waktu Cahaya Terbaik</span>
            </div>
            <div className="mt-1 text-sm font-extrabold text-[#141413]">
              {getBestTimeLabel(spot.best_time)}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57534E]">
              <Car className="h-3.5 w-3.5 text-[#C26D1F]" />
              <span>Akses Kendaraan</span>
            </div>
            <div className="mt-1 text-xs font-bold text-[#141413]">
              {getAccessInfoLabel(spot.access_info)}
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#57534E]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              <span>Rating Lokasi</span>
            </div>
            <div className="mt-1 text-sm font-extrabold text-[#141413] tabular-nums">
              {localStats.avg_rating > 0 ? localStats.avg_rating.toFixed(1) : 'Baru'}{' '}
              <span className="text-xs font-medium text-[#57534E]">
                ({localStats.total_reviews} ulasan)
              </span>
            </div>
          </div>
        </div>

        {/* Description & Permit Notes */}
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed text-[#141413]">{spot.description}</p>

          {spot.permit_notes && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <span className="font-bold">Catatan Izin & Lapangan: </span>
                <span>{spot.permit_notes}</span>
                <div className="mt-1 text-[11px] font-medium text-amber-800">
                  Jam operasional: {spot.opening_hours}
                </div>
              </div>
            </div>
          )}

          {Array.isArray(spot.facilities) && spot.facilities.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {spot.facilities.map((fac, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1 text-[11px] font-semibold text-[#57534E]"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  <span>{fac}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Spatial Matchmaking Section */}
        <div className="border-t border-[#E5E2DC] pt-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#141413]">
                <Radar className="h-4 w-4 text-[#C26D1F]" />
                <span>Fotografer yang Menjangkau Spot Ini</span>
              </h3>
              <p className="text-[11px] text-[#57534E]">
                Fotografer aktif yang bisa menjangkau lokasi ini.
              </p>
            </div>
            <span className="rounded-full bg-[#FDF4EB] px-2.5 py-0.5 text-xs font-extrabold text-[#C26D1F] tabular-nums">
              {matchedPhotographers.length} Tersedia
            </span>
          </div>

          {loadingMatch ? (
            <div className="space-y-2.5">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-xl border border-[#E5E2DC] bg-[#F8F7F4]"
                />
              ))}
            </div>
          ) : matchedPhotographers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E2DC] bg-[#F8F7F4] p-4 text-center text-xs text-[#57534E]">
              Belum ada fotografer aktif yang menjangkau lokasi ini.
            </div>
          ) : (
            <div className="space-y-3.5">
              {matchedPhotographers.map((pg) => (
                <div
                  key={pg.photographer_id}
                  className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm transition hover:border-[#C26D1F]/60"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ServiceTypeBadge
                          serviceType={pg.service_type}
                          hasPhysicalStudio={pg.has_physical_studio}
                        />
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 tabular-nums">
                          <MapPin className="h-3 w-3" />
                          {pg.distance_km} km dari spot
                        </span>
                      </div>
                      <h4 className="mt-2 truncate text-sm font-extrabold text-[#141413]">
                        {pg.studio_name}
                      </h4>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#57534E]">
                        <span>Basis {pg.base_city}</span>
                        <span className="inline-flex items-center gap-1">
                          <Radar className="h-3 w-3 text-[#C26D1F]" />
                          Jangkauan {pg.service_radius_km} km
                        </span>
                        <span>
                          Rating{' '}
                          <span className="font-bold text-[#141413]">
                            {pg.avg_rating > 0 ? pg.avg_rating.toFixed(1) : 'Baru'}
                          </span>
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#57534E]">
                        Mulai dari
                      </div>
                      <div className="text-sm font-extrabold text-[#C26D1F] tabular-nums">
                        {formatRupiah(pg.price_start)}
                      </div>
                      <div className="text-[10px] text-[#57534E]">
                        {formatPriceUnit(pg.price_unit)}
                      </div>
                    </div>
                  </div>

                  {pg.skills_list && pg.skills_list.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pg.skills_list.map((sk, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-[#F8F7F4] px-2 py-0.5 text-[10px] font-semibold text-[#57534E]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}

                  {pg.spot_portfolios && pg.spot_portfolios.length > 0 && (
                    <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-2.5">
                      <PortfolioImage
                        src={pg.spot_portfolios[0].photo_url}
                        alt={pg.spot_portfolios[0].title}
                        className="h-11 w-11 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-[#C26D1F]">
                          Pernah Memotret di Spot Ini
                        </div>
                        <div className="truncate text-xs font-semibold text-[#141413]">
                          {pg.spot_portfolios[0].title}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex flex-col gap-2 border-t border-[#E5E2DC] pt-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => onOpenBooking(pg, spot)}
                      disabled={user?.user_id === pg.user_id}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                        user?.user_id === pg.user_id
                          ? 'cursor-not-allowed bg-stone-200 text-stone-500'
                          : 'bg-[#C26D1F] text-white hover:bg-[#9A5416]'
                      }`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>
                        {user?.user_id === pg.user_id ? 'Profil Anda' : 'Booking / WhatsApp'}
                      </span>
                    </button>
                    {onSelectPhotographerOnMap && (
                      <button
                        type="button"
                        onClick={() => onSelectPhotographerOnMap(pg)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2.5 text-xs font-semibold text-[#141413] hover:bg-[#E5E2DC]/60 sm:min-w-[124px]"
                      >
                        <Radar className="h-3.5 w-3.5 text-[#C26D1F]" />
                        <span>Lihat Radius</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Portfolio Reference at This Spot */}
        {spotPortfolios.length > 0 && (
          <div className="border-t border-[#E5E2DC] pt-5">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-extrabold text-[#141413]">
              <Camera className="h-4 w-4 text-[#C26D1F]" />
              <span>Referensi Hasil Foto di Lokasi Ini</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {spotPortfolios.map((pf) => (
                <div
                  key={pf.portfolio_id}
                  className="overflow-hidden rounded-xl border border-[#E5E2DC] bg-[#F8F7F4]"
                >
                  <PortfolioImage
                    src={pf.photo_url}
                    alt={pf.title}
                    className="h-28 w-full object-cover"
                  />
                  <div className="p-2">
                    <div className="truncate text-xs font-bold text-[#141413]">{pf.title}</div>
                    <div className="truncate text-[10px] text-[#57534E]">oleh {pf.studio_name}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews Section */}
        <div className="border-t border-[#E5E2DC] pt-5">
          <h3 className="mb-3 text-sm font-extrabold text-[#141413]">
            Ulasan Kondisi Lapangan ({reviews.length})
          </h3>

          <form
            onSubmit={handleReviewSubmit}
            className="mb-4 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-[#141413]">Bagikan Pengalaman Spot Ini</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className="p-0.5"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        num <= rating
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-stone-300'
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
              placeholder={
                user
                  ? 'Tulis info cahaya, parkir, atau keramaian lokasi...'
                  : 'Masuk terlebih dahulu untuk menulis ulasan lokasi...'
              }
              className="w-full rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs text-[#141413] outline-none focus:border-[#C26D1F]"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="submit"
                disabled={submittingReview}
                className="flex items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#C26D1F] disabled:opacity-60"
              >
                <Send className="h-3 w-3" />
                <span>{user ? 'Kirim Ulasan' : 'Masuk & Ulas'}</span>
              </button>
            </div>
          </form>

          {reviews.length === 0 ? (
            <p className="text-xs text-[#57534E]">Belum ada ulasan untuk lokasi ini.</p>
          ) : (
            <div className="space-y-2.5">
              {reviews.map((rev) => (
                <div
                  key={rev.review_id}
                  className="rounded-xl border border-[#E5E2DC] bg-white p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#141413]">{rev.reviewer_name}</span>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                      <span className="text-xs font-bold text-[#141413]">{rev.rating}</span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#57534E]">{rev.comment}</p>
                  <div className="mt-1 text-[10px] text-stone-400">
                    {formatDateIndo(rev.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
