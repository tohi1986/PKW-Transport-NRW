import {
  AttributionControl,
  type Map,
} from "maplibre-gl";

export function setupMapAttribution(
  map: Map,
  root: HTMLElement,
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
    const fullscreen = root.dataset.fullscreen !== "none";
    const headerBottom = fullscreen ? 0 : (header?.getBoundingClientRect().bottom ?? 0);
    const mapTop = map.getContainer().getBoundingClientRect().top;
    const offset = Math.max(8, headerBottom - mapTop + 8);

    root.style.setProperty("--map-control-top", `${offset}px`);
    infoCorner?.style.setProperty("top", `${offset}px`, "important");
  }

  positionMapInfo();

  // Keep attribution below the fixed header when its height changes.
  const headerObserver = new ResizeObserver(
    positionMapInfo
  );

  if (header) {
    headerObserver.observe(header);
  }

  headerObserver.observe(root);
  map.on("resize", positionMapInfo);
  window.addEventListener("resize", positionMapInfo);
  window.addEventListener("scroll", positionMapInfo, { passive: true });

  return () => {
    map.off("load", closeAttribution);

    headerObserver.disconnect();

    map.off("resize", positionMapInfo);
    window.removeEventListener("resize", positionMapInfo);
    window.removeEventListener("scroll", positionMapInfo);
  };
}
