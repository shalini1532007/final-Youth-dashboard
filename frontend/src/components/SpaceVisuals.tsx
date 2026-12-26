export const VISUAL_PRESETS = [
  { id: 'empty_corner', label: 'Empty / Unused Corner (Before)' },
  { id: 'reading_nook', label: 'Reading Corner & Cushions (After)' },
  { id: 'plain_wall', label: 'Plain Corridor Wall (Before)' },
  { id: 'community_mural', label: 'Collaborative Mural Wall (After)' },
  { id: 'empty_hall', label: 'Bare Hall Entrance (Before)' },
  { id: 'water_station', label: 'Water Refill Station (After)' },
  { id: 'recreation_area', label: 'Games & Seating Area (Sketch)' },
  { id: 'music_corner', label: 'Music & Creative Corner (Sketch)' },
] as const;

export function SpaceIllustration({ preset, caption }: { preset?: string | null; caption: string }) {
  const key = preset || 'empty_corner';

  const bgMap: Record<string, string> = {
    empty_corner: '#eef2f5',
    reading_nook: '#e6f4f0',
    plain_wall: '#f1efe9',
    community_mural: '#fdf0e6',
    empty_hall: '#eef0f2',
    water_station: '#e6f4f0',
    recreation_area: '#eef4fb',
    music_corner: '#f7eef8',
  };

  const label = VISUAL_PRESETS.find((p) => p.id === key)?.label ?? 'Centre Space Sketch';

  return (
    <figure style={{ margin: 0 }}>
      <svg
        viewBox="0 0 240 120"
        role="img"
        aria-label={`${label}: ${caption}`}
        style={{
          width: '100%',
          height: 'auto',
          borderRadius: '8px',
          border: '1px solid var(--border)',
          background: bgMap[key] || '#f7f6f2',
          display: 'block',
        }}
      >
        {/* Room floor and horizon */}
        <line x1="0" y1="92" x2="240" y2="92" stroke="#b8b4a8" strokeWidth="2" />
        {key === 'empty_corner' || key === 'plain_wall' || key === 'empty_hall' ? (
          <>
            <rect x="24" y="24" width="76" height="52" fill="#ffffff" stroke="#b8b4a8" strokeWidth="2" rx="3" />
            <line x1="62" y1="24" x2="62" y2="76" stroke="#d9d6cc" strokeWidth="1.5" />
            <rect x="150" y="64" width="48" height="28" fill="#d9d6cc" rx="3" />
            <text x="120" y="109" textAnchor="middle" fontSize="10" fill="#52606d">
              Space Before Improvement (No people shown)
            </text>
          </>
        ) : key === 'reading_nook' ? (
          <>
            <rect x="24" y="22" width="60" height="70" fill="#146c5c" opacity="0.2" stroke="#146c5c" strokeWidth="2" rx="4" />
            <line x1="24" y1="45" x2="84" y2="45" stroke="#146c5c" strokeWidth="2" />
            <line x1="24" y1="68" x2="84" y2="68" stroke="#146c5c" strokeWidth="2" />
            <ellipse cx="136" cy="84" rx="26" ry="10" fill="#b85d19" opacity="0.85" />
            <ellipse cx="186" cy="84" rx="24" ry="10" fill="#146c5c" opacity="0.85" />
            <text x="120" y="109" textAnchor="middle" fontSize="10" fill="#0e4f43">
              Reading Shelf &amp; Floor Cushions Sketch
            </text>
          </>
        ) : key === 'community_mural' ? (
          <>
            <rect x="28" y="20" width="184" height="64" fill="#ffffff" stroke="#b85d19" strokeWidth="2" rx="6" />
            <circle cx="72" cy="52" r="18" fill="#146c5c" opacity="0.75" />
            <circle cx="120" cy="48" r="22" fill="#b85d19" opacity="0.75" />
            <polygon points="154,70 176,32 198,70" fill="#0e4f43" opacity="0.7" />
            <text x="120" y="109" textAnchor="middle" fontSize="10" fill="#7c3c0d">
              Community Wall Art Illustration
            </text>
          </>
        ) : key === 'water_station' ? (
          <>
            <rect x="92" y="26" width="56" height="66" fill="#ffffff" stroke="#146c5c" strokeWidth="2" rx="6" />
            <rect x="104" y="38" width="32" height="24" fill="#e6f4f0" stroke="#146c5c" strokeWidth="1.5" rx="3" />
            <circle cx="120" cy="50" r="6" fill="#146c5c" />
            <text x="120" y="109" textAnchor="middle" fontSize="10" fill="#0e4f43">
              Filtered Water Refill Station
            </text>
          </>
        ) : (
          <>
            <rect x="34" y="40" width="76" height="52" fill="#146c5c" opacity="0.2" stroke="#146c5c" strokeWidth="2" rx="6" />
            <rect x="130" y="54" width="74" height="38" fill="#b85d19" opacity="0.2" stroke="#b85d19" strokeWidth="2" rx="6" />
            <text x="120" y="109" textAnchor="middle" fontSize="10" fill="#1c242b">
              Centre Space Layout Sketch
            </text>
          </>
        )}
      </svg>
    </figure>
  );
}
