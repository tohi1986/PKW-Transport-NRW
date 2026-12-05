"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useLocale, useTranslations } from "next-intl";
import { ESSEN_LOCATION } from "@/config/map";

import { Map, Marker, setWorkerUrl, type MapEventType } from "maplibre-gl";

import "maplibre-gl/dist/maplibre-gl.css";

import { createVehiclePin } from "./createVehiclePin";
import { createUserPin } from "./createUserPin";
import { setupMapLongPress } from "./mapLongPress";
import { setupMapAttribution } from "./mapAttribution";
import LocationPanel from "./LocationPanel";
import { readMapState, saveMapState } from "./mapState";
import { useVehicleTracking } from "./VehicleTrackingProvider";

setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

export default function ServiceMap() {
  const t = useTranslations("Map");
  const locale = useLocale();
  const tracking = useVehicleTracking();

  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);
  const vehicleMarkerRef = useRef<Marker | null>(null);
  const userHasInteracted = useRef(false);
  const didAutoCenter = useRef(false);

  const [addressOpen, setAddressOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);

  const [addressError, setAddressError] = useState("");
  const [gpsError, setGpsError] = useState(false);

  const placeUserMarker = useCallback((lng: number, lat: number) => {
    const map = mapRef.current;

    if (!map) return;

    userHasInteracted.current = true;
    userMarkerRef.current?.remove();

    userMarkerRef.current = new Marker({
      element: createUserPin(),
      anchor: "bottom",
    })
      .setLngLat([lng, lat])
      .addTo(map);
    saveMapState(map, userMarkerRef.current);

    map.flyTo({
      center: [lng, lat],
      zoom: 14,
      essential: true,
    });

    setGpsError(false);
    setAddressError("");
    setAddressOpen(false);
  }, []);

  useEffect(() => {
    if (!mapContainer.current) return;

    const savedState = readMapState();

    const map = new Map({
      container: mapContainer.current,
      center: savedState?.center ?? ESSEN_LOCATION,
      zoom: savedState?.zoom ?? 13,
      minZoom: 8,
      maxZoom: 18,
      style: "/map-style.json",
      attributionControl: false,
    });

    mapRef.current = map;
    userHasInteracted.current = Boolean(savedState?.userPin);
    didAutoCenter.current = false;

    // Restore the selected location after navigation or a reload.
    if (savedState?.userPin) {
      userMarkerRef.current = new Marker({
        element: createUserPin(),
        anchor: "bottom",
      })
        .setLngLat(savedState.userPin)
        .addTo(map);
    }

    function handleMapMoveEnd(event: MapEventType["moveend"] & { vehicleTrackingMove?: boolean }) {
      if (!event.vehicleTrackingMove) saveMapState(map, userMarkerRef.current);
    }

    function handleMapInteraction() {
      userHasInteracted.current = true;
    }

    map.on("moveend", handleMapMoveEnd);
    map.on("dragstart", handleMapInteraction);
    map.getCanvas().addEventListener("pointerdown", handleMapInteraction);
    map.getCanvas().addEventListener("wheel", handleMapInteraction, { passive: true });

    const cleanupAttribution = setupMapAttribution(map);

    const cleanupLongPress = setupMapLongPress(map, placeUserMarker);

    return () => {
      map.off("moveend", handleMapMoveEnd);
      map.off("dragstart", handleMapInteraction);
      map.getCanvas().removeEventListener("pointerdown", handleMapInteraction);
      map.getCanvas().removeEventListener("wheel", handleMapInteraction);
      cleanupLongPress();
      cleanupAttribution();

      userMarkerRef.current?.remove();
      vehicleMarkerRef.current?.remove();
      userMarkerRef.current = null;
      vehicleMarkerRef.current = null;
      mapRef.current = null;

      map.remove();
    };
  }, [placeUserMarker]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tracking.status !== "live") {
      vehicleMarkerRef.current?.remove();
      vehicleMarkerRef.current = null;
      return;
    }

    if (!vehicleMarkerRef.current) {
      vehicleMarkerRef.current = new Marker({
        element: createVehiclePin(window.innerWidth < 640),
        anchor: "bottom",
        rotationAlignment: "map",
      })
        .setLngLat(tracking.coordinates)
        .addTo(map);
    } else {
      vehicleMarkerRef.current.setLngLat(tracking.coordinates);
    }

    if (!didAutoCenter.current && !userHasInteracted.current) {
      didAutoCenter.current = true;
      map.jumpTo(
        { center: tracking.coordinates, zoom: 13 },
        { vehicleTrackingMove: true },
      );
    }
  }, [tracking]);

  function handleFocusVehicle() {
    const map = mapRef.current;
    if (!map || tracking.status !== "live") return;

    userHasInteracted.current = true;
    map.easeTo(
      { center: tracking.coordinates, zoom: Math.max(map.getZoom(), 13) },
      { vehicleTrackingMove: true },
    );
  }

  function handleGps() {
    setGpsError(false);
    setAddressError("");

    if (!navigator.geolocation) {
      setGpsError(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        placeUserMarker(position.coords.longitude, position.coords.latitude);
      },

      () => {
        setGpsError(true);
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  }

  async function handleAddressSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = address.trim();

    if (!query) return;

    setIsSearchingAddress(true);
    setAddressError("");

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=${locale}&q=${encodeURIComponent(query)}`,
      );

      if (!response.ok) {
        throw new Error("Geocoding failed");
      }

      const results: Array<{
        lat: string;
        lon: string;
      }> = await response.json();

      if (!results.length) {
        setAddressError(t("addressNotFound"));
        return;
      }

      const result = results[0];

      placeUserMarker(Number(result.lon), Number(result.lat));
    } catch {
      setAddressError(t("addressNotFound"));
    } finally {
      setIsSearchingAddress(false);
    }
  }

  return (
    <div className="relative h-full w-full min-w-0">
      <div ref={mapContainer} className="h-full w-full min-w-0" />

      <LocationPanel
        addressOpen={addressOpen}
        address={address}
        isSearchingAddress={isSearchingAddress}
        addressError={addressError}
        gpsError={gpsError}
        vehicleLive={tracking.status === "live"}
        onFocusVehicle={handleFocusVehicle}
        onGpsClick={handleGps}
        onAddressOpen={() => {
          setAddressError("");
          setAddressOpen(true);
        }}
        onAddressClose={() => {
          setAddressOpen(false);
        }}
        onAddressChange={setAddress}
        onAddressSubmit={handleAddressSubmit}
      />
    </div>
  );
}
