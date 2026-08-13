export type CampaignPolicy = {
  status: string;
  sponsorStatus: string;
  startsAt: string;
  endsAt: string;
  creativeStatus: string;
  placementEnabled: boolean;
};
export function isCampaignDeliverable(
  policy: CampaignPolicy,
  now = new Date(),
) {
  return (
    policy.status === "ACTIVE" &&
    policy.sponsorStatus === "ACTIVE" &&
    policy.creativeStatus === "ACTIVE" &&
    policy.placementEnabled &&
    new Date(policy.startsAt) <= now &&
    new Date(policy.endsAt) > now
  );
}
export function eventBucket(type: string, now = new Date()) {
  const date = now.toISOString();
  return type === "CLICK" ? date.slice(0, 13) : date.slice(0, 16);
}
export function validateDestination(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}
export function campaignMetrics(events: readonly { type: string }[]) {
  const count = (type: string) =>
    events.filter((event) => event.type === type).length;
  const impressions = count("IMPRESSION");
  const clicks = count("CLICK");
  return {
    impressions,
    clicks,
    playbackStarts: count("PLAYBACK_START"),
    playbackCompletions: count("PLAYBACK_COMPLETE"),
    ctr: impressions ? clicks / impressions : 0,
  };
}
