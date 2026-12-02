import React from "react";
import { useLocation } from "react-router-dom";
import "../styles/Summary.css";
import { IconMap } from "./icons";

const formatDegrees = (value) => {
  if (value === undefined || value === null || value === "") return "—";

  const num = Number(value);
  return Number.isNaN(num) ? "—" : `${num.toFixed(2)}°`;
};

const CardHeader = (props) => {
  const Icon = props.icon
  return (
    <div className="dashboard-item-header">
      <div className="dashboard-item-heading">
        <Icon className="dashboard-item-icon" />
        <div>
          <span className="dashboard-item-name">{props.title}</span>
          <span className="dashboard-item-desc">{props.desc}</span>
        </div>
      </div>
      <div className="dashboard-item-divider" />
    </div>
  )
}
function Summary() {
  const { state = {} } = useLocation();

  const {
    latitude,
    longitude,
    maxRadius,
    minMagnitude,
    earthquakes = [],
  } = state;

  return (
    <div className="summary-box">
      <div className="summary-title">
        <CardHeader icon={IconMap} title="Search Parameters" desc="Active earthquake filters"/>
      </div>

      <div className="summary-grid">

        <div className="summary-tile">
          <span className="summary-label">Latitude</span>
          <span className="summary-value">
            {formatDegrees(latitude)}
          </span>
        </div>

        <div className="summary-tile">
          <span className="summary-label">Longitude</span>
          <span className="summary-value">
            {formatDegrees(longitude)}
          </span>
        </div>

        <div className="summary-tile">
          <span className="summary-label">Radius</span>
          <span className="summary-value">
            {maxRadius ? `${maxRadius} km` : "—"}
          </span>
        </div>

        <div className="summary-tile">
          <span className="summary-label">Min Mag</span>
          <span className="summary-value">
            {minMagnitude ?? "—"}
          </span>
        </div>

      </div>

      <div className="summary-footer">
        <span>Events</span>
        <strong>{earthquakes.length}</strong>
      </div>
    </div>
  );
}

export default Summary;