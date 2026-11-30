import type { GhsHazardType } from '../types/labSafety';

interface GhsPictogramProps {
  type: GhsHazardType;
  size?: number;
}

const GHS_META: Record<GhsHazardType, { label: string }> = {
  corrosive: { label: 'مادة أكّالة وحارقة (GHS05)' },
  flammable: { label: 'مادة قابلة للاشتعال (GHS02)' },
  oxidizer: { label: 'مادة مؤكسدة (GHS03)' },
  toxic: { label: 'مادة سامة (GHS06)' },
  health: { label: 'خطر صحي وتنفسي (GHS08)' },
  'water-reactive': { label: 'متفاعل بعنف مع الماء (GHS02)' },
};

export function GhsPictogram({ type, size = 44 }: GhsPictogramProps) {
  const meta = GHS_META[type];

  return (
    <span
      className="inline-flex items-center justify-center shrink-0"
      title={meta.label}
      aria-label={meta.label}
      role="img"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <polygon
          points="32,4 60,32 32,60 4,32"
          fill="#FFFFFF"
          stroke="#DC2626"
          strokeWidth="4.5"
          strokeLinejoin="miter"
        />

        {type === 'corrosive' && (
          <g fill="#0F172A">
            <rect x="19" y="20" width="9" height="4" transform="rotate(-35 19 20)" />
            <rect x="36" y="15" width="9" height="4" transform="rotate(35 36 15)" />
            <circle cx="24" cy="30" r="2" />
            <circle cx="40" cy="30" r="2" />
            <path d="M16 39 H30 V43 H16 Z" />
            <path d="M35 38 C38 35 45 35 47 39 L45 43 H35 Z" />
          </g>
        )}

        {(type === 'flammable' || type === 'water-reactive') && (
          <g fill="#0F172A">
            <path d="M32 16 C35 23 41 25 41 33 C41 39 37 43 32 43 C27 43 23 39 23 33 C23 28 26 25 27 22 C28 25 30 26 30 26 C29 22 30 18 32 16 Z" />
            <path d="M32 29 C34 32 36 34 36 37 C36 39.5 34.2 41 32 41 C29.8 41 28 39.5 28 37 C28 34.5 30 32 32 29 Z" fill="#FFFFFF" />
            <rect x="20" y="45" width="24" height="3" />
          </g>
        )}

        {type === 'oxidizer' && (
          <g fill="#0F172A">
            <circle cx="32" cy="36" r="7.5" fill="none" stroke="#0F172A" strokeWidth="3.5" />
            <path d="M32 15 C34.5 20 38 22 38 26.5 C38 28.5 36 30 32 30 C28 30 26 28.5 26 26.5 C26 22 29.5 20 32 15 Z" />
            <rect x="20" y="46" width="24" height="3" />
          </g>
        )}

        {type === 'toxic' && (
          <g fill="#0F172A">
            <circle cx="32" cy="27" r="8.5" />
            <circle cx="29" cy="26" r="2" fill="#FFFFFF" />
            <circle cx="35" cy="26" r="2" fill="#FFFFFF" />
            <rect x="29" y="33" width="6" height="4" />
            <path d="M21 44 L43 36 M21 36 L43 44" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          </g>
        )}

        {type === 'health' && (
          <g fill="#0F172A">
            <circle cx="32" cy="20" r="4.5" />
            <path d="M22 44 C22 34 25 27 32 27 C39 27 42 34 42 44 Z" />
            <path
              d="M32 29 L33.8 33.5 L38.5 32 L35 35.8 L38.5 39.5 L33.8 38 L32 42.5 L30.2 38 L25.5 39.5 L29 35.8 L25.5 32 L30.2 33.5 Z"
              fill="#FFFFFF"
            />
          </g>
        )}
      </svg>
    </span>
  );
}
