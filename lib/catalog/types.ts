import type { PublicationState } from "@/domain/publication";

export type CatalogMovie = {
  id: string;
  slug: string;
  title: string;
  alternativeTitle?: string;
  shortDescription: string;
  synopsis: string;
  year: number;
  runtimeMinutes: number;
  contentRating: string;
  originalLanguage: string;
  image: string;
  poster: string;
  state: PublicationState;
  visibility: "PUBLIC" | "UNLISTED" | "PRIVATE";
  featured: boolean;
  publishedAt: string | null;
  expiresAt: string | null;
  rightsStart: string;
  rightsEnd: string | null;
  rightsOwner: string;
  licenseType: string;
  evidenceReference: string;
  genres: string[];
  tags: string[];
  people: {
    slug: string;
    name: string;
    creditType: "ACTOR" | "DIRECTOR" | "CREATOR";
    roleName: string;
  }[];
  studios: {
    slug: string;
    name: string;
    relationship: "STUDIO" | "DISTRIBUTOR";
    verified: boolean;
  }[];
};

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  displayStyle: "RAIL" | "GRID" | "FEATURE";
  visibility: "PUBLIC" | "PRIVATE";
  membershipMode: "MANUAL" | "RULE";
  sortOrder: number;
  movieSlugs: string[];
};

export type CatalogPerson = {
  id: string;
  slug: string;
  name: string;
  biography: string;
  portrait: string;
  countryCode: string;
};

export type CatalogStudio = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  verified: boolean;
  websiteUrl: string;
};
