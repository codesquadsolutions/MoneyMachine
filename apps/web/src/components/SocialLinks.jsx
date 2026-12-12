import { activeSocialLinks } from "../content/social";

/** Simple stroke icons drawn with basic shapes (no downloaded brand artwork). */
const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  focusable: "false",
};

const ICONS = {
  instagram: (
    <svg {...svgProps} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  youtube: (
    <svg {...svgProps} aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none" />
    </svg>
  ),
  discord: (
    <svg {...svgProps} aria-hidden="true">
      <path d="M5.5 6.5C7.300 5.400 9.600 4.800 12 4.800s4.700.6 6.500 1.700c1.700 2.800 2.600 6 2.700 9.500-1.500 1.200-3.200 2-5 2.500l-1-2.100c-1.100.3-2.200.4-3.200.4s-2.100-.1-3.200-.4l-1 2.100c-1.800-.5-3.500-1.300-5-2.500.1-3.500 1-6.700 2.700-9.500z" />
      <circle cx="9" cy="12.500" r="1.200" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12.500" r="1.200" fill="currentColor" stroke="none" />
    </svg>
  ),
  telegram: (
    <svg {...svgProps} aria-hidden="true">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22,2 15,22 11,13 2,9" />
    </svg>
  ),
};

export function SocialLinks({ className = "" }) {
  const links = activeSocialLinks();
  if (!links.length) return null;
  return (
    <ul className={`social ${className}`.trim()} aria-label="Flipur on social media">
      {links.map((s) => (
        <li key={s.id}>
          <a href={s.url} target="_blank" rel="noopener noreferrer me" aria-label={`Flipur on ${s.label}`} title={s.label}>
            {ICONS[s.id]}
          </a>
        </li>
      ))}
    </ul>
  );
}
