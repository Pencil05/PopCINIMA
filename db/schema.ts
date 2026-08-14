import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
};

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    externalSubject: text("external_subject").notNull(),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    status: text("status", { enum: ["ACTIVE", "SUSPENDED", "DELETED"] })
      .notNull()
      .default("ACTIVE"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_users_external_subject").on(table.externalSubject),
    uniqueIndex("idx_users_email").on(table.email),
  ],
);

export const profiles = sqliteTable(
  "profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    handle: text("handle"),
    bio: text("bio").notNull().default(""),
    avatarAssetKey: text("avatar_asset_key"),
    locale: text("locale").notNull().default("en"),
    discoverable: integer("discoverable", { mode: "boolean" })
      .notNull()
      .default(false),
    ...timestamps,
  },
  (table) => [uniqueIndex("idx_profiles_handle").on(table.handle)],
);

export const roles = sqliteTable("roles", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const permissions = sqliteTable("permissions", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  description: text("description").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const rolePermissions = sqliteTable(
  "role_permissions",
  {
    roleId: text("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: text("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.roleId, table.permissionId] }),
    index("idx_role_permissions_permission_id").on(table.permissionId),
  ],
);

export const userRoles = sqliteTable(
  "user_roles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: text("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    grantedBy: text("granted_by").references(() => users.id, {
      onDelete: "set null",
    }),
    grantedAt: text("granted_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.roleId] }),
    index("idx_user_roles_role_id").on(table.roleId),
  ],
);

export const movies = sqliteTable(
  "movies",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    canonicalTitle: text("canonical_title").notNull(),
    alternativeTitle: text("alternative_title"),
    shortDescription: text("short_description").notNull().default(""),
    synopsis: text("synopsis").notNull().default(""),
    releaseDate: text("release_date"),
    releaseYear: integer("release_year"),
    runtimeSeconds: integer("runtime_seconds"),
    contentRating: text("content_rating"),
    originalLanguage: text("original_language"),
    posterUrl: text("poster_url"),
    backdropUrl: text("backdrop_url"),
    logoUrl: text("logo_url"),
    trailerUrl: text("trailer_url"),
    uploaderId: text("uploader_id")
      .notNull()
      .references(() => users.id),
    state: text("state", {
      enum: [
        "DRAFT",
        "UPLOADING",
        "PROCESSING",
        "PENDING_REVIEW",
        "APPROVED",
        "SCHEDULED",
        "PUBLISHED",
        "REJECTED",
        "BLOCKED",
        "EXPIRED",
        "ARCHIVED",
      ],
    })
      .notNull()
      .default("DRAFT"),
    visibility: text("visibility", { enum: ["PUBLIC", "UNLISTED", "PRIVATE"] })
      .notNull()
      .default("PRIVATE"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    publishedAt: text("published_at"),
    expiresAt: text("expires_at"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_movies_slug").on(table.slug),
    index("idx_movies_publication").on(
      table.state,
      table.visibility,
      table.publishedAt,
    ),
    index("idx_movies_uploader_id").on(table.uploaderId),
  ],
);

export const people = sqliteTable(
  "people",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    biography: text("biography").notNull().default(""),
    portraitUrl: text("portrait_url"),
    birthDate: text("birth_date"),
    countryCode: text("country_code"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_people_slug").on(table.slug),
    index("idx_people_name").on(table.name),
  ],
);

export const studios = sqliteTable(
  "studios",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    logoUrl: text("logo_url"),
    websiteUrl: text("website_url"),
    verified: integer("verified", { mode: "boolean" }).notNull().default(false),
    ...timestamps,
  },
  (table) => [uniqueIndex("idx_studios_slug").on(table.slug)],
);

export const genres = sqliteTable("genres", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  ...timestamps,
});

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  ...timestamps,
});

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    artworkUrl: text("artwork_url"),
    displayStyle: text("display_style", { enum: ["RAIL", "GRID", "FEATURE"] })
      .notNull()
      .default("RAIL"),
    visibility: text("visibility", { enum: ["PUBLIC", "PRIVATE"] })
      .notNull()
      .default("PRIVATE"),
    membershipMode: text("membership_mode", { enum: ["MANUAL", "RULE"] })
      .notNull()
      .default("MANUAL"),
    ruleJson: text("rule_json"),
    sortOrder: integer("sort_order").notNull().default(0),
    startsAt: text("starts_at"),
    endsAt: text("ends_at"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_categories_slug").on(table.slug),
    index("idx_categories_public_order").on(table.visibility, table.sortOrder),
  ],
);

export const collections = sqliteTable(
  "collections",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    artworkUrl: text("artwork_url"),
    visibility: text("visibility", { enum: ["PUBLIC", "PRIVATE"] })
      .notNull()
      .default("PRIVATE"),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (table) => [uniqueIndex("idx_collections_slug").on(table.slug)],
);

export const moviePeople = sqliteTable(
  "movie_people",
  {
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    creditType: text("credit_type", {
      enum: ["ACTOR", "DIRECTOR", "CREATOR"],
    }).notNull(),
    roleName: text("role_name").notNull().default(""),
    billingOrder: integer("billing_order").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.movieId, table.personId, table.creditType] }),
    index("idx_movie_people_person").on(table.personId, table.creditType),
  ],
);

export const movieStudios = sqliteTable(
  "movie_studios",
  {
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    studioId: text("studio_id")
      .notNull()
      .references(() => studios.id, { onDelete: "cascade" }),
    relationship: text("relationship", {
      enum: ["STUDIO", "DISTRIBUTOR"],
    }).notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.movieId, table.studioId, table.relationship],
    }),
    index("idx_movie_studios_studio").on(table.studioId),
  ],
);

export const movieGenres = sqliteTable(
  "movie_genres",
  {
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    genreId: text("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.movieId, table.genreId] }),
    index("idx_movie_genres_genre").on(table.genreId),
  ],
);

export const movieTags = sqliteTable(
  "movie_tags",
  {
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.movieId, table.tagId] }),
    index("idx_movie_tags_tag").on(table.tagId),
  ],
);

export const movieCategories = sqliteTable(
  "movie_categories",
  {
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status", { enum: ["DRAFT", "PUBLISHED"] })
      .notNull()
      .default("DRAFT"),
    startsAt: text("starts_at"),
    endsAt: text("ends_at"),
  },
  (table) => [
    primaryKey({ columns: [table.movieId, table.categoryId] }),
    index("idx_movie_categories_category").on(
      table.categoryId,
      table.status,
      table.sortOrder,
    ),
  ],
);

export const collectionMovies = sqliteTable(
  "collection_movies",
  {
    collectionId: text("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status", { enum: ["DRAFT", "PUBLISHED"] })
      .notNull()
      .default("DRAFT"),
    startsAt: text("starts_at"),
    endsAt: text("ends_at"),
  },
  (table) => [
    primaryKey({ columns: [table.collectionId, table.movieId] }),
    index("idx_collection_movies_movie").on(table.movieId),
    index("idx_collection_movies_public").on(
      table.collectionId,
      table.status,
      table.sortOrder,
    ),
  ],
);

export const rightsRecords = sqliteTable(
  "rights_records",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    declaredBy: text("declared_by")
      .notNull()
      .references(() => users.id),
    ownerOrLicensor: text("owner_or_licensor").notNull(),
    licenseType: text("license_type").notNull(),
    territoryMode: text("territory_mode", {
      enum: ["WORLDWIDE", "ALLOW", "DENY"],
    }).notNull(),
    territoriesJson: text("territories_json").notNull().default("[]"),
    startsAt: text("starts_at").notNull(),
    expiresAt: text("expires_at"),
    evidenceReference: text("evidence_reference").notNull(),
    declarationAcceptedAt: text("declaration_accepted_at").notNull(),
    moderationNotes: text("moderation_notes").notNull().default(""),
    version: integer("version").notNull().default(1),
    ...timestamps,
  },
  (table) => [
    index("idx_rights_movie_id").on(table.movieId),
    index("idx_rights_expiration").on(table.expiresAt),
  ],
);

export const movieAssets = sqliteTable(
  "movie_assets",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    kind: text("kind", {
      enum: [
        "ORIGINAL_VIDEO",
        "HLS_MANIFEST",
        "DASH_MANIFEST",
        "POSTER",
        "BACKDROP",
        "LOGO",
        "TRAILER",
        "THUMBNAIL",
        "SUBTITLE",
        "AUDIO",
      ],
    }).notNull(),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    language: text("language"),
    status: text("status", {
      enum: ["PENDING", "READY", "FAILED", "QUARANTINED"],
    })
      .notNull()
      .default("PENDING"),
    checksum: text("checksum"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_movie_assets_storage_key").on(table.storageKey),
    index("idx_movie_assets_movie_kind").on(table.movieId, table.kind),
  ],
);

export const uploadSessions = sqliteTable(
  "upload_sessions",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    uploaderId: text("uploader_id")
      .notNull()
      .references(() => users.id),
    assetId: text("asset_id")
      .notNull()
      .references(() => movieAssets.id, { onDelete: "cascade" }),
    providerUploadId: text("provider_upload_id").notNull(),
    objectKey: text("object_key").notNull(),
    filename: text("filename").notNull(),
    declaredMimeType: text("declared_mime_type").notNull(),
    declaredBytes: integer("declared_bytes").notNull(),
    partSizeBytes: integer("part_size_bytes").notNull(),
    totalParts: integer("total_parts").notNull(),
    status: text("status", {
      enum: [
        "CREATED",
        "UPLOADING",
        "PAUSED",
        "COMPLETED",
        "ABORTED",
        "EXPIRED",
      ],
    })
      .notNull()
      .default("CREATED"),
    expiresAt: text("expires_at").notNull(),
    completedAt: text("completed_at"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_upload_sessions_provider_id").on(table.providerUploadId),
    index("idx_upload_sessions_owner_status").on(
      table.uploaderId,
      table.status,
    ),
    index("idx_upload_sessions_movie_id").on(table.movieId),
  ],
);

export const uploadParts = sqliteTable(
  "upload_parts",
  {
    uploadSessionId: text("upload_session_id")
      .notNull()
      .references(() => uploadSessions.id, { onDelete: "cascade" }),
    partNumber: integer("part_number").notNull(),
    etag: text("etag").notNull(),
    bytes: integer("bytes").notNull(),
    checksum: text("checksum"),
    completedAt: text("completed_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    primaryKey({ columns: [table.uploadSessionId, table.partNumber] }),
    index("idx_upload_parts_session").on(table.uploadSessionId),
  ],
);

export const transcodeJobs = sqliteTable(
  "transcode_jobs",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    sourceAssetId: text("source_asset_id")
      .notNull()
      .references(() => movieAssets.id),
    provider: text("provider").notNull(),
    providerJobId: text("provider_job_id"),
    state: text("state", {
      enum: [
        "QUEUED",
        "INSPECTING",
        "TRANSCODING",
        "PACKAGING",
        "COMPLETED",
        "FAILED",
        "CANCELLED",
      ],
    })
      .notNull()
      .default("QUEUED"),
    attempt: integer("attempt").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    idempotencyKey: text("idempotency_key").notNull(),
    leaseOwner: text("lease_owner"),
    leaseExpiresAt: text("lease_expires_at"),
    lastHeartbeatAt: text("last_heartbeat_at"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    startedAt: text("started_at"),
    completedAt: text("completed_at"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_transcode_jobs_idempotency").on(table.idempotencyKey),
    index("idx_transcode_jobs_queue").on(table.state, table.createdAt),
    index("idx_transcode_jobs_lease").on(table.state, table.leaseExpiresAt),
  ],
);

export const mediaProcessingLogs = sqliteTable(
  "media_processing_logs",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id")
      .notNull()
      .references(() => transcodeJobs.id, { onDelete: "cascade" }),
    level: text("level", { enum: ["INFO", "WARN", "ERROR"] }).notNull(),
    event: text("event").notNull(),
    detailsJson: text("details_json").notNull().default("{}"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_media_logs_job_time").on(table.jobId, table.createdAt),
  ],
);

export const uploadQuotaReservations = sqliteTable(
  "upload_quota_reservations",
  {
    id: text("id").primaryKey(),
    uploaderId: text("uploader_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bytes: integer("bytes").notNull(),
    status: text("status", { enum: ["RESERVED", "CONFIRMED", "RELEASED"] })
      .notNull()
      .default("RESERVED"),
    expiresAt: text("expires_at").notNull(),
    ...timestamps,
  },
  (table) => [
    index("idx_upload_quota_owner_status").on(table.uploaderId, table.status),
    index("idx_upload_quota_expiry").on(table.expiresAt),
  ],
);

export const watchProgress = sqliteTable(
  "watch_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    positionSeconds: integer("position_seconds").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    completed: integer("completed", { mode: "boolean" })
      .notNull()
      .default(false),
    lastPlayedAt: text("last_played_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.movieId] }),
    index("idx_watch_progress_user_recent").on(
      table.userId,
      table.lastPlayedAt,
    ),
  ],
);

export const watchlistItems = sqliteTable(
  "watchlist_items",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieSlug: text("movie_slug").notNull(),
    addedAt: text("added_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.movieSlug] }),
    index("idx_watchlist_user_added").on(table.userId, table.addedAt),
  ],
);

export const watchHistory = sqliteTable(
  "watch_history",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieSlug: text("movie_slug").notNull(),
    positionSeconds: integer("position_seconds").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    completed: integer("completed", { mode: "boolean" })
      .notNull()
      .default(false),
    lastPlayedAt: text("last_played_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.movieSlug] }),
    index("idx_watch_history_user_recent").on(table.userId, table.lastPlayedAt),
  ],
);

export const searchHistory = sqliteTable(
  "search_history",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    query: text("query").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_search_history_user_created").on(table.userId, table.createdAt),
  ],
);

export const viewerPreferences = sqliteTable("viewer_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  historyEnabled: integer("history_enabled", { mode: "boolean" })
    .notNull()
    .default(true),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const sponsors = sqliteTable("sponsors", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  websiteUrl: text("website_url").notNull(),
  status: text("status", { enum: ["ACTIVE", "PAUSED", "ARCHIVED"] })
    .notNull()
    .default("ACTIVE"),
  ...timestamps,
});

export const sponsorCampaigns = sqliteTable(
  "sponsor_campaigns",
  {
    id: text("id").primaryKey(),
    sponsorId: text("sponsor_id")
      .notNull()
      .references(() => sponsors.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    status: text("status", { enum: ["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"] })
      .notNull()
      .default("DRAFT"),
    startsAt: text("starts_at").notNull(),
    endsAt: text("ends_at").notNull(),
    priority: integer("priority").notNull().default(0),
    frequencyCap: integer("frequency_cap").notNull().default(3),
    targetingJson: text("targeting_json").notNull().default("{}"),
    ...timestamps,
  },
  (table) => [
    index("idx_campaigns_delivery").on(
      table.status,
      table.startsAt,
      table.endsAt,
      table.priority,
    ),
  ],
);

export const adCreatives = sqliteTable(
  "ad_creatives",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => sponsorCampaigns.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    headline: text("headline").notNull(),
    body: text("body").notNull(),
    imageUrl: text("image_url"),
    destinationUrl: text("destination_url").notNull(),
    status: text("status", { enum: ["DRAFT", "ACTIVE", "REJECTED"] })
      .notNull()
      .default("DRAFT"),
    ...timestamps,
  },
  (table) => [
    index("idx_creatives_campaign_status").on(table.campaignId, table.status),
  ],
);

export const adPlacements = sqliteTable(
  "ad_placements",
  {
    id: text("id").primaryKey(),
    key: text("key").notNull().unique(),
    name: text("name").notNull(),
    surface: text("surface", {
      enum: [
        "HOME_BANNER",
        "HOME_RAIL",
        "CATEGORY",
        "MOVIE_DETAIL",
        "PLAYER_COMPANION",
        "PREROLL",
        "POSTROLL",
      ],
    }).notNull(),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
    campaignId: text("campaign_id").references(() => sponsorCampaigns.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    index("idx_placements_surface_enabled").on(table.surface, table.enabled),
  ],
);

export const adEvents = sqliteTable(
  "ad_events",
  {
    id: text("id").primaryKey(),
    placementId: text("placement_id")
      .notNull()
      .references(() => adPlacements.id, { onDelete: "cascade" }),
    creativeId: text("creative_id")
      .notNull()
      .references(() => adCreatives.id, { onDelete: "cascade" }),
    type: text("type", {
      enum: ["IMPRESSION", "CLICK", "PLAYBACK_START", "PLAYBACK_COMPLETE"],
    }).notNull(),
    viewerHash: text("viewer_hash").notNull(),
    bucket: text("bucket").notNull(),
    occurredAt: text("occurred_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("idx_ad_events_dedupe").on(
      table.placementId,
      table.creativeId,
      table.type,
      table.viewerHash,
      table.bucket,
    ),
    index("idx_ad_events_reporting").on(table.occurredAt, table.type),
  ],
);

export const playbackSessions = sqliteTable(
  "playback_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    startupMs: integer("startup_ms"),
    bufferingEvents: integer("buffering_events").notNull().default(0),
    fatalErrorCode: text("fatal_error_code"),
    startedAt: text("started_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    endedAt: text("ended_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_playback_sessions_movie_started").on(
      table.movieId,
      table.startedAt,
    ),
    index("idx_playback_sessions_user_started").on(
      table.userId,
      table.startedAt,
    ),
  ],
);

export const playbackMarkers = sqliteTable(
  "playback_markers",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    kind: text("kind", {
      enum: ["INTRO", "RECAP", "CREDITS"],
    }).notNull(),
    startSeconds: integer("start_seconds").notNull(),
    endSeconds: integer("end_seconds").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("idx_playback_markers_movie_kind").on(
      table.movieId,
      table.kind,
    ),
  ],
);

export const contentReports = sqliteTable(
  "content_reports",
  {
    id: text("id").primaryKey(),
    movieSlug: text("movie_slug").notNull(),
    movieId: text("movie_id").references(() => movies.id, {
      onDelete: "set null",
    }),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => users.id),
    category: text("category", {
      enum: [
        "COPYRIGHT",
        "INAPPROPRIATE",
        "INCORRECT_METADATA",
        "PLAYBACK_TECHNICAL",
        "OTHER",
      ],
    }).notNull(),
    description: text("description").notNull(),
    status: text("status", {
      enum: ["OPEN", "TRIAGED", "RESOLVED", "DISMISSED"],
    })
      .notNull()
      .default("OPEN"),
    ...timestamps,
  },
  (table) => [
    index("idx_content_reports_queue").on(table.status, table.createdAt),
    index("idx_content_reports_movie").on(table.movieSlug, table.status),
    index("idx_content_reports_reporter").on(table.reporterId, table.createdAt),
  ],
);

export const moderationCases = sqliteTable(
  "moderation_cases",
  {
    id: text("id").primaryKey(),
    reportId: text("report_id").references(() => contentReports.id, {
      onDelete: "set null",
    }),
    movieSlug: text("movie_slug").notNull(),
    movieId: text("movie_id").references(() => movies.id, {
      onDelete: "set null",
    }),
    assignedTo: text("assigned_to").references(() => users.id, {
      onDelete: "set null",
    }),
    type: text("type", {
      enum: ["RIGHTS", "CONTENT", "TECHNICAL", "TAKEDOWN"],
    }).notNull(),
    priority: text("priority", {
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    })
      .notNull()
      .default("MEDIUM"),
    status: text("status", {
      enum: ["OPEN", "IN_REVIEW", "ACTIONED", "CLOSED"],
    })
      .notNull()
      .default("OPEN"),
    previousMovieState: text("previous_movie_state"),
    decision: text("decision").notNull().default(""),
    openedAt: text("opened_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    resolvedAt: text("resolved_at"),
    ...timestamps,
  },
  (table) => [
    index("idx_moderation_cases_queue").on(
      table.status,
      table.priority,
      table.openedAt,
    ),
    index("idx_moderation_cases_movie").on(table.movieSlug, table.status),
    uniqueIndex("idx_moderation_cases_report").on(table.reportId),
  ],
);

export const moderationActions = sqliteTable(
  "moderation_actions",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id")
      .notNull()
      .references(() => moderationCases.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => users.id),
    action: text("action", {
      enum: [
        "OPENED",
        "TRIAGED",
        "SUSPENDED",
        "RESTORED",
        "RESOLVED",
        "DISMISSED",
        "NOTE",
      ],
    }).notNull(),
    fromState: text("from_state"),
    toState: text("to_state"),
    note: text("note").notNull().default(""),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_moderation_actions_case_time").on(table.caseId, table.createdAt),
  ],
);

export const rightsReviews = sqliteTable(
  "rights_reviews",
  {
    id: text("id").primaryKey(),
    movieId: text("movie_id")
      .notNull()
      .references(() => movies.id, { onDelete: "cascade" }),
    reviewerId: text("reviewer_id")
      .notNull()
      .references(() => users.id),
    status: text("status", {
      enum: ["PENDING", "APPROVED", "REJECTED", "EXPIRED"],
    })
      .notNull()
      .default("PENDING"),
    findings: text("findings").notNull().default(""),
    reviewedAt: text("reviewed_at"),
    nextReviewAt: text("next_review_at"),
    ...timestamps,
  },
  (table) => [
    index("idx_rights_reviews_queue").on(table.status, table.nextReviewAt),
    index("idx_rights_reviews_movie").on(table.movieId, table.createdAt),
  ],
);

export const rateLimitBuckets = sqliteTable(
  "rate_limit_buckets",
  {
    key: text("key").primaryKey(),
    scope: text("scope").notNull(),
    subjectHash: text("subject_hash").notNull(),
    windowStartedAt: text("window_started_at").notNull(),
    expiresAt: text("expires_at").notNull(),
    count: integer("count").notNull().default(1),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_rate_limit_expiry").on(table.expiresAt),
    index("idx_rate_limit_subject_scope").on(table.subjectHash, table.scope),
  ],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    outcome: text("outcome", {
      enum: ["SUCCESS", "DENIED", "FAILURE"],
    }).notNull(),
    metadataJson: text("metadata_json").notNull().default("{}"),
    requestId: text("request_id"),
    ipHash: text("ip_hash"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_audit_logs_target").on(table.targetType, table.targetId),
    index("idx_audit_logs_actor_created").on(table.actorId, table.createdAt),
  ],
);
