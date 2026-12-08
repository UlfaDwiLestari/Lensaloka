import React, { useState } from 'react';
import { X, LogIn, UserPlus, Camera, User, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ isOpen, onClose, onNotify, onRegistered }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('user');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [studioName, setStudioName] = useState('');
  const [baseCity, setBaseCity] = useState('Pangkalpinang');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login(email, password);
        onNotify(res.message || 'Berhasil masuk ke LensaLoka.', 'success');
      } else {
        const payload = {
          full_name: fullName,
          email,
          phone,
          password,
          role,
          ...(role === 'photographer'
            ? {
                studio_name: studioName,
                base_city: baseCity
              }
            : {})
        };
        const res = await register(payload);
        onNotify(res.message || 'Pendaftaran akun berhasil.', 'success');
        if (onRegistered) {
          onRegistered(res.data?.user);
        }
      }
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memproses otentikasi.';
      onNotify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('demo123');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#F8F7F4] px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[#141413]">
              {mode === 'login' ? 'Masuk ke LensaLoka' : 'Daftar Akun Baru'}
            </h2>
            <p className="text-xs text-[#57534E]">
              {mode === 'login'
                ? 'Akses riwayat booking, ulasan spot, dan panel fotografer.'
                : 'Bergabung sebagai pencari jasa foto atau penyedia jasa fotografi.'}
            </p>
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
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'login'
                  ? 'bg-white text-[#141413] shadow-sm'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5 text-[#C26D1F]" />
              <span>Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'register'
                  ? 'bg-white text-[#141413] shadow-sm'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5 text-[#C26D1F]" />
              <span>Daftar</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#141413]">
                    Pilih Peran Akun
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRole('user')}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
                        role === 'user'
                          ? 'border-[#C26D1F] bg-[#FDF4EB] text-[#141413]'
                          : 'border-[#E5E2DC] bg-white text-[#57534E] hover:bg-[#F8F7F4]'
                      }`}
                    >
                      <User className="h-4 w-4 shrink-0 text-[#C26D1F]" />
                      <div>
                        <div className="text-xs font-bold">Klien</div>
                        <div className="text-[10px]">Cari spot & fotografer</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('photographer')}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
                        role === 'photographer'
                          ? 'border-[#C26D1F] bg-[#FDF4EB] text-[#141413]'
                          : 'border-[#E5E2DC] bg-white text-[#57534E] hover:bg-[#F8F7F4]'
                      }`}
                    >
                      <Camera className="h-4 w-4 shrink-0 text-[#C26D1F]" />
                      <div>
                        <div className="text-xs font-bold">Fotografer</div>
                        <div className="text-[10px]">Atur radius & portofolio</div>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141413]">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Rizky Pratama"
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none transition focus:border-[#C26D1F] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141413]">
                    Nomor WhatsApp Aktif
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none transition focus:border-[#C26D1F] focus:bg-white"
                  />
                </div>

                {role === 'photographer' && (
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#141413]">
                        Nama Studio / Brand
                      </label>
                      <input
                        type="text"
                        required
                        value={studioName}
                        onChange={(e) => setStudioName(e.target.value)}
                        placeholder="Lensa Kreatif"
                        className="w-full rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs text-[#141413] outline-none focus:border-[#C26D1F]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#141413]">
                        Kota Basis
                      </label>
                      <input
                        type="text"
                        required
                        value={baseCity}
                        onChange={(e) => setBaseCity(e.target.value)}
                        placeholder="Pangkalpinang"
                        className="w-full rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs text-[#141413] outline-none focus:border-[#C26D1F]"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">Alamat Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#141413] outline-none transition focus:border-[#C26D1F] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#141413]">Kata Sandi</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 pr-10 text-sm text-[#141413] outline-none transition focus:border-[#C26D1F] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#141413]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C26D1F] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#9A5416] disabled:opacity-60"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk Sekarang'
                  : 'Buat Akun LensaLoka'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-5 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#57534E]">
                <Sparkles className="h-3.5 w-3.5 text-[#C26D1F]" />
                <span>Akun Uji Cepat (Password: demo123)</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('rizky@example.com')}
                  className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#141413] transition hover:border-[#C26D1F]"
                >
                  <div className="font-bold">Akun Klien</div>
                  <div className="truncate text-[10px] text-[#57534E]">rizky@example.com</div>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('dimas.lens@example.com')}
                  className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#141413] transition hover:border-[#C26D1F]"
                >
                  <div className="font-bold">Akun Fotografer</div>
                  <div className="truncate text-[10px] text-[#57534E]">dimas.lens@example.com</div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
