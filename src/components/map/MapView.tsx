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
  networkPaths: string[];
  lines: Array<{
    id: string;
    path: string;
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
      const networkWidth = Math.min(mapContainer.clientWidth * 0.86, 760);
      const networkHeight = Math.min(mapContainer.clientHeight * 0.72, 520);
      const spacingX = networkWidth / 8;
      const spacingY = networkHeight / 8;
      const networkPaths: string[] = [];
      for (let row = -4; row <= 4; row += 1) {
        const y = projectedMidpoint.y + row * spacingY;
        const x = projectedMidpoint.x - networkWidth / 2;
        let path = `M ${x} ${y}`;
        for (let column = 1; column <= 8; column += 1) {
          const bend = ((row + column) % 2 === 0 ? -1 : 1) * Math.min(10, spacingY * 0.16);
          path += ` L ${x + column * spacingX} ${y + bend}`;
        }
        networkPaths.push(path);
      }
      for (let column = -4; column <= 4; column += 1) {
        const x = projectedMidpoint.x + column * spacingX;
        const y = projectedMidpoint.y - networkHeight / 2;
        let path = `M ${x} ${y}`;
        for (let row = 1; row <= 8; row += 1) {
          const bend = ((row + column) % 2 === 0 ? -1 : 1) * Math.min(10, spacingX * 0.1);
          path += ` L ${x + bend} ${y + row * spacingY}`;
        }
        networkPaths.push(path);
      }

      setSearchProjection({
        width: mapContainer.clientWidth,
        height: mapContainer.clientHeight,
        midpoint: { x: projectedMidpoint.x, y: projectedMidpoint.y },
        networkPaths,
        lines: located.map((participant, index) => {
          const start = map.project([participant.longitude, participant.latitude]);
          const end = projectedMidpoint;
          const deltaX = end.x - start.x;
          const deltaY = end.y - start.y;
          const length = Math.max(1, Math.hypot(deltaX, deltaY));
          const bend = Math.min(52, length * 0.12) * (index % 2 === 0 ? 1 : -1);
          const normalX = -deltaY / length;
          const normalY = deltaX / length;
          const firstBendX = start.x + deltaX * 0.36 + normalX * bend;
          const firstBendY = start.y + deltaY * 0.36 + normalY * bend;
          const secondBendX = start.x + deltaX * 0.72 - normalX * bend * 0.45;
          const secondBendY = start.y + deltaY * 0.72 - normalY * bend * 0.45;
          return {
            id: participant.id,
            path: `M ${start.x} ${start.y} L ${firstBendX} ${firstBendY} L ${secondBendX} ${secondBendY} L ${end.x} ${end.y}`,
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
    <div className={`map-shell${isSearching ? " is-searching" : ""}`}>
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
              {searchProjection.networkPaths.map((path, index) => (
                <path
                  key={`network-${index}`}
                  className="search-network-road"
                  d={path}
                  style={{ animationDelay: `${index * 70}ms` }}
                />
              ))}
              {searchProjection.lines.map((line, index) => (
                <g key={line.id}>
                  <path
                    id={`search-route-path-${index}`}
                    className={`search-route-beam${index === 0 ? " search-route-focus" : ""}`}
                    d={line.path}
                    pathLength="100"
                    style={{ animationDelay: `${index * 180}ms` }}
                  />
                  <circle className={`search-route-particle${index === 0 ? " search-route-particle-focus" : ""}`} r={index === 0 ? 7 : 5}>
                    <animateMotion dur={`${2.1 + index * 0.16}s`} repeatCount="indefinite" path={line.path} begin={`${index * 0.2}s`} />
                  </circle>
                </g>
              ))}
              <circle className="search-midpoint-core" cx={searchProjection.midpoint.x} cy={searchProjection.midpoint.y} r="5" />
            </svg>
          )}
          <div className="search-map-label">
            <small><i /> MIDWAY ROUTE ANALYSIS</small>
            <strong>Finding the fairest spots</strong>
            <span>Illustration only · comparing estimated drive times</span>
            <div className="search-hud-progress" aria-hidden="true"><i /></div>
          </div>
        </div>
      )}
    </div>
  );
}
