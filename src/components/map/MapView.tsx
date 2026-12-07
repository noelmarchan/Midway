"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Participant, SpotResult } from "@/types";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/bright";

maplibregl.setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

type SearchProjection = {
  width: number;
  height: number;
  midpoint: { x: number; y: number };
  networkPaths: string[];
  nodes: Array<{
    id: string;
    x: number;
    y: number;
    isFocus: boolean;
    delaySeconds: number;
  }>;
  lines: Array<{
    id: string;
    path: string;
    isFocus: boolean;
    delaySeconds: number;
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
      style: MAP_STYLE,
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
      const styleLayers = map.getStyle().layers ?? [];
      const roadLayerIds = styleLayers
        .filter((layer) => layer.type === "line" && /road|street|highway|transport/i.test(layer.id))
        .map((layer) => layer.id);
      const roadFeatures = roadLayerIds.length > 0
        ? map.queryRenderedFeatures(
            [[0, 0], [mapContainer.clientWidth, mapContainer.clientHeight]],
            { layers: roadLayerIds },
          )
        : [];
      const coordinateChains: number[][][] = roadFeatures.flatMap((feature) => {
        if (feature.geometry.type === "LineString") return [feature.geometry.coordinates as number[][]];
        if (feature.geometry.type === "MultiLineString") return feature.geometry.coordinates as number[][][];
        return [];
      });
      const roadChains = coordinateChains.map((coordinates) => coordinates
        .filter((coordinate) => Number.isFinite(coordinate[0]) && Number.isFinite(coordinate[1]))
        .map((coordinate) => ({
          key: `${coordinate[0].toFixed(5)},${coordinate[1].toFixed(5)}`,
          point: map.project([coordinate[0], coordinate[1]]),
        }))
        .filter((point, index, points) => index === 0 || point.key !== points[index - 1].key))
        .filter((chain) => chain.length > 1);

      const graph = new Map<string, Set<string>>();
      const roadPoints = new Map<string, maplibregl.Point>();
      for (const chain of roadChains) {
        for (let index = 0; index < chain.length; index += 1) {
          const point = chain[index];
          roadPoints.set(point.key, point.point);
          if (index === 0) continue;
          const previous = chain[index - 1];
          graph.set(point.key, graph.get(point.key) ?? new Set());
          graph.set(previous.key, graph.get(previous.key) ?? new Set());
          graph.get(point.key)?.add(previous.key);
          graph.get(previous.key)?.add(point.key);
        }
      }
      const nearestRoadPoint = (point: maplibregl.Point) => {
        let nearestKey: string | null = null;
        let nearestDistance = Number.POSITIVE_INFINITY;
        for (const [key, roadPoint] of roadPoints) {
          const distance = point.dist(roadPoint);
          if (distance < nearestDistance) {
            nearestKey = key;
            nearestDistance = distance;
          }
        }
        return nearestKey;
      };
      const findRoadRoute = (startKey: string, endKey: string) => {
        const queue = [startKey];
        const previous = new Map<string, string | null>([[startKey, null]]);
        for (let cursor = 0; cursor < queue.length && !previous.has(endKey); cursor += 1) {
          const current = queue[cursor];
          for (const neighbor of graph.get(current) ?? []) {
            if (previous.has(neighbor)) continue;
            previous.set(neighbor, current);
            queue.push(neighbor);
          }
        }
        if (!previous.has(endKey)) return [];
        const route: string[] = [];
        for (let key: string | null = endKey; key; key = previous.get(key) ?? null) route.push(key);
        return route.reverse();
      };
      const networkPaths = roadChains
        .slice(0, 220)
        .map((chain) => chain.map((point, index) => `${index === 0 ? "M" : "L"} ${point.point.x} ${point.point.y}`).join(" "));
      const lines: SearchProjection["lines"] = [];
      const nodes: SearchProjection["nodes"] = [];
      const destinationKey = nearestRoadPoint(projectedMidpoint);
      located.forEach((participant, participantIndex) => {
        const start = map.project([participant.longitude, participant.latitude]);
        if (!destinationKey) return;
        const startKey = nearestRoadPoint(start);
        if (!startKey) return;
        const route = findRoadRoute(startKey, destinationKey);
        if (route.length < 2) return;
        const isFocus = participantIndex === 0;
        const pinSequenceDuration = located.length * 0.28;
        const delaySeconds = pinSequenceDuration + participantIndex * 0.16 + 0.2;
        const routePoints = route.map((key) => roadPoints.get(key)).filter((point): point is maplibregl.Point => Boolean(point));
        const pathPoints = [start, ...routePoints, projectedMidpoint];
        const path = pathPoints.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
        lines.push({ id: participant.id, path, isFocus, delaySeconds });
        routePoints.slice(1, -1).forEach((point, pointIndex) => {
          nodes.push({
            id: `${participant.id}-junction-${pointIndex}`,
            x: point.x,
            y: point.y,
            isFocus,
            delaySeconds: delaySeconds + pointIndex * 0.12,
          });
        });
      });

      setSearchProjection({
        width: mapContainer.clientWidth,
        height: mapContainer.clientHeight,
        midpoint: { x: projectedMidpoint.x, y: projectedMidpoint.y },
        networkPaths,
        nodes,
        lines,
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
    participantMarkersRef.current.forEach((marker, index) => {
      const element = marker.getElement();
      element.classList.toggle("search-origin-pin", isSearching);
      if (isSearching) {
        element.style.setProperty("--search-origin-delay", `${index * 0.28}s`);
      } else {
        element.style.removeProperty("--search-origin-delay");
      }
    });
  }, [isSearching, participants]);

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
                    className={`search-route-beam${line.isFocus ? " search-route-focus" : ""}`}
                    d={line.path}
                    pathLength="100"
                    style={{ animationDelay: `${line.delaySeconds}s` }}
                  />
                </g>
              ))}
              {searchProjection.nodes.map((node) => (
                <circle
                  key={node.id}
                  className={`search-route-node${node.isFocus ? " search-route-node-focus" : ""}`}
                  cx={node.x}
                  cy={node.y}
                  r={node.isFocus ? 3.5 : 2.5}
                  style={{ animationDelay: `${node.delaySeconds}s` }}
                />
              ))}
              {searchProjection.lines.map((line, index) => (
                <circle
                  key={`tracer-${line.id}`}
                  className={`search-route-particle${line.isFocus ? " search-route-particle-focus" : ""}`}
                  r={line.isFocus ? 7 : 4}
                >
                  <animateMotion
                    dur={`${8 + (index % 4) * 0.75}s`}
                    repeatCount="indefinite"
                    path={line.path}
                    begin={`${line.delaySeconds}s`}
                  />
                </circle>
              ))}
              <circle className="search-midpoint-core" cx={searchProjection.midpoint.x} cy={searchProjection.midpoint.y} r="5" />
            </svg>
          )}
          <div className="search-map-label">
            <small><i /> MIDWAY ROUTE ANALYSIS</small>
            <strong>Finding the fairest spots</strong>
            <span>Illustrative paths - comparing estimated drive times</span>
            <div className="search-hud-progress" aria-hidden="true"><i /></div>
          </div>
        </div>
      )}
    </div>
  );
}
