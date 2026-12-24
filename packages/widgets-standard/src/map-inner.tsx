"use client";

import "leaflet/dist/leaflet.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents, ZoomControl } from "react-leaflet";
import type { MapIslandProps } from "./map-island";

/**
 * The actual Leaflet map (client-only; loaded via next/dynamic ssr:false).
 * CircleMarkers instead of icon markers: pure SVG, so no marker-image asset
 * headaches under the bundler, and they take the accent colour.
 */
/** For a map that asks for a point: a click reports it, and the view follows the centre it is given. */
function Picker({ center, zoom, onPick }: Pick<MapIslandProps, "center" | "zoom"> & { onPick: NonNullable<MapIslandProps["onPick"]> }) {
  const map = useMap();
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  useEffect(() => {
    if (center) map.setView([center.lat, center.lng], Math.max(map.getZoom(), zoom ?? 13));
  }, [map, center?.lat, center?.lng, zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function MapInner({ center, zoom, markers, labels, onPick }: MapIslandProps) {
  const fallback = center ?? markers[0] ?? { lat: 52.37, lng: 4.9 }; // A'dam
  const bounds =
    markers.length > 1 && !onPick
      ? ([
          [Math.min(...markers.map((m) => m.lat)), Math.min(...markers.map((m) => m.lng))],
          [Math.max(...markers.map((m) => m.lat)), Math.max(...markers.map((m) => m.lng))],
        ] as [[number, number], [number, number]])
      : undefined;

  return (
    <MapContainer
      {...(bounds
        ? { bounds, boundsOptions: { padding: [30, 30] } }
        : { center: [fallback.lat, fallback.lng] as [number, number], zoom })}
      scrollWheelZoom={false}
      zoomControl={!labels}
      className="z-0 h-full w-full rounded-lg border border-line"
    >
      {labels && <ZoomControl zoomInTitle={labels.zoomIn} zoomOutTitle={labels.zoomOut} />}
      {onPick && <Picker center={center} zoom={zoom} onPick={onPick} />}
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {markers.map((m, i) => (
        <CircleMarker
          key={i}
          center={[m.lat, m.lng]}
          radius={9}
          // Leaflet writes these as SVG attributes, which can't resolve CSS
          // vars — so these literals mirror --accent/--accent-strong.
          pathOptions={{ color: "#2ab5a8", fillColor: "#4fd1c5", fillOpacity: 0.8, weight: 2 }}
        >
          {(m.label || m.markdown || m.links?.length) && (
            <Popup>
              {m.label && <strong className="mb-1 block">{m.label}</strong>}
              {m.markdown && (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.markdown}</ReactMarkdown>
              )}
              {m.links?.map((l) => (
                <span key={l.href} className="mt-1 block">
                  <a href={l.href}>{l.label}</a>
                  {l.detail && <span className="block">{l.detail}</span>}
                </span>
              ))}
            </Popup>
          )}
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
