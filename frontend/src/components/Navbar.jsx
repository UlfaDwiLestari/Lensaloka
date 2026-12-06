import React, { useState } from 'react';
import {
  Map,
  Users,
  CalendarClock,
  SlidersHorizontal,
  LogIn,
  LogOut,
  Menu,
  X,
  Aperture
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ activeTab, onChangeTab, onOpenAuth }) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'map', label: 'Eksplorasi Peta', icon: Map },
    { id: 'photographers', label: 'Daftar Fotografer', icon: Users },
    { id: 'bookings', label: 'Riwayat Booking', icon: CalendarClock }
  ];

  if (user?.role === 'photographer') {
    navItems.push({
      id: 'studio',
      label: 'Panel Fotografer',
      icon: SlidersHorizontal
    });
  }

  const handleSelectTab = (tabId) => {
    onChangeTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#E5E2DC] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={() => handleSelectTab('map')}
          className="group flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#141413]/10 bg-[#141413] text-[#F8F7F4] shadow-sm transition group-hover:bg-[#C26D1F]">
            <Aperture className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-[#141413]">
                LensaLoka
              </span>
              <span className="hidden rounded-full border border-[#E5E2DC] bg-[#F8F7F4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#C26D1F] sm:inline-block">
                Geo-Match
              </span>
            </div>
            <p className="hidden text-[11px] font-medium text-[#57534E] md:block">
              Direktori Spot Foto & Fotografer Lokal
            </p>
          </div>
        </button>

        <nav className="hidden items-center gap-1 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-white text-[#141413] shadow-sm ring-1 ring-[#E5E2DC]'
                    : 'text-[#57534E] hover:bg-white/60 hover:text-[#141413]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-[#C26D1F]' : 'text-[#57534E]'}`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="flex items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C26D1F] text-xs font-bold text-white">
                  {user.full_name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="leading-tight">
                  <div className="max-w-[130px] truncate text-xs font-bold text-[#141413]">
                    {user.full_name}
                  </div>
                  <div className="text-[10px] font-medium text-[#57534E]">
                    {user.role === 'photographer'
                      ? 'Akun Fotografer'
                      : user.role === 'admin'
                        ? 'Administrator'
                        : 'Klien'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Keluar dari akun"
                className="flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-semibold text-[#57534E] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden items-center gap-2 rounded-xl bg-[#C26D1F] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9A5416] sm:flex"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk / Daftar</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] text-[#141413] lg:hidden"
            aria-label="Menu Navigasi"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-b border-[#E5E2DC] bg-white px-4 pb-4 pt-2 shadow-lg lg:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-[#FDF4EB] text-[#C26D1F]'
                      : 'text-[#57534E] hover:bg-[#F8F7F4]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 border-t border-[#E5E2DC] pt-3 sm:hidden">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-[#141413]">{user.full_name}</div>
                  <div className="text-xs text-[#57534E]">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C26D1F] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <LogIn className="h-4 w-4" />
                <span>Masuk / Daftar Akun</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
