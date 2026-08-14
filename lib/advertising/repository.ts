import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  adCreatives,
  adEvents,
  adPlacements,
  sponsorCampaigns,
  sponsors,
} from "@/db/schema";
import {
  eventBucket,
  isCampaignDeliverable,
  validateDestination,
} from "@/domain/advertising";

export async function ensureSponsorDemo() {
  const db = getDb();
  await db
    .insert(sponsors)
    .values({
      id: "spn_lumen",
      name: "Lumen Field Notes",
      slug: "lumen-field-notes",
      websiteUrl: "https://example.com/lumen",
    })
    .onConflictDoNothing();
  await db
    .insert(sponsorCampaigns)
    .values({
      id: "cmp_lumen_2026",
      sponsorId: "spn_lumen",
      name: "Stories After Sunset",
      status: "ACTIVE",
      startsAt: "2026-01-01T00:00:00.000Z",
      endsAt: "2030-01-01T00:00:00.000Z",
      priority: 50,
      frequencyCap: 3,
      targetingJson: JSON.stringify({ genres: ["Drama", "Mystery"] }),
    })
    .onConflictDoNothing();
  await db
    .insert(adCreatives)
    .values({
      id: "crv_lumen_night",
      campaignId: "cmp_lumen_2026",
      name: "Night notebook",
      headline: "Keep a light on for the stories that stay.",
      body: "Field notebooks for late screenings, long journeys, and ideas worth remembering.",
      imageUrl: "/images/golden-coast.jpg",
      destinationUrl: "https://example.com/lumen",
      status: "ACTIVE",
    })
    .onConflictDoNothing();
  for (const placement of [
    {
      id: "plc_movie_companion",
      key: "movie-detail-companion",
      name: "Movie detail companion",
      surface: "MOVIE_DETAIL" as const,
    },
    {
      id: "plc_player_companion",
      key: "player-companion",
      name: "Player companion",
      surface: "PLAYER_COMPANION" as const,
    },
    {
      id: "plc_home_banner",
      key: "home-banner",
      name: "Home sponsor banner",
      surface: "HOME_BANNER" as const,
    },
  ])
    await db
      .insert(adPlacements)
      .values({ ...placement, enabled: true, campaignId: "cmp_lumen_2026" })
      .onConflictDoNothing();
}

export async function getDeliverablePlacement(
  key: string,
  now = new Date(),
  viewerHash?: string,
) {
  await ensureSponsorDemo();
  const [row] = await getDb()
    .select({
      placement: adPlacements,
      campaign: sponsorCampaigns,
      creative: adCreatives,
      sponsor: sponsors,
    })
    .from(adPlacements)
    .innerJoin(
      sponsorCampaigns,
      eq(sponsorCampaigns.id, adPlacements.campaignId),
    )
    .innerJoin(adCreatives, eq(adCreatives.campaignId, sponsorCampaigns.id))
    .innerJoin(sponsors, eq(sponsors.id, sponsorCampaigns.sponsorId))
    .where(
      and(
        eq(adPlacements.key, key),
        eq(adPlacements.enabled, true),
        eq(adCreatives.status, "ACTIVE"),
        eq(sponsorCampaigns.status, "ACTIVE"),
        eq(sponsors.status, "ACTIVE"),
        lte(sponsorCampaigns.startsAt, now.toISOString()),
        gte(sponsorCampaigns.endsAt, now.toISOString()),
      ),
    )
    .orderBy(desc(sponsorCampaigns.priority))
    .limit(1);
  if (
    !row ||
    !isCampaignDeliverable(
      {
        status: row.campaign.status,
        sponsorStatus: row.sponsor.status,
        startsAt: row.campaign.startsAt,
        endsAt: row.campaign.endsAt,
        creativeStatus: row.creative.status,
        placementEnabled: row.placement.enabled,
      },
      now,
    )
  )
    return null;
  if (viewerHash) {
    const [seen] = await getDb()
      .select({ count: sql<number>`count(*)` })
      .from(adEvents)
      .where(
        and(
          eq(adEvents.placementId, row.placement.id),
          eq(adEvents.creativeId, row.creative.id),
          eq(adEvents.type, "IMPRESSION"),
          eq(adEvents.viewerHash, viewerHash),
          gte(adEvents.occurredAt, now.toISOString().slice(0, 10)),
        ),
      );
    if (Number(seen?.count ?? 0) >= row.campaign.frequencyCap) return null;
  }
  return {
    placementId: row.placement.id,
    creativeId: row.creative.id,
    sponsor: row.sponsor.name,
    headline: row.creative.headline,
    body: row.creative.body,
    imageUrl: row.creative.imageUrl,
    destinationUrl: row.creative.destinationUrl,
  };
}

export async function recordAdEvent(input: {
  placementId: string;
  creativeId: string;
  type: "IMPRESSION" | "CLICK" | "PLAYBACK_START" | "PLAYBACK_COMPLETE";
  viewerHash: string;
}) {
  await getDb()
    .insert(adEvents)
    .values({
      id: crypto.randomUUID(),
      ...input,
      bucket: eventBucket(input.type),
    })
    .onConflictDoNothing();
}

export async function listAdvertisingDashboard(
  from = new Date(Date.now() - 30 * 86400000),
  to = new Date(),
) {
  await ensureSponsorDemo();
  const db = getDb();
  const [sponsorRows, campaignRows, creativeRows, placementRows, eventRows] =
    await Promise.all([
      db.select().from(sponsors).orderBy(sponsors.name),
      db
        .select()
        .from(sponsorCampaigns)
        .orderBy(desc(sponsorCampaigns.createdAt)),
      db.select().from(adCreatives).orderBy(desc(adCreatives.createdAt)),
      db.select().from(adPlacements).orderBy(adPlacements.name),
      db
        .select({
          campaignId: adCreatives.campaignId,
          type: adEvents.type,
          count: sql<number>`count(*)`,
        })
        .from(adEvents)
        .innerJoin(adCreatives, eq(adCreatives.id, adEvents.creativeId))
        .where(
          and(
            gte(adEvents.occurredAt, from.toISOString()),
            lte(adEvents.occurredAt, to.toISOString()),
          ),
        )
        .groupBy(adCreatives.campaignId, adEvents.type),
    ]);
  return {
    sponsors: sponsorRows,
    campaigns: campaignRows.map((campaign) => ({
      ...campaign,
      metrics: Object.fromEntries(
        eventRows
          .filter((row) => row.campaignId === campaign.id)
          .map((row) => [row.type, Number(row.count)]),
      ),
    })),
    creatives: creativeRows,
    placements: placementRows,
    range: { from: from.toISOString(), to: to.toISOString() },
  };
}

export async function createCampaignBundle(input: {
  sponsorName: string;
  campaignName: string;
  headline: string;
  body: string;
  destinationUrl: string;
  startsAt: string;
  endsAt: string;
  placementKey: string;
}) {
  if (!validateDestination(input.destinationUrl))
    throw new Error("HTTPS_DESTINATION_REQUIRED");
  if (
    !input.sponsorName.trim() ||
    !input.campaignName.trim() ||
    new Date(input.startsAt) >= new Date(input.endsAt)
  )
    throw new Error("INVALID_CAMPAIGN");
  const db = getDb();
  const sponsorId = crypto.randomUUID();
  const campaignId = crypto.randomUUID();
  const creativeId = crypto.randomUUID();
  await db.insert(sponsors).values({
    id: sponsorId,
    name: input.sponsorName.slice(0, 100),
    slug: `sponsor-${sponsorId.slice(0, 8)}`,
    websiteUrl: input.destinationUrl,
  });
  await db.insert(sponsorCampaigns).values({
    id: campaignId,
    sponsorId,
    name: input.campaignName.slice(0, 120),
    startsAt: new Date(input.startsAt).toISOString(),
    endsAt: new Date(input.endsAt).toISOString(),
    status: "DRAFT",
    targetingJson: JSON.stringify({ placementKey: input.placementKey }),
  });
  await db.insert(adCreatives).values({
    id: creativeId,
    campaignId,
    name: input.campaignName.slice(0, 100),
    headline: input.headline.slice(0, 160),
    body: input.body.slice(0, 500),
    destinationUrl: input.destinationUrl,
  });
  return { sponsorId, campaignId, creativeId };
}

export async function updateCampaignStatus(
  id: string,
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "COMPLETED",
) {
  const db = getDb();
  const [campaign] = await db
    .select()
    .from(sponsorCampaigns)
    .where(eq(sponsorCampaigns.id, id))
    .limit(1);
  if (!campaign) return;
  await db
    .update(sponsorCampaigns)
    .set({ status, updatedAt: new Date().toISOString() })
    .where(eq(sponsorCampaigns.id, id));
  if (status === "ACTIVE") {
    const targeting = JSON.parse(campaign.targetingJson) as {
      placementKey?: string;
    };
    if (targeting.placementKey) {
      await db
        .update(adPlacements)
        .set({ campaignId: id, updatedAt: new Date().toISOString() })
        .where(eq(adPlacements.key, targeting.placementKey));
      await db
        .update(adCreatives)
        .set({ status: "ACTIVE", updatedAt: new Date().toISOString() })
        .where(eq(adCreatives.campaignId, id));
    }
  }
}
