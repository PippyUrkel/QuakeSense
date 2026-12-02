/**
 * Map tile layer configuration.
 *
 * CARTO basemaps require an API key as of late 2024 / 2025 (unauthenticated requests
 * result in 403 Forbidden or an "API KEY REQUIRED" watermark).
 *
 * If VITE_CARTO_API_KEY is provided in environment variables, CARTO dark/voyager tiles
 * will be loaded with the authentication parameter.
 * Otherwise, standard OpenStreetMap tiles are used as a reliable, free, keyless fallback.
 */
export const getTileConfig = (theme) => {
  const cartoKey = import.meta.env.VITE_CARTO_API_KEY

  if (cartoKey) {
    return {
      url:
        theme === 'dark'
          ? `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${cartoKey}`
          : `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${cartoKey}`,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      className: '',
      maxZoom: 20,
    }
  }

  return {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    className: theme === 'dark' ? 'osm-dark-tiles' : '',
    maxZoom: 19,
  }
}
