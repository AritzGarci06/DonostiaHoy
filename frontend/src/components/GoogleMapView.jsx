import React, { useEffect, useRef, useState } from "react";
import { MarkerClusterer } from "@googlemaps/markerclusterer";

let googleMapsPromise;

function cargarGoogleMaps(apiKey) {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-donostiahoy-google-maps="true"]');
    const script = existing || document.createElement("script");
    const timeout = window.setTimeout(() => reject(new Error("Google Maps tardó demasiado en responder.")), 15000);
    window.gm_authFailure = () => window.dispatchEvent(new Event("donostiahoy:google-auth-error"));

    script.addEventListener("load", () => {
      window.clearTimeout(timeout);
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error("No se pudo inicializar Google Maps."));
    }, { once: true });
    script.addEventListener("error", () => {
      window.clearTimeout(timeout);
      reject(new Error("No se pudo cargar Google Maps."));
    }, { once: true });

    if (!existing) {
      script.dataset.donostiahoyGoogleMaps = "true";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&v=weekly`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }).catch((error) => {
    googleMapsPromise = null;
    throw error;
  });

  return googleMapsPromise;
}

export default function GoogleMapView({ apiKey, eventos, dark, onOpenEvento, onError }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const clusterRef = useRef(null);
  const [mapsApi, setMapsApi] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const handleAuthFailure = () => {
      if (!active) return;
      const reason = new Error("Google Maps rechazó la clave. Comprueba sus restricciones y la facturación.");
      setError(reason.message);
      onError?.(reason);
    };
    window.addEventListener("donostiahoy:google-auth-error", handleAuthFailure);
    cargarGoogleMaps(apiKey)
      .then((maps) => { if (active) setMapsApi(maps); })
      .catch((reason) => {
        if (active) {
          setError(reason.message || "Google Maps no está disponible.");
          onError?.(reason);
        }
      });
    return () => {
      active = false;
      window.removeEventListener("donostiahoy:google-auth-error", handleAuthFailure);
    };
  }, [apiKey, onError]);

  useEffect(() => {
    if (!mapsApi || !containerRef.current) return;
    const styles = dark ? [
      { elementType: "geometry", stylers: [{ color: "#1d2c3b" }] },
      { elementType: "labels.text.fill", stylers: [{ color: "#d9e2ec" }] },
      { elementType: "labels.text.stroke", stylers: [{ color: "#1d2c3b" }] },
      { featureType: "water", elementType: "geometry", stylers: [{ color: "#102a43" }] },
    ] : [];
    if (mapRef.current) {
      mapRef.current.setOptions({ styles });
      return;
    }
    mapRef.current = new mapsApi.Map(containerRef.current, {
      center: { lat: 43.310, lng: -1.995 },
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
      styles,
    });
  }, [mapsApi, dark]);

  useEffect(() => {
    if (!mapsApi || !mapRef.current) return;
    clusterRef.current?.setMap(null);
    clusterRef.current = null;
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = eventos.map((evento) => {
      const marker = new mapsApi.Marker({
        map: mapRef.current,
        position: { lat: evento.coords.lat, lng: evento.coords.lon },
        title: evento.titulo,
        icon: {
          path: mapsApi.SymbolPath.CIRCLE,
          fillColor: evento.esReal ? "#B91C1C" : evento.gratis ? "#F26430" : "#0E6F66",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
          scale: 9,
        },
      });
      marker.addListener("click", () => onOpenEvento?.(evento));
      return marker;
    });

    if (markersRef.current.length) {
      try {
        clusterRef.current = new MarkerClusterer({
          map: mapRef.current,
          markers: markersRef.current,
          algorithmOptions: { gridSize: 45 },
        });
      } catch {}
    }

    if (eventos.length) {
      const bounds = new mapsApi.LatLngBounds();
      eventos.forEach((evento) => bounds.extend({ lat: evento.coords.lat, lng: evento.coords.lon }));
      mapRef.current.fitBounds(bounds, 36);
      if (eventos.length === 1) mapRef.current.setZoom(15);
    }
  }, [mapsApi, eventos, onOpenEvento]);

  useEffect(() => () => {
    clusterRef.current?.setMap(null);
    clusterRef.current = null;
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];
  }, []);

  return (
    <div className="relative h-full min-h-[420px] w-full">
      {!mapsApi && !error && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-seafoam/40">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-seafoam border-t-ria" />
          <span className="sr-only">Cargando Google Maps</span>
        </div>
      )}
      {error && <p className="absolute left-3 top-3 z-10 rounded-lg border border-ink/10 bg-surface/90 px-3 py-2 text-xs text-ink/70">{error}</p>}
      <div ref={containerRef} className="h-full w-full rounded-xl" />
    </div>
  );
}
