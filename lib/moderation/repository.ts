import { and, desc, eq, lte, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  contentReports,
  moderationActions,
  moderationCases,
  movies,
  rightsRecords,
  rightsReviews,
} from "@/db/schema";
import {
  reportCaseType,
  restorePublicationState,
  type ReportCategory,
} from "@/domain/moderation";

export async function createContentReport(input: {
  reporterId: string;
  movieSlug: string;
  category: ReportCategory;
  description: string;
}) {
  const db = getDb();
  const [movie] = await db
    .select({ id: movies.id })
    .from(movies)
    .where(eq(movies.slug, input.movieSlug))
    .limit(1);
  const reportId = crypto.randomUUID();
  const caseId = crypto.randomUUID();
  await db.batch([
    db.insert(contentReports).values({
      id: reportId,
      movieSlug: input.movieSlug,
      movieId: movie?.id ?? null,
      reporterId: input.reporterId,
      category: input.category,
      description: input.description.trim(),
    }),
    db.insert(moderationCases).values({
      id: caseId,
      reportId,
      movieSlug: input.movieSlug,
      movieId: movie?.id ?? null,
      type: reportCaseType(input.category),
      priority: input.category === "COPYRIGHT" ? "CRITICAL" : "MEDIUM",
    }),
    db.insert(moderationActions).values({
      id: crypto.randomUUID(),
      caseId,
      actorId: input.reporterId,
      action: "OPENED",
      toState: "OPEN",
      note: "Report submitted",
    }),
  ]);
  return { reportId, caseId };
}

export async function listModerationDashboard(now = new Date()) {
  const db = getDb();
  const reviewCutoff = new Date(now.getTime() + 60 * 86400000).toISOString();
  const [reports, cases, actions, expiringRights, reviews] = await Promise.all([
    db
      .select()
      .from(contentReports)
      .where(ne(contentReports.status, "RESOLVED"))
      .orderBy(desc(contentReports.createdAt))
      .limit(100),
    db
      .select()
      .from(moderationCases)
      .where(ne(moderationCases.status, "CLOSED"))
      .orderBy(desc(moderationCases.openedAt))
      .limit(100),
    db
      .select()
      .from(moderationActions)
      .orderBy(desc(moderationActions.createdAt))
      .limit(200),
    db
      .select({
        movieId: movies.id,
        movieSlug: movies.slug,
        title: movies.canonicalTitle,
        expiresAt: rightsRecords.expiresAt,
        territoryMode: rightsRecords.territoryMode,
      })
      .from(rightsRecords)
      .innerJoin(movies, eq(movies.id, rightsRecords.movieId))
      .where(
        and(
          ne(movies.state, "ARCHIVED"),
          lte(rightsRecords.expiresAt, reviewCutoff),
        ),
      )
      .orderBy(rightsRecords.expiresAt)
      .limit(100),
    db
      .select()
      .from(rightsReviews)
      .orderBy(desc(rightsReviews.createdAt))
      .limit(100),
  ]);
  return {
    reports,
    cases: cases.map((item) => ({
      ...item,
      history: actions.filter((action) => action.caseId === item.id),
    })),
    expiringRights,
    rightsReviews: reviews,
  };
}

export type ModerationAction =
  | "SUSPEND"
  | "RESTORE"
  | "RESOLVE"
  | "DISMISS"
  | "NOTE";

export async function applyModerationAction(input: {
  caseId: string;
  actorId: string;
  action: ModerationAction;
  note: string;
}) {
  const db = getDb();
  const [moderationCase] = await db
    .select()
    .from(moderationCases)
    .where(eq(moderationCases.id, input.caseId))
    .limit(1);
  if (!moderationCase) throw new Error("CASE_NOT_FOUND");
  if (moderationCase.status === "CLOSED" && input.action !== "NOTE")
    throw new Error("CASE_ALREADY_CLOSED");

  const now = new Date().toISOString();
  const baseAction = {
    id: crypto.randomUUID(),
    caseId: input.caseId,
    actorId: input.actorId,
    note: input.note.trim().slice(0, 2000),
  };
  if (input.action === "SUSPEND" || input.action === "RESTORE") {
    if (!moderationCase.movieId) throw new Error("MANAGED_MOVIE_REQUIRED");
    const [movie] = await db
      .select({ state: movies.state })
      .from(movies)
      .where(eq(movies.id, moderationCase.movieId))
      .limit(1);
    if (!movie) throw new Error("MOVIE_NOT_FOUND");
    if (input.action === "SUSPEND") {
      if (movie.state === "BLOCKED") throw new Error("ALREADY_SUSPENDED");
      await db.batch([
        db
          .update(movies)
          .set({ state: "BLOCKED", updatedAt: now })
          .where(eq(movies.id, moderationCase.movieId)),
        db
          .update(moderationCases)
          .set({
            status: "ACTIONED",
            assignedTo: input.actorId,
            previousMovieState: movie.state,
            decision: input.note.trim(),
            updatedAt: now,
          })
          .where(eq(moderationCases.id, input.caseId)),
        db.insert(moderationActions).values({
          ...baseAction,
          action: "SUSPENDED",
          fromState: movie.state,
          toState: "BLOCKED",
        }),
        ...(moderationCase.reportId
          ? [
              db
                .update(contentReports)
                .set({ status: "TRIAGED", updatedAt: now })
                .where(eq(contentReports.id, moderationCase.reportId)),
            ]
          : []),
      ]);
      return { state: "BLOCKED" as const };
    }
    if (movie.state !== "BLOCKED") throw new Error("MOVIE_NOT_SUSPENDED");
    const restoredState = restorePublicationState(
      moderationCase.previousMovieState,
    );
    await db.batch([
      db
        .update(movies)
        .set({ state: restoredState, updatedAt: now })
        .where(eq(movies.id, moderationCase.movieId)),
      db
        .update(moderationCases)
        .set({ status: "IN_REVIEW", assignedTo: input.actorId, updatedAt: now })
        .where(eq(moderationCases.id, input.caseId)),
      db.insert(moderationActions).values({
        ...baseAction,
        action: "RESTORED",
        fromState: "BLOCKED",
        toState: restoredState,
      }),
    ]);
    return { state: restoredState };
  }

  const closed = input.action === "RESOLVE" || input.action === "DISMISS";
  await db.batch([
    db
      .update(moderationCases)
      .set({
        status: closed ? "CLOSED" : "IN_REVIEW",
        assignedTo: input.actorId,
        decision: closed ? input.note.trim() : moderationCase.decision,
        resolvedAt: closed ? now : null,
        updatedAt: now,
      })
      .where(eq(moderationCases.id, input.caseId)),
    db.insert(moderationActions).values({
      ...baseAction,
      action:
        input.action === "RESOLVE"
          ? "RESOLVED"
          : input.action === "DISMISS"
            ? "DISMISSED"
            : "NOTE",
      fromState: moderationCase.status,
      toState: closed ? "CLOSED" : "IN_REVIEW",
    }),
    ...(closed && moderationCase.reportId
      ? [
          db
            .update(contentReports)
            .set({
              status: input.action === "DISMISS" ? "DISMISSED" : "RESOLVED",
              updatedAt: now,
            })
            .where(eq(contentReports.id, moderationCase.reportId)),
        ]
      : []),
  ]);
  return { state: closed ? "CLOSED" : "IN_REVIEW" };
}

export async function reviewRights(input: {
  movieId: string;
  reviewerId: string;
  status: "APPROVED" | "REJECTED";
  findings: string;
  nextReviewAt?: string | null;
}) {
  const db = getDb();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const insertReview = db.insert(rightsReviews).values({
    id,
    movieId: input.movieId,
    reviewerId: input.reviewerId,
    status: input.status,
    findings: input.findings.trim().slice(0, 2000),
    reviewedAt: now,
    nextReviewAt: input.nextReviewAt ?? null,
  });
  if (input.status === "REJECTED") {
    await db.batch([
      insertReview,
      db
        .update(movies)
        .set({ state: "BLOCKED", updatedAt: now })
        .where(eq(movies.id, input.movieId)),
    ]);
  } else {
    await insertReview;
  }
  return { id, publicationSuspended: input.status === "REJECTED" };
}
