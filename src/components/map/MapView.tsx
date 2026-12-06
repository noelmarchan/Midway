"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Participant } from "@/types";

export function MapView({ participants }: { participants: Participant[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapRef.current = new maplibregl.Map({
      container: containerRef.current,
      style: "https://demotiles.maplibre.org/style.json",
      center: [121.0244, 14.5547],
      zoom: 11,
      attributionControl: {},
    });
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const marker of markersRef.current) marker.remove();
    markersRef.current = [];

    const located = participants.filter(
      (participant): participant is Participant & { latitude: number; longitude: number } =>
        participant.latitude !== null && participant.longitude !== null,
    );

    for (const participant of located) {
      const element = document.createElement("button");
      element.type = "button";
      element.className = "live-map-pin";
      element.style.setProperty("--participant-color", participant.color);
      element.setAttribute("aria-label", `${participant.first_name}, ${participant.status === "location_shared" ? "location shared" : "waiting"}`);
      element.textContent = participant.first_name.slice(0, 2).toUpperCase();

      const marker = new maplibregl.Marker({ element, anchor: "center" })
        .setLngLat([participant.longitude, participant.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }

    if (located.length > 1) {
      const bounds = located.reduce(
        (result, participant) => result.extend([participant.longitude, participant.latitude]),
        new maplibregl.LngLatBounds(
          [located[0].longitude, located[0].latitude],
          [located[0].longitude, located[0].latitude],
        ),
      );
      map.fitBounds(bounds, { padding: 72, maxZoom: 14, duration: 500 });
    } else if (located.length === 1) {
      map.easeTo({
        center: [located[0].longitude, located[0].latitude],
        zoom: 13,
        duration: 500,
      });
    }

    return () => {
      for (const marker of markersRef.current) marker.remove();
      markersRef.current = [];
    };
  }, [participants]);

  useEffect(() => () => {
    mapRef.current?.remove();
    mapRef.current = null;
  }, []);

  return <div ref={containerRef} className="maplibre-live-map" aria-label="Live room map" />;
}
