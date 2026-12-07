import React, { useCallback, useEffect, useState } from 'react';
import api from './services/api';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ToastContainer from './components/Toast';
import AuthModal from './components/AuthModal';
import BookingModal from './components/BookingModal';
import PhotographerDetailModal from './components/PhotographerDetailModal';
import MapExplore from './pages/MapExplore';
import PhotographersDirectory from './pages/PhotographersDirectory';
import BookingHistory from './pages/BookingHistory';
import PhotographerStudio from './pages/PhotographerStudio';

function MainAppContent() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('map');
  const [categories, setCategories] = useState([]);
  const [spots, setSpots] = useState([]);
  const [toasts, setToasts] = useState([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingTab, setPendingTab] = useState(null);
  const [bookingTarget, setBookingTarget] = useState({ photographer: null, spot: null });
  const [inspectedPhotographer, setInspectedPhotographer] = useState(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  useEffect(() => {
    if (activeTab === 'studio' && user?.role !== 'photographer') {
      setActiveTab('map');
    }
  }, [activeTab, user?.role]);

  useEffect(() => {
    if (!pendingTab) return;
    if (user && (pendingTab !== 'studio' || user.role === 'photographer')) {
      setActiveTab(pendingTab);
      setPendingTab(null);
    }
  }, [pendingTab, user]);

  useEffect(() => {
    async function loadSharedReferenceData() {
      try {
        const [catRes, spotRes] = await Promise.all([
          api.get('/categories'),
          api.get('/spots')
        ]);
        setCategories(catRes.data?.data || []);
        setSpots(spotRes.data?.data || []);
      } catch {
        notify('Gagal memuat data referensi (kategori/spot). Beberapa filter mungkin kosong.', 'error');
      }
    }
    loadSharedReferenceData();
  }, [notify]);

  const handleOpenBooking = (photographer, spot = null) => {
    if (!user) {
      notify('Silakan masuk terlebih dahulu untuk mencatat booking & membuka WhatsApp.', 'info');
      setAuthModalOpen(true);
      return;
    }
    if (photographer?.user_id && user.user_id === photographer.user_id) {
      notify('Ini profil fotografer Anda sendiri. Gunakan Panel Fotografer untuk mengelola profil.', 'info');
      return;
    }
    setBookingTarget({ photographer, spot });
  };

  const handleRegistered = (registeredUser) => {
    if (registeredUser?.role === 'photographer') {
      setInspectedPhotographer(null);
      setPendingTab('studio');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#141413]">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main>
        {activeTab === 'map' && (
          <MapExplore
            categories={categories}
            onOpenBooking={handleOpenBooking}
            onInspectPhotographer={(pg) => setInspectedPhotographer(pg)}
            onOpenAuth={() => setAuthModalOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'photographers' && (
          <PhotographersDirectory
            categories={categories}
            onOpenBooking={handleOpenBooking}
            onInspectPhotographer={(pg) => setInspectedPhotographer(pg)}
            onNotify={notify}
          />
        )}

        {activeTab === 'bookings' && (
          <BookingHistory
            onOpenAuth={() => setAuthModalOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'studio' && (
          <PhotographerStudio
            categories={categories}
            spots={spots}
            onNotify={notify}
          />
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onNotify={notify}
        onRegistered={handleRegistered}
      />

      <BookingModal
        isOpen={Boolean(bookingTarget.photographer)}
        onClose={() => setBookingTarget({ photographer: null, spot: null })}
        photographer={bookingTarget.photographer}
        preselectedSpot={bookingTarget.spot}
        spots={spots}
        categories={categories}
        onNotify={notify}
      />

      <PhotographerDetailModal
        photographer={inspectedPhotographer}
        onClose={() => setInspectedPhotographer(null)}
        onOpenBooking={handleOpenBooking}
        onOpenAuth={() => setAuthModalOpen(true)}
        onNotify={notify}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
