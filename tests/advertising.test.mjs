import assert from "node:assert/strict";
import test from "node:test";
import {
  campaignMetrics,
  eventBucket,
  isCampaignDeliverable,
  validateDestination,
} from "../domain/advertising.ts";

test("campaign delivery requires every lifecycle and schedule condition", () => {
  const now = new Date("2026-08-13T12:00:00Z");
  const active = {
    status: "ACTIVE",
    sponsorStatus: "ACTIVE",
    creativeStatus: "ACTIVE",
    placementEnabled: true,
    startsAt: "2026-01-01T00:00:00Z",
    endsAt: "2027-01-01T00:00:00Z",
  };
  assert.equal(isCampaignDeliverable(active, now), true);
  assert.equal(
    isCampaignDeliverable({ ...active, status: "PAUSED" }, now),
    false,
  );
  assert.equal(
    isCampaignDeliverable({ ...active, endsAt: "2026-01-01T00:00:00Z" }, now),
    false,
  );
  assert.equal(
    isCampaignDeliverable({ ...active, placementEnabled: false }, now),
    false,
  );
});

test("destinations fail closed to secure HTTPS links", () => {
  assert.equal(validateDestination("https://example.com/sponsor"), true);
  assert.equal(validateDestination("http://example.com"), false);
  assert.equal(validateDestination("javascript:alert(1)"), false);
});

test("event buckets bound trivial replay and reports are deterministic", () => {
  assert.equal(
    eventBucket("IMPRESSION", new Date("2026-08-13T12:34:56Z")),
    "2026-08-13T12:34",
  );
  assert.equal(
    eventBucket("CLICK", new Date("2026-08-13T12:34:56Z")),
    "2026-08-13T12",
  );
  assert.deepEqual(
    campaignMetrics([
      { type: "IMPRESSION" },
      { type: "IMPRESSION" },
      { type: "CLICK" },
      { type: "PLAYBACK_START" },
    ]),
    {
      impressions: 2,
      clicks: 1,
      playbackStarts: 1,
      playbackCompletions: 0,
      ctr: 0.5,
    },
  );
});
