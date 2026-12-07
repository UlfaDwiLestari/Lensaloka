import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function PortfolioImage({
  src,
  alt = '',
  className = '',
  fallbackClassName = '',
  showLabel = false,
  ...imgProps
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt || 'Gambar portofolio tidak tersedia'}
        className={`flex flex-col items-center justify-center gap-1 bg-[#EFECE6] text-[#8A857D] ${className} ${fallbackClassName}`}
      >
        <ImageOff className="h-5 w-5" />
        {showLabel && (
          <span className="px-2 text-center text-[10px] font-semibold">
            Gambar tidak tersedia
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      {...imgProps}
    />
  );
}
