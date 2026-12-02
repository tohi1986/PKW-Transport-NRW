import {
  AttributionControl,
  type Map,
} from "maplibre-gl";

export function setupMapAttribution(
  map: Map
): () => void {
  map.addControl(
    new AttributionControl({ compact: true }),
    "top-left"
  );

  function closeAttribution() {
    const attribution = map
      .getContainer()
      .querySelector<HTMLElement>(
        ".maplibregl-ctrl-top-left .maplibregl-ctrl-attrib"
      );

    if (!attribution) return;

    attribution.classList.remove(
      "maplibregl-compact-show"
    );

    attribution.removeAttribute("open");
  }

  map.once("load", closeAttribution);

  const header = document.getElementById("map-header");

  const infoCorner = map
    .getContainer()
    .querySelector<HTMLElement>(
      ".maplibregl-ctrl-top-left"
    );

  function positionMapInfo() {
    if (!header || !infoCorner) return;

    const headerBottom =
      header.getBoundingClientRect().bottom;

    const mapTop =
      map.getContainer().getBoundingClientRect().top;

    const offset = Math.max(
      8,
      headerBottom - mapTop + 8
    );

    infoCorner.style.setProperty(
      "top",
      `${offset}px`,
      "important"
    );
  }

  positionMapInfo();

  // Keep attribution below the fixed header when its height changes.
  const headerObserver = new ResizeObserver(
    positionMapInfo
  );

  if (header) {
    headerObserver.observe(header);
  }

  window.addEventListener(
    "resize",
    positionMapInfo
  );

  return () => {
    map.off("load", closeAttribution);

    headerObserver.disconnect();

    window.removeEventListener(
      "resize",
      positionMapInfo
    );
  };
}
