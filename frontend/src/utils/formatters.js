export function formatRupiah(amount, zeroLabel = 'Gratis') {
  const num = Number(amount || 0);
  if (num <= 0) return zeroLabel;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(num);
}

export function formatPriceUnit(unit) {
  switch (unit) {
    case 'per_hour':
      return 'per jam';
    case 'per_session':
      return 'per sesi';
    case 'per_package':
      return 'per paket';
    default:
      return 'per sesi';
  }
}

export function getPermitBadge(permit) {
  switch (permit) {
    case 'free':
      return {
        label: 'Gratis / Bebas Foto',
        shortLabel: 'Gratis',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200'
      };
    case 'permission_required':
      return {
        label: 'Wajib Izin Lokasi',
        shortLabel: 'Wajib Izin',
        className: 'bg-amber-50 text-amber-800 border-amber-200'
      };
    case 'paid_permit':
      return {
        label: 'Izin Komersial Berbayar',
        shortLabel: 'Izin Berbayar',
        className: 'bg-rose-50 text-rose-700 border-rose-200'
      };
    default:
      return {
        label: 'Informasi Izin',
        shortLabel: 'Info',
        className: 'bg-stone-100 text-stone-700 border-stone-200'
      };
  }
}

export function getBestTimeLabel(bestTime) {
  switch (bestTime) {
    case 'morning':
      return 'Pagi / Golden Hour';
    case 'afternoon':
      return 'Sore / Sunset';
    case 'night':
      return 'Malam / Citylight';
    case 'anytime':
      return 'Sepanjang Hari';
    default:
      return 'Fleksibel';
  }
}

export function getAccessInfoLabel(accessInfo) {
  switch (accessInfo) {
    case 'car_accessible':
      return 'Akses Mobil Langsung';
    case 'motor_only':
      return 'Khusus Roda Dua';
    case 'short_walk_required':
      return 'Jalan Kaki Singkat';
    default:
      return 'Akses Umum';
  }
}

export function getInquiryStatusBadge(status) {
  switch (status) {
    case 'contacted':
      return {
        label: 'Dihubungi (Menunggu)',
        className: 'bg-amber-50 text-amber-800 border-amber-200'
      };
    case 'confirmed':
      return {
        label: 'Jadwal Dikonfirmasi',
        className: 'bg-sky-50 text-sky-800 border-sky-200'
      };
    case 'completed':
      return {
        label: 'Sesi Selesai',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200'
      };
    case 'cancelled':
      return {
        label: 'Dibatalkan',
        className: 'bg-rose-50 text-rose-700 border-rose-200'
      };
    default:
      return {
        label: status,
        className: 'bg-stone-100 text-stone-700 border-stone-200'
      };
  }
}

export function formatDateIndo(dateString) {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
}

export function formatWhatsAppUrl(rawPhone, text = '') {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '#';
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;
  if (!text) return `https://wa.me/${normalized}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
