import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Star,
  Radar,
  MapPin,
  MessageCircle,
  Eye,
  Camera
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ServiceTypeBadge from '../components/ServiceTypeBadge';
import PortfolioImage from '../components/PortfolioImage';
import { formatRupiah, formatPriceUnit } from '../utils/formatters';

export default function PhotographersDirectory({
  categories = [],
  onOpenBooking,
  onInspectPhotographer,
  onNotify
}) {
  const { user } = useAuth();
  const [photographers, setPhotographers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);

  const skillCategories = useMemo(
    () => categories.filter((c) => c.target_type === 'photographer' || c.target_type === 'both'),
    [categories]
  );

  useEffect(() => {
    let active = true;
    async function loadPhotographers() {
      setLoading(true);
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (categoryId) params.category_id = categoryId;
        if (serviceType) params.service_type = serviceType;
        if (maxPrice) params.max_price = maxPrice;
        if (availableOnly) params.available_only = 'true';

        const res = await api.get('/photographers', { params });
        if (active) setPhotographers(res.data?.data || []);
      } catch {
        if (active) onNotify('Gagal memuat daftar fotografer.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(loadPhotographers, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, categoryId, serviceType, maxPrice, availableOnly, onNotify]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E2DC] pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-block rounded-full border border-[#E5E2DC] bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C26D1F]">
            Direktori Jasa Kreatif Lokal
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#141413] sm:text-3xl">
            Temukan Fotografer & Studio Sesuai Spesialisasi
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Bandingkan tarif paket, radius layanan antar-lokasi, hingga portofolio asli di tiap spot.
          </p>
        </div>

        <div className="text-xs font-bold text-[#57534E] tabular-nums">
          Menampilkan <span className="text-[#141413]">{photographers.length}</span> fotografer
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari studio, kota, atau keahlian..."
            className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] py-2.5 pl-9 pr-3 text-xs font-medium text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-xs font-semibold text-[#141413] outline-none focus:border-[#C26D1F]"
        >
          <option value="">Semua Spesialisasi</option>
          {skillCategories.map((cat) => (
            <option key={cat.category_id} value={cat.category_id}>
              {cat.category_name}
            </option>
          ))}
        </select>

        <select
          value={serviceType}
          onChange={(e) => setServiceType(e.target.value)}
          className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-xs font-semibold text-[#141413] outline-none focus:border-[#C26D1F]"
        >
          <option value="">Semua Tipe Layanan</option>
          <option value="studio">Studio Fisik</option>
          <option value="freelance">Freelance Mobile</option>
        </select>

        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-xs font-semibold text-[#141413] outline-none focus:border-[#C26D1F]"
        >
          <option value="">Semua Harga</option>
          <option value="250000">Maksimal Rp250.000</option>
          <option value="500000">Maksimal Rp500.000</option>
          <option value="1000000">Maksimal Rp1.000.000</option>
        </select>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-xs font-bold text-[#141413]">
          <span>Siap Terima Jadwal</span>
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
            className="h-4 w-4 accent-[#C26D1F]"
          />
        </label>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-[#E5E2DC] bg-white"
            />
          ))}
        </div>
      ) : photographers.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#E5E2DC] bg-white p-10 text-center">
          <Camera className="mx-auto h-8 w-8 text-[#57534E]" />
          <h3 className="mt-2 text-base font-extrabold text-[#141413]">
            Fotografer Tidak Ditemukan
          </h3>
          <p className="mt-1 text-xs text-[#57534E]">
            Coba ubah filter spesialisasi, tipe layanan, atau batas harga.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {photographers.map((pg) => (
            <article
              key={pg.photographer_id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm transition hover:border-[#C26D1F]/60 hover:shadow-md"
            >
              <div>
                {/* Portfolio Preview Strip */}
                {pg.portfolios && pg.portfolios.length > 0 ? (
                  <div className="relative h-40 w-full overflow-hidden bg-[#EFECE6]">
                    <PortfolioImage
                      src={pg.portfolios[0].photo_url}
                      alt={pg.portfolios[0].title}
                      className="h-full w-full object-cover"
                      showLabel
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141413]/70 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                      <span className="truncate text-[11px] font-semibold">
                        Karya: {pg.portfolios[0].title}
                      </span>
                      <span className="rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-bold">
                        +{pg.portfolios.length} Foto
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-32 items-center justify-center bg-[#F8F7F4] text-xs font-semibold text-[#57534E]">
                    Belum mengunggah sampul portofolio
                  </div>
                )}

                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ServiceTypeBadge
                          serviceType={pg.service_type}
                          hasPhysicalStudio={pg.has_physical_studio}
                        />
                        {!pg.is_available && (
                          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Jadwal Penuh
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 text-lg font-extrabold text-[#141413]">
                        {pg.studio_name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#57534E]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#C26D1F]" />
                          Basis {pg.base_city}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Radar className="h-3 w-3 text-[#C26D1F]" />
                          Jangkauan {pg.service_radius_km} km
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1 text-xs font-extrabold text-[#141413] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      <span>{pg.avg_rating > 0 ? pg.avg_rating.toFixed(1) : 'Baru'}</span>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#57534E]">
                    {pg.description}
                  </p>

                  {pg.skills_list && pg.skills_list.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pg.skills_list.map((skill, idx) => (
                        <span
                          key={idx}
                          className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-semibold text-[#141413]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-[#E5E2DC] bg-[#F8F7F4] px-5 py-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-[#57534E]">
                      Tarif Mulai
                    </div>
                    <div className="text-sm font-extrabold text-[#C26D1F] tabular-nums">
                      {formatRupiah(pg.price_start)}{' '}
                      <span className="text-[11px] font-medium text-[#57534E]">
                        {formatPriceUnit(pg.price_unit)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectPhotographer(pg)}
                      className="flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-bold text-[#141413] hover:bg-[#E5E2DC]/60"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Detail</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBooking(pg, null)}
                      disabled={user?.user_id === pg.user_id}
                      className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm ${
                        user?.user_id === pg.user_id
                          ? 'cursor-not-allowed bg-stone-200 text-stone-500'
                          : 'bg-[#C26D1F] text-white hover:bg-[#9A5416]'
                      }`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{user?.user_id === pg.user_id ? 'Profil Anda' : 'Booking'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
