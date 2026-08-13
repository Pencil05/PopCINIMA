"use client";
import { useEffect, useState } from "react";
type Dashboard = {
  sponsors: { id: string; name: string; status: string }[];
  campaigns: {
    id: string;
    name: string;
    status: string;
    startsAt: string;
    endsAt: string;
    metrics: Record<string, number>;
  }[];
  creatives: unknown[];
  placements: { id: string; name: string; surface: string; enabled: boolean }[];
};
export function AdvertisingManager() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [status, setStatus] = useState("Loading sponsor inventory…");
  async function load() {
    const response = await fetch("/api/admin/advertising");
    if (response.ok) setData((await response.json()) as Dashboard);
    setStatus(
      response.ok
        ? "Live reporting window: last 30 days"
        : "Unable to load advertising data",
    );
  }
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);
  async function change(id: string, next: string) {
    await fetch("/api/admin/advertising", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status: next }),
    });
    await load();
  }
  async function create(form: FormData) {
    setStatus("Creating draft campaign…");
    const response = await fetch("/api/admin/advertising", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    });
    setStatus(
      response.ok ? "Draft campaign created" : "Campaign validation failed",
    );
    if (response.ok) await load();
  }
  return (
    <div className="ad-manager">
      <header>
        <div>
          <p className="card-kicker">First-party sponsor studio</p>
          <h2>Campaigns & placements</h2>
        </div>
        <span>{status}</span>
      </header>
      <div className="ad-metrics">
        <article>
          <small>Sponsors</small>
          <strong>{data?.sponsors.length ?? 0}</strong>
        </article>
        <article>
          <small>Campaigns</small>
          <strong>{data?.campaigns.length ?? 0}</strong>
        </article>
        <article>
          <small>Creatives</small>
          <strong>{data?.creatives.length ?? 0}</strong>
        </article>
        <article>
          <small>Placements</small>
          <strong>{data?.placements.length ?? 0}</strong>
        </article>
      </div>
      <section className="ad-workspace">
        <form action={(form) => void create(form)}>
          <h3>New campaign draft</h3>
          <label>
            Sponsor
            <input name="sponsorName" required />
          </label>
          <label>
            Campaign
            <input name="campaignName" required />
          </label>
          <label>
            Headline
            <input name="headline" required maxLength={160} />
          </label>
          <label>
            Message
            <textarea name="body" required maxLength={500} />
          </label>
          <label>
            HTTPS destination
            <input name="destinationUrl" type="url" required />
          </label>
          <div>
            <label>
              Starts
              <input name="startsAt" type="datetime-local" required />
            </label>
            <label>
              Ends
              <input name="endsAt" type="datetime-local" required />
            </label>
          </div>
          <label>
            Placement
            <select name="placementKey">
              <option value="home-banner">Home banner</option>
              <option value="movie-detail-companion">
                Movie detail companion
              </option>
              <option value="player-companion">Player companion</option>
            </select>
          </label>
          <button className="button button-primary" type="submit">
            Create secure draft
          </button>
        </form>
        <div className="campaign-list">
          <h3>Campaign reporting</h3>
          {data?.campaigns.map((campaign) => {
            const impressions = campaign.metrics.IMPRESSION ?? 0;
            const clicks = campaign.metrics.CLICK ?? 0;
            return (
              <article key={campaign.id}>
                <div>
                  <small>{campaign.status}</small>
                  <strong>{campaign.name}</strong>
                  <span>
                    {new Date(campaign.startsAt).toLocaleDateString()} –{" "}
                    {new Date(campaign.endsAt).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <strong>{impressions}</strong>
                  <small>impressions</small>
                </div>
                <div>
                  <strong>{clicks}</strong>
                  <small>
                    clicks ·{" "}
                    {impressions
                      ? ((clicks / impressions) * 100).toFixed(1)
                      : "0.0"}
                    % CTR
                  </small>
                </div>
                <select
                  aria-label={`Status for ${campaign.name}`}
                  value={campaign.status}
                  onChange={(e) => void change(campaign.id, e.target.value)}
                >
                  <option>DRAFT</option>
                  <option>ACTIVE</option>
                  <option>PAUSED</option>
                  <option>COMPLETED</option>
                </select>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
