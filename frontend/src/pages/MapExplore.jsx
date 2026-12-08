import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  ZoomControl,
  useMap
} from 'react-leaflet';
import {
  Search,
  SlidersHorizontal,
  Camera,
  Aperture,
  Star,
  MapPin,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import api from '../services/api';
import { createSpotMarkerIcon, createPhotographerMarkerIcon } from '../components/MapIcons';
import SpotDetailDrawer from '../components/SpotDetailDrawer';
import { formatRupiah, getPermitBadge, getBestTimeLabel } from '../utils/formatters';

const PANGKALPINANG_CENTER = [-2.1211, 106.1139];

function MapViewportController({ targetCenter, targetZoom }) {
  const map = useMap();
  useEffect(() => {
    if (targetCenter && Array.isArray(targetCenter) && targetCenter.length === 2) {
      map.flyTo(targetCenter, targetZoom || 13, { duration: 0.85 });
    }
  }, [map, targetCenter, targetZoom]);
  return null;
}

export default function MapExplore({
  categories = [],
  onOpenBooking,
  onInspectPhotographer,
  onOpenAuth,
  onNotify
}) {
  const [spots, setSpots] = useState([]);
  const [photographers, setPhotographers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [permitFilter, setPermitFilter] = useState('');
  const [bestTimeFilter, setBestTimeFilter] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('');
  const [showPhotographerPins, setShowPhotographerPins] = useState(true);

  const [selectedSpot, setSelectedSpot] = useState(null);
  const [isSpotPanelOpen, setIsSpotPanelOpen] = useState(true);
  const [focusedPhotographer, setFocusedPhotographer] = useState(null);
  const [mapCenter, setMapCenter] = useState(PANGKALPINANG_CENTER);
  const [mapZoom, setMapZoom] = useState(11);
  const [drawerTopOffset, setDrawerTopOffset] = useState(96);
  const filterBarRef = useRef(null);

  useEffect(() => {
    const node = filterBarRef.current;
    if (!node) return undefined;

    const updateOffset = () => {
      const rect = node.getBoundingClientRect();
      setDrawerTopOffset(Math.round(rect.bottom + 12));
    };

    updateOffset();
    window.addEventListener('resize', updateOffset);
    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateOffset);
      observer.observe(node);
    }
    return () => {
      window.removeEventListener('resize', updateOffset);
      if (observer) observer.disconnect();
    };
  }, []);

  const spotCategories = useMemo(
    () => categories.filter((c) => c.target_type === 'spot' || c.target_type === 'both'),
    [categories]
  );

  useEffect(() => {
    setIsSpotPanelOpen(!selectedSpot);
  }, [selectedSpot]);

  useEffect(() => {
    let active = true;
    async function fetchMapEntities() {
      setLoading(true);
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (categoryId) params.category_id = categoryId;
        if (permitFilter) params.commercial_permit = permitFilter;
        if (bestTimeFilter) params.best_time = bestTimeFilter;

        const photographerParams = { available_only: 'true' };
        if (serviceTypeFilter) photographerParams.service_type = serviceTypeFilter;

        const [spotsRes, photoRes] = await Promise.all([
          api.get('/spots', { params }),
          api.get('/photographers', { params: photographerParams })
        ]);
        if (!active) return;
        setSpots(spotsRes.data?.data || []);
        setPhotographers(photoRes.data?.data || []);
      } catch {
        if (active) {
          onNotify('Gagal memuat data peta.', 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    const debounce = setTimeout(fetchMapEntities, 220);
    return () => {
      active = false;
      clearTimeout(debounce);
    };
  }, [search, categoryId, permitFilter, bestTimeFilter, serviceTypeFilter, onNotify]);

  const handleSelectSpot = (spot) => {
    setSelectedSpot(spot);
    setFocusedPhotographer(null);
    setMapCenter([Number(spot.latitude), Number(spot.longitude)]);
    setMapZoom(14);
  };

  const handleSelectPhotographerOnMap = (pg) => {
    setSelectedSpot(null);
    setShowPhotographerPins(true);
    setFocusedPhotographer(pg);
    setMapCenter([Number(pg.latitude), Number(pg.longitude)]);
    setMapZoom(12);
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategoryId('');
    setPermitFilter('');
    setBestTimeFilter('');
    setServiceTypeFilter('');
    setShowPhotographerPins(true);
    setSelectedSpot(null);
    setFocusedPhotographer(null);
    setMapCenter(PANGKALPINANG_CENTER);
    setMapZoom(11);
  };

  const handleReviewSubmitted = (spotId, nextStats) => {
    setSpots((prev) =>
      prev.map((item) =>
        item.spot_id === spotId
          ? {
              ...item,
              avg_rating: nextStats.avg_rating,
              total_reviews: nextStats.total_reviews
            }
          : item
      )
    );
  };

  return (
    <div className="relative h-[calc(100vh-64px)] w-full overflow-hidden bg-[#EFECE6]">
      {/* Floating Top Filter Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 px-3 sm:px-5">
        <div
          ref={filterBarRef}
          className="pointer-events-auto mx-auto flex max-w-[1540px] flex-wrap items-center gap-2 rounded-2xl border border-[#E5E2DC] bg-white/95 p-2.5 shadow-lg backdrop-blur-md"
        >
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama spot atau alamat..."
              className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] py-2 pl-9 pr-3 text-xs font-medium text-[#141413] outline-none transition focus:border-[#C26D1F] focus:bg-white"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#141413] outline-none focus:border-[#C26D1F]"
          >
            <option value="">Semua Kategori</option>
            {spotCategories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.category_name}
              </option>
            ))}
          </select>

          <select
            value={serviceTypeFilter}
            onChange={(e) => {
              setServiceTypeFilter(e.target.value);
              if (e.target.value) setShowPhotographerPins(true);
            }}
            className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#141413] outline-none focus:border-[#C26D1F]"
          >
            <option value="">Semua Tipe Fotografer</option>
            <option value="studio">Studio Fisik</option>
            <option value="freelance">Freelance Mobile</option>
          </select>

          <select
            value={permitFilter}
            onChange={(e) => setPermitFilter(e.target.value)}
            className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#141413] outline-none focus:border-[#C26D1F]"
          >
            <option value="">Semua Izin</option>
            <option value="free">Gratis / Bebas Foto</option>
            <option value="permission_required">Wajib Izin Lokasi</option>
            <option value="paid_permit">Izin Komersial Berbayar</option>
          </select>

          <select
            value={bestTimeFilter}
            onChange={(e) => setBestTimeFilter(e.target.value)}
            className="hidden rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#141413] outline-none focus:border-[#C26D1F] md:block"
          >
            <option value="">Semua Waktu</option>
            <option value="morning">Pagi / Golden Hour</option>
            <option value="afternoon">Sore / Sunset</option>
            <option value="night">Malam / Citylight</option>
            <option value="anytime">Sepanjang Hari</option>
          </select>

          <button
            type="button"
            onClick={() => setShowPhotographerPins((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              showPhotographerPins
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-[#E5E2DC] bg-[#F8F7F4] text-[#57534E]'
            }`}
          >
            <Aperture className="h-3.5 w-3.5" />
            <span>Fotografer ({photographers.length})</span>
          </button>

          {(search || categoryId || permitFilter || bestTimeFilter || serviceTypeFilter || focusedPhotographer) && (
            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset filter peta"
              className="flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-2.5 py-2 text-xs font-semibold text-[#57534E] hover:text-[#141413]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Left Quick Spot List Strip (Desktop) */}
      {isSpotPanelOpen ? (
        <div className="pointer-events-none absolute bottom-5 left-4 top-28 z-20 hidden w-80 flex-col lg:flex xl:top-20">
          <div className="pointer-events-auto flex max-h-full flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white/95 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#F8F7F4] px-4 py-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#141413]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#C26D1F]" />
                <span>Daftar Spot Foto ({spots.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setIsSpotPanelOpen(false)}
                title="Lipat daftar spot"
                aria-label="Lipat daftar spot"
                className="rounded-lg border border-[#E5E2DC] bg-white p-1.5 text-[#57534E] transition hover:text-[#141413]"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            <div className="drawer-scroll flex-1 divide-y divide-[#E5E2DC] overflow-y-auto">
              {loading ? (
                <div className="p-4 text-xs text-[#57534E]">Memuat daftar spot...</div>
              ) : spots.length === 0 ? (
                <div className="p-5 text-center text-xs text-[#57534E]">
                  Tidak ada spot foto yang cocok dengan filter saat ini.
                </div>
              ) : (
                spots.map((sp) => {
                  const isSelected = selectedSpot?.spot_id === sp.spot_id;
                  const badge = getPermitBadge(sp.commercial_permit);
                  return (
                    <button
                      key={sp.spot_id}
                      type="button"
                      onClick={() => handleSelectSpot(sp)}
                      className={`w-full p-3.5 text-left transition ${
                        isSelected ? 'bg-[#FDF4EB]' : 'hover:bg-[#F8F7F4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#C26D1F]">
                          {sp.category_name}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                        >
                          {badge.shortLabel}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-[#141413]">
                        {sp.spot_name}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-[#57534E]">
                        {sp.address}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-[#141413] tabular-nums">
                          {formatRupiah(sp.ticket_price)} • {getBestTimeLabel(sp.best_time)}
                        </span>
                        <span className="flex items-center gap-0.5 text-amber-600 tabular-nums">
                          <Star className="h-3 w-3 fill-amber-400" />
                          {sp.avg_rating > 0 ? sp.avg_rating.toFixed(1) : '-'}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Map Legend Footer */}
            <div className="border-t border-[#E5E2DC] bg-[#F8F7F4] px-4 py-2.5 text-[11px] text-[#57534E]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#141413]" />
                  Spot Foto
                </span>
                <span className="flex items-center gap-1.5 font-semibold">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-700" />
                  Basis Fotografer
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsSpotPanelOpen(true)}
          title="Buka daftar spot"
          aria-label="Buka daftar spot foto"
          className="absolute left-4 top-28 z-20 hidden items-center gap-2 rounded-xl border border-[#E5E2DC] bg-white/95 px-3 py-2 text-xs font-bold text-[#141413] shadow-lg backdrop-blur-md transition hover:border-[#C26D1F]/60 lg:flex xl:top-20"
        >
          <PanelLeftOpen className="h-4 w-4 text-[#C26D1F]" />
          <span>Spot Foto</span>
          <span className="rounded-full bg-[#FDF4EB] px-2 py-0.5 text-[10px] font-bold text-[#C26D1F] tabular-nums">
            {spots.length}
          </span>
        </button>
      )}

      {/* Interactive Leaflet Map */}
      <MapContainer
        center={PANGKALPINANG_CENTER}
        zoom={11}
        zoomControl={false}
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution="Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
        />
        <ZoomControl position="bottomright" />
        <MapViewportController targetCenter={mapCenter} targetZoom={mapZoom} />

        {/* Spot Markers */}
        {spots.map((sp) => (
          <Marker
            key={`spot-${sp.spot_id}`}
            position={[Number(sp.latitude), Number(sp.longitude)]}
            icon={createSpotMarkerIcon({
              isSelected: selectedSpot?.spot_id === sp.spot_id,
              permit: sp.commercial_permit
            })}
            eventHandlers={{
              click: () => handleSelectSpot(sp)
            }}
          />
        ))}

        {/* Photographer Base Markers */}
        {showPhotographerPins &&
          photographers.map((pg) => (
            <Marker
              key={`pg-${pg.photographer_id}`}
              position={[Number(pg.latitude), Number(pg.longitude)]}
              icon={createPhotographerMarkerIcon({
                isSelected: focusedPhotographer?.photographer_id === pg.photographer_id
              })}
              eventHandlers={{
                click: () => {
                  setFocusedPhotographer(pg);
                  if (onInspectPhotographer) onInspectPhotographer(pg);
                }
              }}
            />
          ))}

        {/* Service Radius Visualization Circle */}
        {focusedPhotographer && (
          <Circle
            center={[
              Number(focusedPhotographer.latitude),
              Number(focusedPhotographer.longitude)
            ]}
            radius={Number(focusedPhotographer.service_radius_km || 15) * 1000}
            pathOptions={{
              color: '#C26D1F',
              fillColor: '#C26D1F',
              fillOpacity: 0.07,
              opacity: 0.75,
              weight: 1.5,
              dashArray: '5 7',
              interactive: false
            }}
          />
        )}
      </MapContainer>

      {/* Mobile Bottom Spot Carousel */}
      {!selectedSpot && spots.length > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 px-3 lg:hidden">
          <div className="pointer-events-auto flex gap-2.5 overflow-x-auto pb-1">
            {spots.map((sp) => (
              <button
                key={sp.spot_id}
                type="button"
                onClick={() => handleSelectSpot(sp)}
                className="w-64 shrink-0 rounded-2xl border border-[#E5E2DC] bg-white/95 p-3 text-left shadow-lg backdrop-blur-md"
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-[#C26D1F]">
                  <span>{sp.category_name}</span>
                  <span className="flex items-center gap-0.5 text-amber-600">
                    <Star className="h-3 w-3 fill-amber-400" />
                    {sp.avg_rating > 0 ? sp.avg_rating.toFixed(1) : '-'}
                  </span>
                </div>
                <div className="mt-1 truncate text-sm font-extrabold text-[#141413]">
                  {sp.spot_name}
                </div>
                <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#57534E]">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{sp.address}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Focused Photographer Radius Banner */}
      {focusedPhotographer && !selectedSpot && (
        <div className="absolute bottom-5 right-14 z-20 hidden items-center gap-3 rounded-2xl border border-[#C26D1F]/40 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-md sm:flex">
          <Camera className="h-4 w-4 text-[#C26D1F]" />
          <div className="text-xs">
            <span className="font-extrabold text-[#141413]">
              {focusedPhotographer.studio_name}
            </span>{' '}
            <span className="text-[#57534E]">
              • Radius Jangkauan {focusedPhotographer.service_radius_km} km
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFocusedPhotographer(null)}
            className="rounded-lg bg-[#F8F7F4] px-2 py-1 text-[11px] font-bold text-[#57534E] hover:text-[#141413]"
          >
            Sembunyikan Radius
          </button>
        </div>
      )}

      {/* Slide-over Spot Detail Drawer */}
      <SpotDetailDrawer
        spot={selectedSpot}
        onClose={() => setSelectedSpot(null)}
        onOpenBooking={onOpenBooking}
        onSelectPhotographerOnMap={handleSelectPhotographerOnMap}
        onOpenAuth={onOpenAuth}
        onNotify={onNotify}
        onReviewSubmitted={handleReviewSubmitted}
        topOffset={drawerTopOffset}
      />
    </div>
  );
}
