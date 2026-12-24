"use client";

import dynamic from "next/dynamic";
import type { MapConfig } from "./schemas";

/**
 * Leaflet touches `window` at import time, so the actual map (map-inner) is
 * loaded client-side only; server-side this renders a placeholder of the
 * right height, so the layout doesn't jump.
 */
const MapInner = dynamic(() => import("./map-inner"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center rounded-lg border border-line bg-background text-sm text-muted">
      Loading map…
    </div>
  ),
});

/** A marker of the widget, or one a plugin fills: `links` are listed in the popup (the events at a place). */
export type MapMarker = MapConfig["markers"][number] & { links?: { label: string; href: string; detail?: string }[] };

export type MapIslandProps = Pick<MapConfig, "center" | "zoom" | "height"> & {
  markers: MapMarker[];
  /** The texts of the zoom buttons; absent = Leaflet's English. */
  labels?: { zoomIn: string; zoomOut: string };
  /** A click on the map hands its point here (a form that asks "where?"); the map then follows `center`. */
  onPick?: (point: { lat: number; lng: number }) => void;
};

export function MapIsland(props: MapIslandProps) {
  return (
    <div style={{ height: props.height }} className="[&>*]:h-full">
      <MapInner {...props} />
    </div>
  );
}
