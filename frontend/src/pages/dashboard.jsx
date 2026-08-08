import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Line, Bar, Scatter } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js'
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
import { CircularProgress } from '@mui/material'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend)

/* ===== Chart Theme Helper ===== */
const chartColors = {
  rust: { border: '#b75a2f', bg: 'rgba(183, 90, 47, 0.22)' },
  ochre: { border: '#c8891a', bg: 'rgba(200, 137, 26, 0.22)' },
  amber: { border: '#e0a531', bg: 'rgba(224, 165, 49, 0.22)' },
  magma: { border: '#c44921', bg: 'rgba(196, 73, 33, 0.22)' },
  lava: { border: '#ef6a34', bg: 'rgba(239, 106, 52, 0.22)' },
  clay: { border: '#b47556', bg: 'rgba(180, 117, 86, 0.22)' },
  slate: { border: '#4f5c63', bg: 'rgba(79, 92, 99, 0.22)' },
}

const buildChartOptions = (theme) => ({
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        font: { family: 'Manrope', size: 11 },
        usePointStyle: true,
        padding: 16,
        color: theme === 'dark' ? '#f5e7d8' : '#6c4b39',
      },
    },
  },
  scales: {
    x: {
      grid: { color: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(79,40,15,0.08)' },
      ticks: { font: { family: 'Manrope', size: 10 }, color: theme === 'dark' ? '#d6b8a1' : '#6c4b39' },
    },
    y: {
      grid: { color: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(79,40,15,0.08)' },
      ticks: { font: { family: 'Manrope', size: 10 }, color: theme === 'dark' ? '#d6b8a1' : '#6c4b39' },
    },
  },
})

const getCorrelationCellStyle = (value) => {
  if (typeof value !== 'number') return {}

  const magnitude = Math.min(1, Math.abs(value))
  const alpha = 0.12 + magnitude * 0.38
  return {
    backgroundColor: value >= 0 ? `rgba(224, 165, 49, ${alpha})` : `rgba(196, 73, 33, ${alpha})`,
    color: magnitude > 0.45 ? '#fff7ef' : 'var(--text-primary)',
    fontVariantNumeric: 'tabular-nums',
    boxShadow: `inset 0 0 0 1px rgba(255, 255, 255, ${0.04 + magnitude * 0.1})`,
  }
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

/* ===== Heatmap Component ===== */
function Heatmap({ earthquakeData }) {
  const map = useMap()

  useEffect(() => {
    const bounds = []
    const markers = earthquakeData.map((eq) => {
      const [longitude, latitude] = eq.geometry.coordinates
      const magnitude = eq.properties.mag
      bounds.push([latitude, longitude])

      return L.circleMarker([latitude, longitude], {
        radius: Math.max(4, magnitude * 2.4),
        color: '#ffb29c',
        fillColor: '#c44921',
        fillOpacity: 0.42,
        weight: 1,
      }).bindPopup(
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
  const [scatterData, setScatterData] = useState({})
  const [correlationMatrix, setCorrelationMatrix] = useState([])
  const [timeOfDayData, setTimeOfDayData] = useState({})
  const [boxPlotData, setBoxPlotData] = useState({})

  /* Run ARIMA prediction */
  useEffect(() => {
    const runPredictions = () => {
      try {
        const magnitudes = earthquakes.map((eq) => eq.properties.mag)
        const arima = new Arima({ p: 2, d: 1, q: 2, verbose: false }).train(magnitudes)
        const [predictedData, ci] = arima.predict(12)
        const timeSeries = earthquakes.map((eq) => ({
          date: new Date(eq.properties.time).toISOString().split('T')[0],
          magnitude: eq.properties.mag,
        }))
        setTimeSeriesData(timeSeries)
        setPredictions(predictedData)
        setConfidenceIntervals(ci)
      } catch (error) {
        console.error('ARIMA prediction error:', error.message)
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
    datasets: [{ label: 'Magnitude', data: timeSeriesData.map((e) => e.magnitude), borderColor: chartColors.rust.border, backgroundColor: chartColors.rust.bg, fill: true, tension: 0.3, pointRadius: 2 }],
  }

  const predictionChartData = {
    labels: predictions.map((_, i) => `Month ${i + 1}`),
    datasets: [
      { label: 'Predicted', data: predictions, borderColor: chartColors.magma.border, backgroundColor: chartColors.magma.bg, fill: true, tension: 0.3, pointRadius: 3 },
      { label: 'Std. Error', data: confidenceIntervals, borderColor: chartColors.ochre.border, backgroundColor: chartColors.ochre.bg, fill: true, tension: 0.3, pointRadius: 2 },
    ],
  }

  const magDistData = {
    labels: Object.keys(magnitudeDistribution),
    datasets: [{ label: 'Count', data: Object.values(magnitudeDistribution), backgroundColor: [chartColors.slate.bg, chartColors.clay.bg, chartColors.ochre.bg, chartColors.magma.bg, chartColors.lava.bg], borderColor: [chartColors.slate.border, chartColors.clay.border, chartColors.ochre.border, chartColors.magma.border, chartColors.lava.border], borderWidth: 1, borderRadius: 8 }],
  }

  const scatterPlotData = {
    datasets: [{ label: 'Mag vs Depth', data: scatterData, backgroundColor: chartColors.lava.bg, borderColor: chartColors.lava.border, pointRadius: 4 }],
  }

  const todChartData = {
    labels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
    datasets: [{ label: 'Count', data: timeOfDayData, backgroundColor: chartColors.amber.bg, borderColor: chartColors.amber.border, borderWidth: 1, borderRadius: 8 }],
  }

  const boxPlotChartData = {
    labels: Object.keys(boxPlotData),
    datasets: Object.keys(boxPlotData).map((region, i) => ({
      label: region,
      data: boxPlotData[region],
      backgroundColor: i === 0 ? chartColors.rust.bg : chartColors.ochre.bg,
      borderColor: i === 0 ? chartColors.rust.border : chartColors.ochre.border,
      borderWidth: 1,
      borderRadius: 8,
    })),
  }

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
          {/* 1 - Time Series */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">Time Series</h2>
            <div className="dashboard-item-content">
              <Line data={timeSeriesChartData} options={chartOptions} />
            </div>
          </div>

          {/* 2 - Summary */}
          <div className="dashboard-item">
            <Summary />
          </div>

          {/* 3 - ARIMA Predictions */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">ARIMA Predictions</h2>
            <div className="dashboard-item-content">
              <Line data={predictionChartData} options={chartOptions} />
            </div>
          </div>

          {/* 4 - Magnitude Distribution */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">Magnitude Distribution</h2>
            <div className="dashboard-item-content">
              <Bar data={magDistData} options={chartOptions} />
            </div>
          </div>

          {/* 5 - Magnitude vs Depth */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">Magnitude vs Depth</h2>
            <div className="dashboard-item-content">
              <Scatter data={scatterPlotData} options={chartOptions} />
            </div>
          </div>

          {/* 6 - Correlation Matrix */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">Correlation Matrix</h2>
            <div className="dashboard-item-content">
              <table className="correlation-matrix">
                <thead>
                  <tr>
                    {correlationMatrix[0]?.map((header, i) => (
                      <th key={i}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {correlationMatrix.slice(1).map((row, ri) => (
                    <tr key={ri}>
                      {row.map((val, ci) => (
                        <td
                          key={ci}
                          className={typeof val === 'number' ? `matrix-cell-number ${val >= 0 ? 'matrix-cell-positive' : 'matrix-cell-negative'}` : 'matrix-cell-label'}
                          style={typeof val === 'number' && ci > 0 ? getCorrelationCellStyle(val) : { fontWeight: 600 }}
                        >
                          {typeof val === 'number' ? val.toFixed(2) : val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 7 - Earthquake Map */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">Earthquake Map</h2>
            <div className="dashboard-item-content">
              <MapContainer
                center={[37.7749, -122.4194]}
                zoom={3}
                minZoom={2}
                maxBounds={[[-85, -180], [85, 180]]}
                maxBoundsViscosity={1.0}
                worldCopyJump={false}
                style={{ height: '320px', width: '100%' }}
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

          {/* 8 - Frequency by Time of Day */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">Frequency by Time of Day</h2>
            <div className="dashboard-item-content">
              <Bar data={todChartData} options={chartOptions} />
            </div>
          </div>

          {/* 9 - Magnitude by Region */}
          <div className="dashboard-item">
            <h2 className="dashboard-item-title">Magnitude by Region</h2>
            <div className="dashboard-item-content">
              <Bar data={boxPlotChartData} options={chartOptions} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard