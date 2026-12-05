"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useLocale, useTranslations } from "next-intl";
import { Maximize, Minimize } from "lucide-react";
import { ESSEN_LOCATION } from "@/config/map";

import { Map, Marker, setWorkerUrl, type MapEventType } from "maplibre-gl";

import "maplibre-gl/dist/maplibre-gl.css";

import { createVehiclePin, pulseVehiclePin } from "./createVehiclePin";
import { createUserPin } from "./createUserPin";
import { setupMapLongPress } from "./mapLongPress";
import { setupMapAttribution } from "./mapAttribution";
import LocationPanel from "./LocationPanel";
import { readMapState, saveMapState } from "./mapState";
import { useVehicleTracking } from "./VehicleTrackingProvider";
import { useMapFullscreen } from "./useMapFullscreen";
import { clearMapRoute, showMapRoute } from "./mapRoute";
import { useRouteEstimate } from "./useRouteEstimate";
import RouteEstimatePanel from "./RouteEstimatePanel";
import { isCoordinates, type Coordinates } from "@/lib/routeEstimate";

setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

export default function ServiceMap() {
  const t = useTranslations("Map");
  const locale = useLocale();
  const { tracking, pulseStartedAt } = useVehicleTracking();

  const mapRoot = useRef<HTMLDivElement | null>(null);
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const { mode: fullscreenMode, toggleFullscreen } = useMapFullscreen(mapRoot);
  const fullscreen = fullscreenMode !== "none";
  const mapRef = useRef<Map | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);
  const vehicleMarkerRef = useRef<Marker | null>(null);
  const didAutoCenter = useRef(false);
  const lastPulsedAt = useRef<number | null>(null);
  const locationRequestId = useRef(0);

  const [addressOpen, setAddressOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);

  const [addressError, setAddressError] = useState("");
  const [gpsError, setGpsError] = useState(false);
  const [hasUserPin, setHasUserPin] = useState(false);
  const [userCoordinates, setUserCoordinates] = useState<Coordinates | null>(null);
  const vehicleLive = tracking.status === "live";
  const routeState = useRouteEstimate(vehicleLive, userCoordinates);

  const placeUserMarker = useCallback((lng: number, lat: number) => {
    const map = mapRef.current;

    if (!map || !isCoordinates([lng, lat])) return;

    locationRequestId.current++;
    setHasUserPin(true);
    setUserCoordinates([lng, lat]);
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
    setIsSearchingAddress(false);
  }, []);

  useEffect(() => {
    if (!mapContainer.current || !mapRoot.current) return;

    const savedState = readMapState();

    const map = new Map({
      container: mapContainer.current,
      center: savedState?.center ?? ESSEN_LOCATION,
      zoom: savedState?.zoom ?? 13,
      minZoom: 3,
      maxZoom: 18,
      style: "/map-style.json",
      attributionControl: false,
    });

    mapRef.current = map;
    didAutoCenter.current = false;
    lastPulsedAt.current = null;

    // Restore the selected location after navigation or a reload.
    if (isCoordinates(savedState?.userPin)) {
      userMarkerRef.current = new Marker({
        element: createUserPin(),
        anchor: "bottom",
      })
        .setLngLat(savedState.userPin)
        .addTo(map);
    }

    function syncRestoredPin() {
      setHasUserPin(Boolean(userMarkerRef.current));
    }

    map.once("load", syncRestoredPin);

    function handleMapMoveEnd(event: MapEventType["moveend"] & { vehicleTrackingMove?: boolean }) {
      if (!event.vehicleTrackingMove) saveMapState(map, userMarkerRef.current);
    }

    map.on("moveend", handleMapMoveEnd);
    const cleanupAttribution = setupMapAttribution(map, mapRoot.current);

    const cleanupLongPress = setupMapLongPress(map, placeUserMarker);

    return () => {
      map.off("load", syncRestoredPin);
      map.off("moveend", handleMapMoveEnd);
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
      if (tracking.status === "offline") {
        didAutoCenter.current = false;
        lastPulsedAt.current = null;
      }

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

    if (!didAutoCenter.current) {
      didAutoCenter.current = true;
      map.jumpTo(
        { center: tracking.coordinates, zoom: 13 },
        { vehicleTrackingMove: true },
      );
    }

    if (pulseStartedAt !== null && lastPulsedAt.current !== pulseStartedAt) {
      lastPulsedAt.current = pulseStartedAt;
      pulseVehiclePin(vehicleMarkerRef.current.getElement(), pulseStartedAt);
    }
  }, [tracking, pulseStartedAt]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      mapRef.current?.resize({ vehicleTrackingMove: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [fullscreenMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function renderRoute() {
      if (!map) return;
      if (routeState.status === "ok") showMapRoute(map, routeState.estimate);
      else clearMapRoute(map);
    }

    if (routeState.status !== "ok") {
      clearMapRoute(map);
      return;
    }

    if (map.isStyleLoaded()) renderRoute();
    else map.once("idle", renderRoute);
    return () => { map.off("idle", renderRoute); };
  }, [routeState]);

  function handleClearRoute() {
    locationRequestId.current++;
    setHasUserPin(false);
    setUserCoordinates(null);
    setAddress("");
    setAddressOpen(false);
    setAddressError("");
    setGpsError(false);
    setIsSearchingAddress(false);

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    const map = mapRef.current;
    if (!map) return;

    clearMapRoute(map);
    map.jumpTo({
      center: tracking.status === "live" ? tracking.coordinates : ESSEN_LOCATION,
      zoom: 13,
    });
    saveMapState(map, null);
  }

  function handleGps() {
    const requestId = ++locationRequestId.current;
    setIsSearchingAddress(false);
    setGpsError(false);
    setAddressError("");

    if (!navigator.geolocation) {
      setGpsError(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (requestId !== locationRequestId.current) return;
        placeUserMarker(position.coords.longitude, position.coords.latitude);
      },

      () => {
        if (requestId === locationRequestId.current) setGpsError(true);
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

    const requestId = ++locationRequestId.current;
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

      if (requestId !== locationRequestId.current) return;
      if (!results.length) {
        setAddressError(t("addressNotFound"));
        return;
      }

      const result = results[0];

      placeUserMarker(Number(result.lon), Number(result.lat));
    } catch {
      if (requestId === locationRequestId.current) setAddressError(t("addressNotFound"));
    } finally {
      if (requestId === locationRequestId.current) setIsSearchingAddress(false);
    }
  }

  return (
    <div
      ref={mapRoot}
      data-fullscreen={fullscreenMode}
      role={fullscreen ? "dialog" : undefined}
      aria-modal={fullscreen ? true : undefined}
      aria-label={fullscreen ? t("fullscreenMap") : undefined}
      className="service-map relative h-full w-full min-w-0 overflow-hidden bg-slate-950"
    >
      <div ref={mapContainer} className="h-full w-full min-w-0" />

      <LocationPanel
        controls={
          <button
            type="button"
            data-fullscreen-toggle
            aria-label={t(fullscreen ? "exitFullscreen" : "enterFullscreen")}
            title={t(fullscreen ? "exitFullscreen" : "enterFullscreen")}
            aria-pressed={fullscreen}
            onClick={toggleFullscreen}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-amber-500 transition-colors hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            {fullscreen
              ? <Minimize size={26} strokeWidth={3} className="drop-shadow-[0_1px_2px_#000]" aria-hidden="true" />
              : <Maximize size={26} strokeWidth={3} className="drop-shadow-[0_1px_2px_#000]" aria-hidden="true" />}
          </button>
        }
        addressOpen={addressOpen}
        address={address}
        isSearchingAddress={isSearchingAddress}
        addressError={addressError}
        gpsError={gpsError}
        routeOverlay={hasUserPin && (
          <RouteEstimatePanel vehicleLive={vehicleLive} state={routeState} onClear={handleClearRoute} />
        )}
        onGpsClick={handleGps}
        onAddressOpen={() => {
          setAddressError("");
          setAddressOpen(true);
        }}
        onAddressClose={() => {
          locationRequestId.current++;
          setIsSearchingAddress(false);
          setAddressOpen(false);
        }}
        onAddressChange={setAddress}
        onAddressSubmit={handleAddressSubmit}
      />
    </div>
  );
}
