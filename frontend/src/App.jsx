import { useState, useEffect } from 'react'
import { HashRouter as Router, Routes, Route, Link } from 'react-router-dom'
import './styles/App.css'
import AboutUs from './pages/AboutUs'
import Dashboard from './pages/dashboard.jsx'
import quakeLogo from './assets/logo.svg'
import axios from 'axios'
import {
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  CircularProgress,
  Chip,
  IconButton,
} from '@mui/material'
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
})

import LightModeIcon from '@mui/material/SvgIcon'
import DarkModeIcon from '@mui/material/SvgIcon'

/* Lightweight inline SVG icons */
const SunIcon = (props) => (
  <LightModeIcon {...props} viewBox="0 0 24 24">
    <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 00-1.41 0 .996.996 0 000 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 000-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 000-1.41.996.996 0 00-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 000-1.41.996.996 0 00-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z" />
  </LightModeIcon>
)
const MoonIcon = (props) => (
  <DarkModeIcon {...props} viewBox="0 0 24 24">
    <path d="M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z" />
  </DarkModeIcon>
)
const SearchIcon = () => <span style={{ fontSize: '1rem' }}>🌐</span>
const OpenLinkIcon = () => <span style={{ fontSize: '0.9rem' }}>↗</span>

function LocationPicker({ setLatitude, setLongitude }) {
  useMapEvents({
    click: (e) => {
      const wrapped = e.latlng.wrap()
      const lat = Math.max(-85, Math.min(85, wrapped.lat))
      const lng = Math.max(-180, Math.min(180, wrapped.lng))
      setLatitude(lat.toFixed(4))
      setLongitude(lng.toFixed(4))
    },
  })
  return null
}

function App() {
  const [starttime, setStarttime] = useState('')
  const [endtime, setEndtime] = useState('')
  const [minmagnitude, setMinmagnitude] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [maxradiuskm, setMaxradiuskm] = useState(1000)
  const [orderby, setOrderby] = useState('time')
  const [earthquakes, setEarthquakes] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetched, setFetched] = useState(false)
  const [theme, setTheme] = useState('dark')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  const fetchEarthquakes = async () => {
    setLoading(true)
    setFetched(false)
    try {
      const usgsUrl = 'https://earthquake.usgs.gov/fdsnws/event/1/query'
      const params = {
        format: 'geojson',
        starttime,
        endtime,
        minmagnitude,
        latitude,
        longitude,
        maxradiuskm,
        orderby,
      }
      const response = await axios.get(usgsUrl, { params })
      const data = response.data.features.slice(0, 120)
      setEarthquakes(data)
    } catch (error) {
      console.error('Error fetching earthquake data:', error.message)
      setEarthquakes([])
    } finally {
      setLoading(false)
      setFetched(true)
    }
  }

  const getMagnitudeColor = (mag) => {
    if (mag >= 7) return '#7f1d14'
    if (mag >= 6) return '#c44921'
    if (mag >= 4) return '#e0a531'
    if (mag >= 2) return '#b47556'
    return '#7b8b92'
  }

  return (
    <Router>
      <>
        {/* ===== Navbar ===== */}
        <nav className="navbar">
          <div className="navbar-logo">
            <img src={quakeLogo} alt="QuakeSense" className="logo" />
            <h1>QuakeSense</h1>
          </div>
          <div className="navbar-links">
            <Link to="/">Home</Link>
            <Link to="/about">About</Link>
            <IconButton onClick={toggleTheme} size="small" sx={{ ml: 1, color: 'var(--text-secondary)' }}>
              {theme === 'light' ? <MoonIcon fontSize="small" /> : <SunIcon fontSize="small" />}
            </IconButton>
          </div>
        </nav>

        <Routes>
          {/* ===== Home Page ===== */}
          <Route
            path="/"
            element={
              <div className="main-container">
                {/* Form Panel */}
                <div className="form-section">
                  <Typography variant="subtitle2" sx={{ color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, fontSize: '0.75rem', mb: 2 }}>
                    Search Parameters
                  </Typography>

                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box sx={{ display: 'flex', gap: 1.5 }}>
                      <TextField label="Start Date" type="date" size="small" InputLabelProps={{ shrink: true }} value={starttime} onChange={(e) => setStarttime(e.target.value)} fullWidth />
                      <TextField label="End Date" type="date" size="small" InputLabelProps={{ shrink: true }} value={endtime} onChange={(e) => setEndtime(e.target.value)} fullWidth />
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1.5 }}>
                      <TextField label="Min Magnitude" type="number" size="small" value={minmagnitude} onChange={(e) => setMinmagnitude(e.target.value)} fullWidth />
                      <TextField label="Radius (km)" type="number" size="small" value={maxradiuskm} onChange={(e) => setMaxradiuskm(e.target.value)} fullWidth />
                    </Box>
                    <TextField
                      label="Order By"
                      type="text"
                      size="small"
                      value={orderby}
                      onChange={(e) => setOrderby(e.target.value)}
                      helperText="time or magnitude"
                      fullWidth
                    />

                    {/* Coordinate Display */}
                    <div className="coord-display">
                      <div className="coord-chip">
                        <span className="label">Latitude</span>
                        <span className="value">{latitude ? Number(latitude).toFixed(4) : '—'}</span>
                      </div>
                      <div className="coord-chip">
                        <span className="label">Longitude</span>
                        <span className="value">{longitude ? Number(longitude).toFixed(4) : '—'}</span>
                      </div>
                    </div>

                    <Typography variant="caption" sx={{ color: 'var(--text-tertiary)', mt: -0.5 }}>
                      Click on the map to select a location
                    </Typography>

                    <Button
                      variant="contained"
                      className="search-btn"
                      onClick={fetchEarthquakes}
                      disabled={loading}
                      startIcon={loading ? <CircularProgress size={16} sx={{ color: '#000' }} /> : <SearchIcon />}
                      fullWidth
                      sx={{ mt: 1 }}
                    >
                      {loading ? 'Searching...' : 'Search Earthquakes'}
                    </Button>
                  </Box>
                </div>

                {/* Map Panel */}
                <div className="map-section">
                  <MapContainer
                    center={[28.3949, 84.124]}
                    zoom={4}
                    minZoom={2}
                    maxBounds={[[-85, -180], [85, 180]]}
                    maxBoundsViscosity={1.0}
                    worldCopyJump={false}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      key={theme}
                      url={
                        theme === 'dark'
                          ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                          : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
                      }
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    />
                    <LocationPicker setLatitude={setLatitude} setLongitude={setLongitude} />
                    {latitude && longitude && (
                      <>
                        <Marker position={[latitude, longitude]} />
                        <Circle
                          center={[latitude, longitude]}
                          radius={maxradiuskm * 1000}
                          pathOptions={{
                            color: theme === 'dark' ? '#f1bc4f' : '#c8891a',
                            fillColor: theme === 'dark' ? '#f0622d' : '#e0a531',
                            fillOpacity: 0.15,
                            weight: 2
                          }}
                        />
                      </>
                    )}
                  </MapContainer>
                </div>

                {/* Results Section */}
                <div className="output-section">
                  {loading ? (
                    <Box display="flex" justifyContent="center" alignItems="center" py={6}>
                      <CircularProgress size={32} />
                    </Box>
                  ) : earthquakes.length > 0 ? (
                    <>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Typography variant="subtitle2" sx={{ color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, fontSize: '0.75rem' }}>
                          Results — {earthquakes.length} earthquakes found
                        </Typography>
                        <Button
                          variant="contained"
                          color="secondary"
                          size="small"
                          component={Link}
                          to="/dashboard"
                          state={{ earthquakes, starttime, endtime, minmagnitude, latitude, longitude, maxradiuskm, orderby }}
                        >
                          Open Dashboard →
                        </Button>
                      </Box>
                      <TableContainer component={Paper} elevation={0} sx={{ backgroundColor: 'transparent !important', boxShadow: 'none !important' }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Magnitude</TableCell>
                              <TableCell>Place</TableCell>
                              <TableCell>Time</TableCell>
                              <TableCell align="right">Details</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {earthquakes.map((eq, index) => (
                              <TableRow key={index} sx={{ '&:hover': { backgroundColor: 'var(--accent-light)' } }}>
                                <TableCell>
                                  <Chip
                                    label={eq.properties.mag?.toFixed(1)}
                                    size="small"
                                    sx={{
                                      backgroundColor: getMagnitudeColor(eq.properties.mag),
                                      color: '#fff7ef',
                                      fontWeight: 700,
                                      fontSize: '0.75rem',
                                      height: '24px',
                                      boxShadow: '0 8px 18px rgba(0, 0, 0, 0.18)',
                                    }}
                                  />
                                </TableCell>
                                <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {eq.properties.place}
                                </TableCell>
                                <TableCell sx={{ whiteSpace: 'nowrap', color: 'var(--text-secondary) !important', fontSize: '0.825rem' }}>
                                  {new Date(eq.properties.time).toLocaleString()}
                                </TableCell>
                                <TableCell align="right">
                                  <IconButton size="small" component="a" href={eq.properties.url} target="_blank" rel="noopener noreferrer" sx={{ color: 'var(--accent)' }}>
                                    <OpenLinkIcon />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </>
                  ) : fetched ? (
                    <Box py={6} textAlign="center">
                      <Typography variant="body2" sx={{ color: 'var(--text-tertiary)' }}>
                        No earthquakes matched your criteria. Try adjusting the filters.
                      </Typography>
                    </Box>
                  ) : (
                    <Box py={6} textAlign="center">
                      <Typography variant="body2" sx={{ color: 'var(--text-tertiary)' }}>
                        Select a location on the map and set your parameters to search.
                      </Typography>
                    </Box>
                  )}
                </div>
              </div>
            }
          />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/about" element={<AboutUs />} />
        </Routes>
      </>
    </Router>
  )
}

export default App
