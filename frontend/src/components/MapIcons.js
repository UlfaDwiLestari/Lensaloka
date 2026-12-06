import L from 'leaflet';

export function createSpotMarkerIcon({ isSelected = false, permit = 'free' }) {
  const pinFill = isSelected
    ? '#C26D1F'
    : permit === 'free'
      ? '#141413'
      : permit === 'permission_required'
        ? '#78350F'
        : '#881337';

  const ringColor = isSelected ? '#FDE68A' : '#FFFFFF';
  const scaleClass = isSelected ? 'scale-110' : 'scale-100';

  const html = `
    <div class="relative flex flex-col items-center transition-transform duration-200 ${scaleClass}">
      <div style="
        width: 36px;
        height: 36px;
        border-radius: 9999px;
        background: ${pinFill};
        border: 2.5px solid ${ringColor};
        box-shadow: 0 6px 14px rgba(20, 20, 19, 0.28);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
          <circle cx="12" cy="13" r="3"/>
        </svg>
      </div>
      <div style="
        width: 0;
        height: 0;
        border-left: 6px solid transparent;
        border-right: 6px solid transparent;
        border-top: 8px solid ${pinFill};
        margin-top: -2px;
      "></div>
    </div>
  `;

  return L.divIcon({
    className: 'lensaloka-div-icon',
    html,
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38]
  });
}

export function createPhotographerMarkerIcon({ isSelected = false, isHighlighted = false }) {
  const active = isSelected || isHighlighted;
  const bg = active ? '#C26D1F' : '#047857';
  const border = active ? '#FEF3C7' : '#FFFFFF';

  const html = `
    <div class="relative flex flex-col items-center transition-transform duration-200 ${active ? 'scale-110' : 'scale-100'}">
      <div style="
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: ${bg};
        border: 2.5px solid ${border};
        box-shadow: 0 6px 14px rgba(20, 20, 19, 0.25);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9"/>
          <line x1="14.31" y1="8" x2="20.05" y2="17.94"/>
          <line x1="9.69" y1="8" x2="21.17" y2="8"/>
          <line x1="7.38" y1="12" x2="13.12" y2="2.06"/>
          <line x1="9.69" y1="16" x2="3.95" y2="6.06"/>
          <line x1="14.31" y1="16" x2="2.83" y2="16"/>
          <line x1="16.62" y1="12" x2="10.88" y2="21.94"/>
        </svg>
      </div>
    </div>
  `;

  return L.divIcon({
    className: 'lensaloka-div-icon',
    html,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18]
  });
}
