"use client";
import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
type Placement = {
  placementId: string;
  creativeId: string;
  sponsor: string;
  headline: string;
  body: string;
  imageUrl: string | null;
  destinationUrl: string;
};
export function SponsorPlacement({
  placementKey,
  variant = "banner",
}: {
  placementKey: string;
  variant?: "banner" | "companion";
}) {
  const [placement, setPlacement] = useState<Placement | null>(null);
  const recorded = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const response = await fetch(
        `/api/ads/placement?key=${encodeURIComponent(placementKey)}`,
      );
      if (!response.ok || response.status === 204) return;
      const data = (await response.json()) as { placement: Placement };
      setPlacement(data.placement);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [placementKey]);
  useEffect(() => {
    if (!placement || recorded.current) return;
    recorded.current = true;
    void fetch("/api/ads/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        key: placementKey,
        placementId: placement.placementId,
        creativeId: placement.creativeId,
        type: "IMPRESSION",
      }),
    });
  }, [placement, placementKey]);
  async function track(type: "IMPRESSION" | "CLICK") {
    if (!placement) return;
    const response = await fetch("/api/ads/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        key: placementKey,
        placementId: placement.placementId,
        creativeId: placement.creativeId,
        type,
      }),
    });
    if (type === "CLICK") {
      const data = response.ok
        ? ((await response.json()) as { destinationUrl?: string })
        : {};
      if (data.destinationUrl)
        window.open(data.destinationUrl, "_blank", "noopener,noreferrer");
    }
  }
  if (!placement) return null;
  return (
    <aside
      className={`sponsor-placement sponsor-${variant}`}
      aria-label={`Sponsored by ${placement.sponsor}`}
    >
      {placement.imageUrl ? <img src={placement.imageUrl} alt="" /> : null}
      <div>
        <small>Sponsored · {placement.sponsor}</small>
        <strong>{placement.headline}</strong>
        <p>{placement.body}</p>
      </div>
      <button type="button" onClick={() => void track("CLICK")}>
        Visit sponsor <ExternalLink size={14} />
      </button>
    </aside>
  );
}
