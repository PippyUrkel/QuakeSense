import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Line, Bar, Scatter } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
if (typeof window !== 'undefined') {
  window.L = L
}
import 'leaflet.heat'
import '../styles/dashboard.css'
import Arima from 'arima'
import Summary from '../components/Summary.jsx'
import Globe from '../components/Globe.jsx'
import { CircularProgress } from '@mui/material'
import {
  IconTimeSeries,
  IconGlobe,
  IconForecast,
  IconDistribution,
  IconScatter,
  IconGrid,
  IconRegion,
  IconMap,
  IconClock,
  IconTectonicPlates,
} from '../components/icons.jsx'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler)

/* Same scale as App.jsx's getMagnitudeColor — kept identical so the map,
   the scatter plot, and the globe all read the same severity language. */
const getMagnitudeColor = (mag) => {
  if (mag >= 7) return '#7f1d14'
  if (mag >= 6) return '#c44921'
  if (mag >= 4) return '#e0a531'
  if (mag >= 2) return '#b47556'
  return '#7b8b92'
}

/* ===== Chart Theme Helper ===== */
const chartColors = {
  rust: { border: '#8f4322', bg: '#b75a2f' },
  ochre: { border: '#9c6a12', bg: '#c8891a' },
  amber: { border: '#b17e1e', bg: '#e0a531' },
  magma: { border: '#96351a', bg: '#c44921' },
  lava: { border: '#c05027', bg: '#ef6a34' },
  clay: { border: '#8c5b42', bg: '#b47556' },
  slate: { border: '#384247', bg: '#4f5c63' },
}

const buildChartOptions = (theme) => ({
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        font: { family: 'Poppins', size: 11, weight: '600' },
        usePointStyle: true,
        padding: 16,
        color: theme === 'dark' ? '#f5e7d8' : '#6c4b39',
      },
    },
  },
  scales: {
    x: {
      grid: { color: theme === 'dark' ? '#3a2f28' : '#e8dccb' },
      ticks: { font: { family: 'Space Mono', size: 10 }, color: theme === 'dark' ? '#d6b8a1' : '#6c4b39' },
    },
    y: {
      grid: { color: theme === 'dark' ? '#3a2f28' : '#e8dccb' },
      ticks: { font: { family: 'Space Mono', size: 10 }, color: theme === 'dark' ? '#d6b8a1' : '#6c4b39' },
    },
  },
})

const getCorrelationBand = (value) => {
  if (typeof value !== 'number') return null
  const magnitude = Math.abs(value)
  const strong = magnitude > 0.5
  const positive = value >= 0
  if (strong && positive) return 'strong-positive'
  if (strong && !positive) return 'strong-negative'
  return positive ? 'weak-positive' : 'weak-negative'
}

/* ===== Theme Observer Hook ===== */
function useCurrentTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark')

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark'
      setTheme(currentTheme)
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  return theme
}

/* Terracotta teardrop marker (built as an L.divIcon) instead of a generic
   circleMarker — gives the map its own visual identity in line with the
   rest of the app's severity language. */
function buildDotIcon(magnitude) {
  const color = getMagnitudeColor(magnitude)
  const size = Math.max(8, Math.min(magnitude, 8) * 2.8)

  return L.divIcon({
    className: 'quake-dot',
    html: `
      <span
        style="
          width:${size}px;
          height:${size}px;
          background:${color};
          border:2px solid rgba(20,18,16,.65);
          border-radius:50%;
          display:block;
          box-shadow:0 0 0 2px rgba(255,255,255,.08);
        "
      ></span>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })
}

/* ===== Heatmap Component ===== */
function Heatmap({ earthquakeData }) {
  const map = useMap()

  useEffect(() => {
    const bounds = []
    const markers = earthquakeData.map((eq) => {
      const [longitude, latitude] = eq.geometry.coordinates
      const magnitude = eq.properties.mag
      bounds.push([latitude, longitude])

      return L.marker([latitude, longitude], { icon: buildDotIcon(magnitude) }).bindPopup(
        `<strong>Mag:</strong> ${magnitude}<br><strong>Location:</strong> ${eq.properties.place || 'Unknown'}`
      )
    })

    markers.forEach((marker) => marker.addTo(map))
    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50] })
    }

    return () => {
      markers.forEach((marker) => map.removeLayer(marker))
    }
  }, [map, earthquakeData])

  return null
}

/* ===== Dashboard Component ===== */
function Dashboard() {
  const theme = useCurrentTheme()
  const chartOptions = buildChartOptions(theme)
  const location = useLocation()
  const { earthquakes } = location.state || { earthquakes: [] }
  const [timeSeriesData, setTimeSeriesData] = useState([])
  const [predictions, setPredictions] = useState([])
  const [confidenceIntervals, setConfidenceIntervals] = useState([])
  const [loading, setLoading] = useState(true)
  const [magnitudeDistribution, setMagnitudeDistribution] = useState({})
  const [scatterData, setScatterData] = useState([])
  const [correlationMatrix, setCorrelationMatrix] = useState([])
  const [timeOfDayData, setTimeOfDayData] = useState({})
  const [boxPlotData, setBoxPlotData] = useState({})

  /* Run ARIMA prediction */
  useEffect(() => {
    const runPredictions = () => {
      try {
        const magnitudes = earthquakes.map((eq) => eq.properties.mag)
        const timeSeries = earthquakes.map((eq) => ({
          date: new Date(eq.properties.time).toISOString().split('T')[0],
          magnitude: eq.properties.mag,
        }))
        setTimeSeriesData(timeSeries)

        // ARIMA(2,1,2) needs at least 11 points to fit reliably — with
        // fewer than that, skip the forecast instead of letting the
        // library throw on every run.
        if (magnitudes.length < 12) {
          setPredictions([])
          setConfidenceIntervals([])
          return
        }

        const arima = new Arima({ p: 2, d: 1, q: 2, verbose: false }).train(magnitudes)
        const [predictedData, ci] = arima.predict(12)
        setPredictions(predictedData)
        setConfidenceIntervals(ci)
      } catch (error) {
        console.error('ARIMA prediction error:', error.message)
        setPredictions([])
        setConfidenceIntervals([])
      } finally {
        setLoading(false)
      }
    }

    if (Array.isArray(earthquakes) && earthquakes.length > 0) {
      runPredictions()
    }
  }, [earthquakes])

  /* Process data for visualizations */
  useEffect(() => {
    if (earthquakes.length === 0) return

    // Magnitude Distribution
    const ranges = { '0-2': 0, '2-4': 0, '4-6': 0, '6-8': 0, '8+': 0 }
    earthquakes.forEach((eq) => {
      const mag = eq.properties.mag
      if (mag < 2) ranges['0-2']++
      else if (mag < 4) ranges['2-4']++
      else if (mag < 6) ranges['4-6']++
      else if (mag < 8) ranges['6-8']++
      else ranges['8+']++
    })
    setMagnitudeDistribution(ranges)

    // Scatter Plot
    setScatterData(earthquakes.map((eq) => ({ x: eq.properties.mag, y: eq.geometry.coordinates[2] })))

    // Correlation Matrix
    const magnitudes = earthquakes.map((eq) => eq.properties.mag)
    const depths = earthquakes.map((eq) => eq.geometry.coordinates[2])
    const lats = earthquakes.map((eq) => eq.geometry.coordinates[1])
    const lngs = earthquakes.map((eq) => eq.geometry.coordinates[0])

    const corr = (a, b) => {
      const n = a.length
      const ma = a.reduce((s, v) => s + v, 0) / n
      const mb = b.reduce((s, v) => s + v, 0) / n
      const num = a.reduce((s, v, i) => s + (v - ma) * (b[i] - mb), 0)
      const den = Math.sqrt(a.reduce((s, v) => s + (v - ma) ** 2, 0) * b.reduce((s, v) => s + (v - mb) ** 2, 0))
      return den === 0 ? 0 : num / den
    }

    setCorrelationMatrix([
      ['', 'Magnitude', 'Depth', 'Latitude', 'Longitude'],
      ['Magnitude', 1, corr(magnitudes, depths), corr(magnitudes, lats), corr(magnitudes, lngs)],
      ['Depth', corr(depths, magnitudes), 1, corr(depths, lats), corr(depths, lngs)],
      ['Latitude', corr(lats, magnitudes), corr(lats, depths), 1, corr(lats, lngs)],
      ['Longitude', corr(lngs, magnitudes), corr(lngs, depths), corr(lngs, lats), 1],
    ])

    // Time of Day
    const hours = Array(24).fill(0)
    earthquakes.forEach((eq) => { hours[new Date(eq.properties.time).getUTCHours()]++ })
    setTimeOfDayData(hours)

    // Box Plot by Region
    const regions = {}
    earthquakes.forEach((eq) => {
      const region = eq.geometry.coordinates[1] < 0 ? 'Southern' : 'Northern'
      if (!regions[region]) regions[region] = []
      regions[region].push(eq.properties.mag)
    })
    setBoxPlotData(regions)
  }, [earthquakes])

  /* ===== Chart Data Configs ===== */
  const timeSeriesChartData = {
    labels: timeSeriesData.map((e) => e.date),
    datasets: [{ label: 'Magnitude', data: timeSeriesData.map((e) => e.magnitude), borderColor: chartColors.rust.border, backgroundColor: chartColors.rust.bg, fill: true, tension: 0.3, pointRadius: 2, pointBackgroundColor: chartColors.rust.border }],
  }

  const predictionChartData = {
    labels: predictions.map((_, i) => `Month ${i + 1}`),
    datasets: [
      { label: 'Predicted', data: predictions, borderColor: chartColors.magma.border, backgroundColor: chartColors.magma.bg, fill: true, tension: 0.3, pointRadius: 3, pointBackgroundColor: chartColors.magma.border },
      { label: 'Std. Error', data: confidenceIntervals, borderColor: chartColors.ochre.border, backgroundColor: chartColors.ochre.bg, fill: true, tension: 0.3, pointRadius: 2, pointBackgroundColor: chartColors.ochre.border },
    ],
  }

  const magDistData = {
    labels: Object.keys(magnitudeDistribution),
    datasets: [{ label: 'Count', data: Object.values(magnitudeDistribution), backgroundColor: [chartColors.slate.bg, chartColors.clay.bg, chartColors.ochre.bg, chartColors.magma.bg, chartColors.lava.bg], borderColor: [chartColors.slate.border, chartColors.clay.border, chartColors.ochre.border, chartColors.magma.border, chartColors.lava.border], borderWidth: 2, borderRadius: 8 }],
  }

  const scatterPlotData = {
    datasets: [{
      label: 'Mag vs Depth',
      data: scatterData,
      backgroundColor: scatterData.map((d) => getMagnitudeColor(d.x)),
      borderColor: chartColors.slate.border,
      borderWidth: 1.5,
      pointRadius: 5,
    }],
  }

  const todChartData = {
    labels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
    datasets: [{ label: 'Count', data: timeOfDayData, backgroundColor: chartColors.amber.bg, borderColor: chartColors.amber.border, borderWidth: 2, borderRadius: 8 }],
  }

  const boxPlotChartData = {
    labels: Object.keys(boxPlotData),
    datasets: Object.keys(boxPlotData).map((region, i) => ({
      label: region,
      data: boxPlotData[region],
      backgroundColor: i === 0 ? chartColors.rust.bg : chartColors.ochre.bg,
      borderColor: i === 0 ? chartColors.rust.border : chartColors.ochre.border,
      borderWidth: 2,
      borderRadius: 8,
    })),
  }

  /* Small reusable header: icon + title + one-line description, sitting
     above a contour-style divider instead of a plain rule. */
  const CardHeader = ({ icon: Icon, title, desc }) => (
    <div className="dashboard-item-header">
      <div className="dashboard-item-heading">
        <Icon className="dashboard-item-icon" />
        <div>
          <span className="dashboard-item-name">{title}</span>
          <span className="dashboard-item-desc">{desc}</span>
        </div>
      </div>
      <div className="dashboard-item-divider" />
    </div>
  )

  return (
    <div className="dashboard-container">
      <h1 className="dashboard-title">Earthquake Dashboard</h1>
      {loading ? (
        <div className="dashboard-loading">
          <CircularProgress size={28} sx={{ mr: 2 }} />
          Analyzing earthquake data...
        </div>
      ) : (
        <div className="dashboard-flex">
          {/* Time Series */}
          <div className="dashboard-item dashboard-item--timeseries">
            <CardHeader icon={IconTimeSeries} title="Time Series" desc="Magnitude over time" />
            <div className="dashboard-item-content">
              <Line data={timeSeriesChartData} options={chartOptions} />
            </div>
          </div>

          {/* Globe */}
          <div className="dashboard-item dashboard-item--globe">
            <CardHeader icon={IconGlobe} title="Live Globe" desc="Real-time epicenters" />
            <div className="dashboard-item-content globe-stage">
              <Globe earthquakes={earthquakes} />
            </div>
          </div>

          {/* Summary */}
          <div className="dashboard-item dashboard-item--summary">
            <Summary />
          </div>

          {/* ARIMA Predictions */}
          <div className="dashboard-item dashboard-item--arima">
            <CardHeader icon={IconForecast} title="ARIMA Predictions" desc="12-month forecast" />
            <div className="dashboard-item-content">
              {predictions.length > 0 ? (
                <Line data={predictionChartData} options={chartOptions} />
              ) : (
                <div className="chart-empty-state">
                  <IconTectonicPlates className="chart-empty-icon" />
                  <span>Need at least 12 events for a forecast</span>
                </div>
              )}
            </div>
          </div>

          {/* Magnitude Distribution */}
          <div className="dashboard-item dashboard-item--magdist">
            <CardHeader icon={IconDistribution} title="Magnitude Distribution" desc="Event counts by band" />
            <div className="dashboard-item-content">
              <Bar data={magDistData} options={chartOptions} />
            </div>
          </div>

          {/* Magnitude vs Depth */}
          <div className="dashboard-item dashboard-item--magdepth">
            <CardHeader icon={IconScatter} title="Magnitude vs Depth" desc="Depth correlation" />
            <div className="dashboard-item-content">
              <Scatter data={scatterPlotData} options={chartOptions} />
            </div>
          </div>

          {/* Magnitude by Region */}
          <div className="dashboard-item dashboard-item--magregion">
            <CardHeader icon={IconRegion} title="Magnitude by Region" desc="Northern vs Southern" />
            <div className="dashboard-item-content">
              <Bar data={boxPlotChartData} options={chartOptions} />
            </div>
          </div>

          {/* Correlation Matrix */}
          <div className="dashboard-item dashboard-item--corr">
            <CardHeader icon={IconGrid} title="Correlation Matrix" desc="Feature relationships" />
            <div className="dashboard-item-content correlation-content">
              <div
                className="matrix-grid"
                style={{ gridTemplateColumns: `auto repeat(${(correlationMatrix[0]?.length || 5) - 1}, 1fr)` }}
              >
                {correlationMatrix[0]?.map((header, i) => (
                  <div key={`h-${i}`} className={i === 0 ? 'matrix-tile matrix-corner' : 'matrix-tile matrix-header'}>
                    {header}
                  </div>
                ))}
                {correlationMatrix.slice(1).map((row, ri) =>
                  row.map((val, ci) => (
                    <div
                      key={`${ri}-${ci}`}
                      className={typeof val === 'number' ? 'matrix-tile matrix-value' : 'matrix-tile matrix-label'}
                      data-value-band={ci > 0 ? getCorrelationBand(val) : undefined}
                    >
                      {typeof val === 'number' ? val.toFixed(2) : val}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Earthquake Map */}
          <div className="dashboard-item dashboard-item--map">
            <CardHeader icon={IconMap} title="Earthquake Map" desc="Global epicenters" />
            <div className="dashboard-item-content map-content">
              <div className="map-inset">
                <MapContainer
                  center={[37.7749, -122.4194]}
                  zoom={3}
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
                  <Heatmap earthquakeData={earthquakes} />
                </MapContainer>
              </div>
            </div>
          </div>

          {/* Frequency by Time of Day */}
          <div className="dashboard-item dashboard-item--freq">
            <CardHeader icon={IconClock} title="Frequency by Time of Day" desc="Hourly activity (UTC)" />
            <div className="dashboard-item-content">
              <Bar data={todChartData} options={chartOptions} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard