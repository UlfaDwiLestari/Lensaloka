import React, { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Circle,
  useMapEvents
} from 'react-leaflet';
import {
  Radar,
  Navigation,
  Save,
  Plus,
  Trash2,
  Camera,
  Check
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { createPhotographerMarkerIcon } from '../components/MapIcons';
import PortfolioImage from '../components/PortfolioImage';

function MapClickPicker({ onPickCoordinates }) {
  useMapEvents({
    click(e) {
      onPickCoordinates(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    }
  });
  return null;
}

export default function PhotographerStudio({ categories = [], spots = [], onNotify }) {
  const { user, photographerProfile, refreshUser } = useAuth();

  const [studioName, setStudioName] = useState('');
  const [businessWhatsapp, setBusinessWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [priceStart, setPriceStart] = useState(250000);
  const [priceUnit, setPriceUnit] = useState('per_session');
  const [baseCity, setBaseCity] = useState('Pangkalpinang');
  const [serviceRadiusKm, setServiceRadiusKm] = useState(15);
  const [serviceType, setServiceType] = useState('freelance');
  const [hasPhysicalStudio, setHasPhysicalStudio] = useState(false);
  const [studioAddress, setStudioAddress] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [latitude, setLatitude] = useState(-2.1211);
  const [longitude, setLongitude] = useState(106.1139);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [savingProfile, setSavingProfile] = useState(false);

  const [portfolios, setPortfolios] = useState([]);
  const [pfTitle, setPfTitle] = useState('');
  const [pfUrl, setPfUrl] = useState('');
  const [pfCategoryId, setPfCategoryId] = useState('');
  const [pfSpotId, setPfSpotId] = useState('');
  const [pfDesc, setPfDesc] = useState('');
  const [addingPortfolio, setAddingPortfolio] = useState(false);

  const skillCategories = useMemo(
    () => categories.filter((c) => c.target_type === 'photographer' || c.target_type === 'both'),
    [categories]
  );

  useEffect(() => {
    if (photographerProfile) {
      const derivedType =
        photographerProfile.service_type ||
        (photographerProfile.has_physical_studio ? 'both' : 'freelance');
      setStudioName(photographerProfile.studio_name || '');
      setBusinessWhatsapp(photographerProfile.business_whatsapp || '');
      setDescription(photographerProfile.description || '');
      setPriceStart(Number(photographerProfile.price_start || 250000));
      setPriceUnit(photographerProfile.price_unit || 'per_session');
      setBaseCity(photographerProfile.base_city || 'Pangkalpinang');
      setServiceRadiusKm(Number(photographerProfile.service_radius_km || 15));
      setServiceType(derivedType);
      setHasPhysicalStudio(derivedType === 'studio' || derivedType === 'both');
      setStudioAddress(photographerProfile.studio_address || '');
      setIsAvailable(Boolean(photographerProfile.is_available));
      setLatitude(Number(photographerProfile.latitude || -2.1211));
      setLongitude(Number(photographerProfile.longitude || 106.1139));
      setSelectedSkills(photographerProfile.skill_ids || []);
      setPortfolios(photographerProfile.portfolios || []);
    }
  }, [photographerProfile]);

  useEffect(() => {
    if (!pfCategoryId && skillCategories.length > 0) {
      setPfCategoryId(String(skillCategories[0].category_id));
    }
  }, [skillCategories, pfCategoryId]);

  if (!user || user.role !== 'photographer') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8">
          <h2 className="text-lg font-extrabold text-[#141413]">Akses Khusus Akun Fotografer</h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Silakan masuk menggunakan akun dengan peran Fotografer untuk mengelola titik basis dan
            radius jangkauan layanan.
          </p>
        </div>
      </div>
    );
  }

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      onNotify('Browser tidak mendukung geolokasi GPS.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        onNotify('Koordinat GPS saat ini berhasil diterapkan.', 'success');
      },
      () => {
        onNotify('Gagal mengambil lokasi GPS. Klik langsung pada peta untuk memilih titik.', 'info');
      }
    );
  };

  const toggleSkill = (catId) => {
    setSelectedSkills((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const derivedHasStudio = serviceType === 'studio' || serviceType === 'both';
      const res = await api.put('/photographers/profile', {
        studio_name: studioName,
        business_whatsapp: businessWhatsapp,
        description,
        price_start: Number(priceStart),
        price_unit: priceUnit,
        base_city: baseCity,
        service_radius_km: Number(serviceRadiusKm),
        service_type: serviceType,
        has_physical_studio: derivedHasStudio,
        studio_address: studioAddress,
        is_available: isAvailable,
        latitude: Number(latitude),
        longitude: Number(longitude),
        skill_ids: selectedSkills
      });
      await refreshUser();
      onNotify(res.data?.message || 'Profil fotografer berhasil disimpan.', 'success');
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal menyimpan profil fotografer.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddPortfolio = async (e) => {
    e.preventDefault();
    setAddingPortfolio(true);
    try {
      const res = await api.post('/portfolios', {
        title: pfTitle,
        photo_url: pfUrl,
        category_id: Number(pfCategoryId),
        spot_id: pfSpotId ? Number(pfSpotId) : null,
        description: pfDesc
      });
      if (res.data?.data) {
        setPortfolios((prev) => [res.data.data, ...prev]);
      }
      setPfTitle('');
      setPfUrl('');
      setPfSpotId('');
      setPfDesc('');
      onNotify(res.data?.message || 'Portofolio baru berhasil ditambahkan.', 'success');
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal menambahkan portofolio.', 'error');
    } finally {
      setAddingPortfolio(false);
    }
  };

  const handleDeletePortfolio = async (portfolioId) => {
    try {
      await api.delete(`/portfolios/${portfolioId}`);
      setPortfolios((prev) => prev.filter((p) => p.portfolio_id !== portfolioId));
      onNotify('Portofolio berhasil dihapus.', 'success');
    } catch (err) {
      onNotify(err.response?.data?.message || 'Gagal menghapus portofolio.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6">
      <div className="border-b border-[#E5E2DC] pb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#141413]">
          Panel Fotografer & Konfigurasi Spasial
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Tentukan titik basis operasional di peta dan radius layanan (km) agar sistem otomatis
          mencocokkan Anda dengan spot foto terdekat.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Profile & Spatial Map */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#141413]">
              <Radar className="h-5 w-5 text-[#C26D1F]" />
              <span>Titik Basis & Radius Jangkauan</span>
            </h2>
            <button
              type="button"
              onClick={handleUseGPS}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs font-bold text-[#141413] hover:border-[#C26D1F]"
            >
              <Navigation className="h-3.5 w-3.5 text-[#C26D1F]" />
              <span>Gunakan GPS Saat Ini</span>
            </button>
          </div>

          {/* Interactive Mini Map */}
          <div className="overflow-hidden rounded-xl border border-[#E5E2DC]">
            <div className="h-64 w-full">
              <MapContainer
                center={[latitude, longitude]}
                zoom={11}
                className="h-full w-full z-0"
              >
                <TileLayer
                  attribution="Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors"
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
                />
                <MapClickPicker
                  onPickCoordinates={(lat, lng) => {
                    setLatitude(lat);
                    setLongitude(lng);
                  }}
                />
                <Marker
                  position={[latitude, longitude]}
                  icon={createPhotographerMarkerIcon({ isSelected: true })}
                />
                <Circle
                  center={[latitude, longitude]}
                  radius={Number(serviceRadiusKm || 10) * 1000}
                  pathOptions={{
                    color: '#C26D1F',
                    fillColor: '#C26D1F',
                    fillOpacity: 0.16,
                    weight: 2
                  }}
                />
              </MapContainer>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8F7F4] px-3.5 py-2 text-[11px] text-[#57534E]">
              <span>Klik di mana saja pada peta untuk memindahkan titik basis layanan.</span>
              <span className="font-mono font-bold text-[#141413]">
                {latitude}, {longitude}
              </span>
            </div>
          </div>

          {/* Radius Slider */}
          <div className="rounded-xl border border-[#E5E2DC] bg-[#FDF4EB]/60 p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#141413]">Radius Jangkauan Layanan Antar-Lokasi</span>
              <span className="rounded-md bg-[#C26D1F] px-2.5 py-0.5 font-mono text-white tabular-nums">
                {serviceRadiusKm} km
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={80}
              value={serviceRadiusKm}
              onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
              className="mt-2 w-full accent-[#C26D1F]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">
                Nama Studio / Brand
              </label>
              <input
                type="text"
                required
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">
                WhatsApp Bisnis (Format 628...)
              </label>
              <input
                type="text"
                required
                value={businessWhatsapp}
                onChange={(e) => setBusinessWhatsapp(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">
                Tarif Awal (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                required
                value={priceStart}
                onChange={(e) => setPriceStart(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">Satuan Tarif</label>
              <select
                value={priceUnit}
                onChange={(e) => setPriceUnit(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
              >
                <option value="per_session">Per Sesi</option>
                <option value="per_hour">Per Jam</option>
                <option value="per_package">Per Paket</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">
                Kota Basis Operasional
              </label>
              <input
                type="text"
                required
                value={baseCity}
                onChange={(e) => setBaseCity(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">Tipe Layanan</label>
              <select
                value={serviceType}
                onChange={(e) => {
                  const v = e.target.value;
                  setServiceType(v);
                  setHasPhysicalStudio(v === 'studio' || v === 'both');
                }}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
              >
                <option value="freelance">Freelance / Mobile (tanpa studio)</option>
                <option value="studio">Studio Fisik Saja</option>
                <option value="both">Studio Fisik + Mobile (Keduanya)</option>
              </select>
            </div>

            <div className="flex flex-col justify-center gap-2 pt-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#141413]">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="h-4 w-4 accent-[#C26D1F]"
                />
                <span>Status Aktif Menerima Klien</span>
              </label>
              <div className="text-[11px] text-[#57534E]">
                Status studio fisik: <span className="font-semibold text-[#141413]">{(serviceType === 'studio' || serviceType === 'both') ? 'Memiliki studio fisik' : 'Mobile/freelance'}</span> (mengikuti tipe layanan)
              </div>
            </div>
          </div>

          {(serviceType === 'studio' || serviceType === 'both') && (
            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">
                Alamat Studio Fisik
              </label>
              <input
                type="text"
                value={studioAddress}
                onChange={(e) => setStudioAddress(e.target.value)}
                placeholder="Jl. Jenderal Sudirman No. 45, Pangkalpinang"
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-sm text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#141413]">
              Spesialisasi Fotografi
            </label>
            <div className="flex flex-wrap gap-2">
              {skillCategories.map((cat) => {
                const active = selectedSkills.includes(cat.category_id);
                return (
                  <button
                    key={cat.category_id}
                    type="button"
                    onClick={() => toggleSkill(cat.category_id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-[#C26D1F] bg-[#FDF4EB] text-[#9A5416]'
                        : 'border-[#E5E2DC] bg-[#F8F7F4] text-[#57534E]'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-[#C26D1F]" />}
                    <span>{cat.category_name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#141413]">
              Deskripsi Layanan & Peralatan
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3 text-xs text-[#141413] outline-none focus:border-[#C26D1F] focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C26D1F] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#9A5416] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{savingProfile ? 'Menyimpan...' : 'Simpan Profil & Lokasi'}</span>
          </button>
        </form>

        {/* Right Column: Portfolio Management */}
        <div className="space-y-5 lg:col-span-5">
          <form
            onSubmit={handleAddPortfolio}
            className="space-y-3.5 rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm"
          >
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#141413]">
              <Camera className="h-5 w-5 text-[#C26D1F]" />
              <span>Tambah Karya Portofolio</span>
            </h2>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">Judul Foto</label>
              <input
                type="text"
                required
                value={pfTitle}
                onChange={(e) => setPfTitle(e.target.value)}
                placeholder="Contoh: Golden Hour Pasir Padi"
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#141413] outline-none focus:border-[#C26D1F]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">
                URL Gambar (https://...)
              </label>
              <input
                type="url"
                required
                value={pfUrl}
                onChange={(e) => setPfUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#141413] outline-none focus:border-[#C26D1F]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#141413]">Kategori</label>
                <select
                  value={pfCategoryId}
                  onChange={(e) => setPfCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#141413] outline-none"
                >
                  {skillCategories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#141413]">
                  Spot Foto (Opsional)
                </label>
                <select
                  value={pfSpotId}
                  onChange={(e) => setPfSpotId(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-semibold text-[#141413] outline-none"
                >
                  <option value="">Tidak Terkait Spot</option>
                  {spots.map((s) => (
                    <option key={s.spot_id} value={s.spot_id}>
                      {s.spot_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={addingPortfolio}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#C26D1F]"
            >
              <Plus className="h-4 w-4" />
              <span>{addingPortfolio ? 'Mengunggah...' : 'Tambahkan ke Portofolio'}</span>
            </button>
          </form>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-extrabold text-[#141413]">
              Portofolio Terpublikasi ({portfolios.length})
            </h3>
            {portfolios.length === 0 ? (
              <p className="text-xs text-[#57534E]">Belum ada foto portofolio yang ditambahkan.</p>
            ) : (
              <div className="space-y-2.5">
                {portfolios.map((pf) => (
                  <div
                    key={pf.portfolio_id}
                    className="flex items-center gap-3 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-2.5"
                  >
                    <PortfolioImage
                      src={pf.photo_url}
                      alt={pf.title}
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-extrabold text-[#141413]">
                        {pf.title}
                      </div>
                      <div className="truncate text-[11px] text-[#57534E]">
                        {pf.category_name} {pf.spot_name ? `• ${pf.spot_name}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePortfolio(pf.portfolio_id)}
                      title="Hapus portofolio"
                      className="rounded-lg p-2 text-[#57534E] transition hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
