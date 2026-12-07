"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Participant, SpotResult } from "@/types";

maplibregl.setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

type SearchProjection = {
  width: number;
  height: number;
  midpoint: { x: number; y: number };
  lines: Array<{
    id: string;
    color: string;
    start: { x: number; y: number };
    end: { x: number; y: number };
  }>;
};

export function MapView({
  participants,
  spots = [],
  selectedSpotId,
  onSpotSelect,
  isSearching = false,
}: {
  participants: Participant[];
  spots?: SpotResult[];
  selectedSpotId?: string;
  onSpotSelect?: (spotId: string) => void;
  isSearching?: boolean;
}) {
  const [searchProjection, setSearchProjection] = useState<SearchProjection | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const participantMarkersRef = useRef<maplibregl.Marker[]>([]);
  const spotMarkersRef = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapRef.current = new maplibregl.Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/bright",
      center: [121.0244, 14.5547],
      zoom: 11,
      attributionControl: {},
    });
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isSearching) return;

    const located = participants.filter(
      (participant): participant is Participant & { latitude: number; longitude: number } =>
        participant.latitude !== null && participant.longitude !== null,
    );
    if (located.length === 0) return;

    const midpoint = [
      located.reduce((sum, participant) => sum + participant.longitude, 0) / located.length,
      located.reduce((sum, participant) => sum + participant.latitude, 0) / located.length,
    ] as [number, number];

    const updateProjection = () => {
      const mapContainer = map.getContainer();
      const projectedMidpoint = map.project(midpoint);
      setSearchProjection({
        width: mapContainer.clientWidth,
        height: mapContainer.clientHeight,
        midpoint: { x: projectedMidpoint.x, y: projectedMidpoint.y },
        lines: located.map((participant) => {
          const projectedParticipant = map.project([participant.longitude, participant.latitude]);
          return {
            id: participant.id,
            color: participant.color,
            start: { x: projectedParticipant.x, y: projectedParticipant.y },
            end: { x: projectedMidpoint.x, y: projectedMidpoint.y },
          };
        }),
      });
    };

    let initialFrame = 0;
    if (map.loaded()) initialFrame = requestAnimationFrame(updateProjection);
    else map.once("load", updateProjection);
    map.on("move", updateProjection);
    map.on("resize", updateProjection);

    return () => {
      cancelAnimationFrame(initialFrame);
      map.off("load", updateProjection);
      map.off("move", updateProjection);
      map.off("resize", updateProjection);
    };
  }, [isSearching, participants]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const marker of participantMarkersRef.current) marker.remove();
    participantMarkersRef.current = [];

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
      participantMarkersRef.current.push(marker);
    }

    return () => {
      for (const marker of participantMarkersRef.current) marker.remove();
      participantMarkersRef.current = [];
    };
  }, [participants]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const marker of spotMarkersRef.current) marker.remove();
    spotMarkersRef.current = [];

    const locatedSpots = spots.filter(
      (spot): spot is SpotResult & { latitude: number; longitude: number } =>
        spot.latitude !== null && spot.longitude !== null,
    );

    for (const spot of locatedSpots) {
      const element = document.createElement("button");
      element.type = "button";
      element.className = "spot-map-marker";
      element.dataset.spotId = spot.id;
      element.setAttribute("aria-label", `Show spot ${spot.rank}: ${spot.name} on map`);
      element.setAttribute("aria-pressed", "false");
      element.textContent = String(spot.rank);
      element.addEventListener("click", () => onSpotSelect?.(spot.id));

      const marker = new maplibregl.Marker({ element, anchor: "center" })
        .setLngLat([spot.longitude, spot.latitude])
        .addTo(map);
      spotMarkersRef.current.push(marker);
    }

    const coordinates = [
      ...participants
        .filter((participant) => participant.latitude !== null && participant.longitude !== null)
        .map((participant) => [participant.longitude as number, participant.latitude as number] as [number, number]),
      ...locatedSpots.map((spot) => [spot.longitude, spot.latitude] as [number, number]),
    ];

    if (coordinates.length > 1) {
      const bounds = coordinates.reduce(
        (result, coordinate) => result.extend(coordinate),
        new maplibregl.LngLatBounds(coordinates[0], coordinates[0]),
      );
      map.fitBounds(bounds, { padding: 72, maxZoom: 14, duration: 500 });
    } else if (coordinates.length === 1) {
      map.easeTo({ center: coordinates[0], zoom: 13, duration: 500 });
    }

    return () => {
      for (const marker of spotMarkersRef.current) marker.remove();
      spotMarkersRef.current = [];
    };
  }, [participants, spots, onSpotSelect]);

  useEffect(() => {
    const markers = containerRef.current?.querySelectorAll<HTMLButtonElement>("button[data-spot-id]");
    markers?.forEach((marker) => {
      marker.setAttribute("aria-pressed", String(marker.dataset.spotId === selectedSpotId));
    });
  }, [participants, selectedSpotId, spots]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const drawConnectors = () => {
      if (!map.getSource("selected-spot-connectors")) {
        map.addSource("selected-spot-connectors", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        map.addLayer({
          id: "selected-spot-connectors-line",
          type: "line",
          source: "selected-spot-connectors",
          paint: {
            "line-color": ["get", "color"],
            "line-width": 3,
            "line-opacity": 0.8,
            "line-dasharray": [2, 2],
          },
        });
      }

      const selectedSpot = spots.find((spot) => spot.id === selectedSpotId);
      const features = selectedSpot?.latitude !== null && selectedSpot?.latitude !== undefined
        && selectedSpot.longitude !== null && selectedSpot.longitude !== undefined
        ? participants
            .filter((participant) => participant.latitude !== null && participant.longitude !== null)
            .map((participant) => ({
              type: "Feature" as const,
              properties: { color: participant.color },
              geometry: {
                type: "LineString" as const,
                coordinates: [
                  [participant.longitude as number, participant.latitude as number],
                  [selectedSpot.longitude as number, selectedSpot.latitude as number],
                ],
              },
            }))
        : [];

      (map.getSource("selected-spot-connectors") as maplibregl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features,
      });
    };

    if (map.isStyleLoaded()) drawConnectors();
    else map.once("load", drawConnectors);

    return () => {
      map.off("load", drawConnectors);
    };
  }, [participants, selectedSpotId, spots]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const drawSearchLines = () => {
      if (!map.getSource("search-midpoint-lines")) {
        map.addSource("search-midpoint-lines", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        map.addLayer({
          id: "search-midpoint-lines-layer",
          type: "line",
          source: "search-midpoint-lines",
          paint: {
            "line-color": ["get", "color"],
            "line-width": 2,
            "line-opacity": 0.65,
            "line-blur": 1,
          },
        });
      }

      const located = participants.filter(
        (participant): participant is Participant & { latitude: number; longitude: number } =>
          participant.latitude !== null && participant.longitude !== null,
      );
      const midpoint = located.length > 0
        ? [
            located.reduce((sum, participant) => sum + participant.longitude, 0) / located.length,
            located.reduce((sum, participant) => sum + participant.latitude, 0) / located.length,
          ]
        : null;
      const features = isSearching && midpoint
        ? located.map((participant) => ({
            type: "Feature" as const,
            properties: { color: participant.color },
            geometry: {
              type: "LineString" as const,
              coordinates: [[participant.longitude, participant.latitude], midpoint],
            },
          }))
        : [];

      (map.getSource("search-midpoint-lines") as maplibregl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features,
      });
    };

    if (map.isStyleLoaded()) drawSearchLines();
    else map.once("load", drawSearchLines);

    return () => {
      map.off("load", drawSearchLines);
    };
  }, [isSearching, participants]);

  useEffect(() => () => {
    mapRef.current?.remove();
    mapRef.current = null;
    participantMarkersRef.current = [];
    spotMarkersRef.current = [];
  }, []);

  return (
    <div className="map-shell">
      <div ref={containerRef} className="maplibre-live-map" role="region" aria-label="Room map with participant locations and ranked meet-up spots" />
      {isSearching && (
        <div className="search-map-overlay" role="status" aria-label="Finding the fairest spots">
          {searchProjection && (
            <svg
              className="search-route-flow"
              aria-hidden="true"
              viewBox={`0 0 ${searchProjection.width} ${searchProjection.height}`}
              preserveAspectRatio="none"
            >
              {searchProjection.lines.map((line, index) => (
                <line
                  key={line.id}
                  className="search-route-beam"
                  x1={line.start.x}
                  y1={line.start.y}
                  x2={line.end.x}
                  y2={line.end.y}
                  pathLength="100"
                  stroke={line.color}
                  style={{ animationDelay: `${index * 180}ms` }}
                />
              ))}
              <circle className="search-midpoint-ring" cx={searchProjection.midpoint.x} cy={searchProjection.midpoint.y} r="16" />
              <circle className="search-midpoint-core" cx={searchProjection.midpoint.x} cy={searchProjection.midpoint.y} r="5" />
            </svg>
          )}
          <div className="search-radar" aria-hidden="true"><span /></div>
          <div className="search-map-label">
            <strong>Finding the fairest spots</strong>
            <span>Searching places and comparing estimated drive times</span>
          </div>
        </div>
      )}
    </div>
  );
}
