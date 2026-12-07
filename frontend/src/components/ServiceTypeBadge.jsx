import React from 'react';
import { Building2, Compass } from 'lucide-react';

const SERVICE_TYPE_META = {
  studio: {
    label: 'Studio Fisik',
    icon: Building2,
    className: 'border-sky-200 bg-sky-50 text-sky-800'
  },
  both: {
    label: 'Studio & Mobile',
    icon: Building2,
    className: 'border-indigo-200 bg-indigo-50 text-indigo-700'
  },
  freelance: {
    label: 'Freelance Mobile',
    icon: Compass,
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700'
  }
};

export default function ServiceTypeBadge({
  serviceType,
  hasPhysicalStudio = false,
  className = ''
}) {
  const normalizedType =
    serviceType === 'studio' || serviceType === 'both' || serviceType === 'freelance'
      ? serviceType
      : hasPhysicalStudio
        ? 'both'
        : 'freelance';

  const meta = SERVICE_TYPE_META[normalizedType];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${meta.className} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
