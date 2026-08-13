import { normalizeSearchQuery, searchMovies } from "@/domain/discovery";
import { listUnifiedMovies } from "@/lib/discovery/catalog";
import { getCurrentUser } from "@/lib/auth/current-user";
import { rememberSearch } from "@/lib/discovery/repository";
import { rateLimitPolicies } from "@/domain/production-readiness";
import {
  enforceRateLimit,
  rateLimitResponse,
  requestSubject,
} from "@/lib/security/request";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const rate = await enforceRateLimit({
    policy: rateLimitPolicies.search,
    subject: requestSubject(request),
  });
  if (!rate.allowed) return rateLimitResponse(rate);
  const url = new URL(request.url);
  const query = normalizeSearchQuery(url.searchParams.get("q") ?? "");
  const movies = searchMovies(await listUnifiedMovies(), {
    query,
    genre: url.searchParams.get("genre") ?? undefined,
    language: url.searchParams.get("language") ?? undefined,
    year: Number(url.searchParams.get("year")) || undefined,
    runtime:
      (url.searchParams.get("runtime") as "short" | "medium" | "long" | null) ??
      undefined,
    sort:
      (url.searchParams.get("sort") as
        | "relevance"
        | "newest"
        | "title"
        | null) ?? "relevance",
  });
  if (query.length >= 2) {
    const user = await getCurrentUser();
    if (user) await rememberSearch(user.id, query);
  }
  return Response.json(
    {
      query,
      movies: movies.slice(0, 50),
      facets: {
        genres: [...new Set(movies.flatMap((m) => m.genres))].sort(),
        languages: [...new Set(movies.map((m) => m.originalLanguage))].sort(),
        years: [...new Set(movies.map((m) => m.year))].sort((a, b) => b - a),
      },
    },
    {
      headers: {
        "cache-control": query ? "private, no-store" : "public, max-age=60",
      },
    },
  );
}
