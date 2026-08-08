import React from 'react'

/* Consistent stroke-based icon set — 24x24 viewBox, 1.8px rounded stroke.
   No emoji, no external icon font dependency. Pass className to size/color
   (icons use currentColor so they inherit dashboard-item-icon styling). */

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export function IconTimeSeries({ className }) {
  return (
    <svg className={className} {...base}>
      <path d="M3 17l4-5 3 3 5-7 6 5" />
      <path d="M3 20h18" opacity="0.4" />
    </svg>
  )
}

export function IconGlobe({ className }) {
  return (
    <svg className={className} {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <ellipse cx="12" cy="12" rx="3.4" ry="8.5" />
      <path d="M3.5 12h17" />
      <path d="M4.7 8h14.6M4.7 16h14.6" opacity="0.6" />
    </svg>
  )
}

export function IconSummary({ className }) {
  return (
    <svg className={className} {...base}>
      <path d="M12 21s-6.5-5.7-6.5-11A6.5 6.5 0 0112 3.5a6.5 6.5 0 016.5 6.5c0 5.3-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  )
}

export function IconForecast({ className }) {
  return (
    <svg className={className} {...base}>
      <path d="M3 16l5-5 4 3 8-8" />
      <path d="M15 6h5v5" />
    </svg>
  )
}

export function IconDistribution({ className }) {
  return (
    <svg className={className} {...base}>
      <path d="M4 20V13M9.5 20V7M15 20V11M20 20V4" />
    </svg>
  )
}

export function IconScatter({ className }) {
  return (
    <svg className={className} {...base}>
      <path d="M4 20h16" opacity="0.4" />
      <circle cx="7" cy="15" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="11" cy="9" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="14" cy="16" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="17" cy="7" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="9" cy="13" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconGrid({ className }) {
  return (
    <svg className={className} {...base}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M3.5 9.7h17M3.5 15.3h17M9.7 3.5v17M15.3 3.5v17" />
    </svg>
  )
}

export function IconRegion({ className }) {
  return (
    <svg className={className} {...base}>
      <rect x="4" y="12" width="4.2" height="8" rx="1" />
      <rect x="9.9" y="8" width="4.2" height="12" rx="1" />
      <rect x="15.8" y="4" width="4.2" height="16" rx="1" />
    </svg>
  )
}

export function IconMap({ className }) {
  return (
    <svg className={className} {...base}>
      <path d="M9 4L4 6v14l5-2 6 2 5-2V4l-5 2-6-2z" />
      <path d="M9 4v14M15 6v14" opacity="0.5" />
      <path d="M12 9.5a2 2 0 100 4 2 2 0 000-4z" fill="currentColor" stroke="none" opacity="0.85" />
    </svg>
  )
}

export function IconClock({ className }) {
  return (
    <svg className={className} {...base}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3.2 2" />
    </svg>
  )
}

/* Used in empty states — fragmented plate motif rather than a generic spinner/icon. */
export function IconTectonicPlates({ className }) {
  return (
    <svg className={className} {...base} strokeWidth={1.4}>
      <path d="M3 9l4.5-3.5L12 8l5-3 4 3.2" />
      <path d="M3 15.5l4.8-3 4.6 2.6 5-2.9 3.6 2.8" />
      <path d="M7.5 5.5v3M12 8v2M17 5.2v3.3M7.8 12.5v3M16.6 12.7v3.1" opacity="0.55" />
    </svg>
  )
}