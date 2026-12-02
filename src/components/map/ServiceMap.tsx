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

import { Map, Marker, setWorkerUrl } from "maplibre-gl";

import "maplibre-gl/dist/maplibre-gl.css";

import { createVehiclePin } from "./createVehiclePin";
import { createUserPin } from "./createUserPin";
import { setupMapLongPress } from "./mapLongPress";
import { setupMapAttribution } from "./mapAttribution";
import LocationPanel from "./LocationPanel";
import { readMapState, saveMapState } from "./mapState";

setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

export default function ServiceMap() {
  const t = useTranslations("Map");
  const locale = useLocale();

  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);

  const [addressOpen, setAddressOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);

  const [addressError, setAddressError] = useState("");
  const [gpsError, setGpsError] = useState(false);

  const placeUserMarker = useCallback((lng: number, lat: number) => {
    const map = mapRef.current;

    if (!map) return;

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

    // Restore the selected location after navigation or a reload.
    if (savedState?.userPin) {
      userMarkerRef.current = new Marker({
        element: createUserPin(),
        anchor: "bottom",
      })
        .setLngLat(savedState.userPin)
        .addTo(map);
    }

    function handleMapMoveEnd() {
      saveMapState(map, userMarkerRef.current);
    }

    map.on("moveend", handleMapMoveEnd);

    const cleanupAttribution = setupMapAttribution(map);

    const isMobile = window.innerWidth < 640;
    const pinElement = createVehiclePin(isMobile);

    const vehicleMarker = new Marker({
      element: pinElement,
      anchor: "bottom",
      rotationAlignment: "map",
    })
      .setLngLat(ESSEN_LOCATION)
      .addTo(map);

    const cleanupLongPress = setupMapLongPress(map, placeUserMarker);

    return () => {
      saveMapState(map, userMarkerRef.current);

      map.off("moveend", handleMapMoveEnd);
      cleanupLongPress();
      cleanupAttribution();

      userMarkerRef.current?.remove();
      vehicleMarker.remove();

      mapRef.current = null;

      map.remove();
    };
  }, [placeUserMarker]);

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
