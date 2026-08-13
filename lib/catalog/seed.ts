import type {
  CatalogCategory,
  CatalogMovie,
  CatalogPerson,
  CatalogStudio,
} from "./types";

const common = {
  state: "PUBLISHED" as const,
  visibility: "PUBLIC" as const,
  publishedAt: "2026-08-01T00:00:00.000Z",
  expiresAt: null,
  rightsStart: "2026-01-01T00:00:00.000Z",
  rightsEnd: "2028-01-01T00:00:00.000Z",
  rightsOwner: "PopMovie Fictional Showcase",
  licenseType: "DEMONSTRATION_LICENSE",
  evidenceReference: "PM-DEMO-2026",
};

export const catalogPeople: CatalogPerson[] = [
  {
    id: "per_mira",
    slug: "mira-vale",
    name: "Mira Vale",
    biography:
      "A Bangkok-based performer known for intimate science-fiction dramas and physical storytelling.",
    portrait: "/images/neon-street.jpg",
    countryCode: "TH",
  },
  {
    id: "per_elias",
    slug: "elias-north",
    name: "Elias North",
    biography:
      "Director and visual essayist whose work explores memory, coastlines, and changing cities.",
    portrait: "/images/twilight-cliffs.jpg",
    countryCode: "GB",
  },
  {
    id: "per_nara",
    slug: "nara-sen",
    name: "Nara Sen",
    biography:
      "Actor and writer drawn to mysterious worlds grounded in human relationships.",
    portrait: "/images/golden-coast.jpg",
    countryCode: "SG",
  },
];

export const catalogStudios: CatalogStudio[] = [
  {
    id: "std_north",
    slug: "studio-north",
    name: "Studio North",
    description:
      "Independent films about people living at the edge of extraordinary landscapes.",
    image: "/images/aerial-coast.jpg",
    verified: true,
    websiteUrl: "https://example.com/studio-north",
  },
  {
    id: "std_meridian",
    slug: "meridian-pictures",
    name: "Meridian Pictures",
    description:
      "Original speculative cinema with bold sound and production design.",
    image: "/images/neon-avenue.jpg",
    verified: true,
    websiteUrl: "https://example.com/meridian",
  },
];

export const catalogMovies: CatalogMovie[] = [
  {
    id: "mov_afterlight",
    slug: "afterlight",
    title: "Afterlight",
    alternativeTitle: "Memories of Meridian",
    shortDescription:
      "A night courier follows a trail of memories before sunrise.",
    synopsis:
      "When every streetlight in Meridian begins remembering the people beneath it, a night courier races sunrise to uncover whose memories are missing—and why the city is trying to forget them.",
    year: 2026,
    runtimeMinutes: 114,
    contentRating: "13+",
    originalLanguage: "English",
    image: "/images/neon-avenue.jpg",
    poster: "/images/neon-street.jpg",
    featured: true,
    genres: ["Science Fiction", "Mystery", "Drama"],
    tags: ["Future city", "Memory", "Atmospheric"],
    people: [
      {
        slug: "mira-vale",
        name: "Mira Vale",
        creditType: "ACTOR",
        roleName: "Ari",
      },
      {
        slug: "elias-north",
        name: "Elias North",
        creditType: "DIRECTOR",
        roleName: "Director",
      },
    ],
    studios: [
      {
        slug: "meridian-pictures",
        name: "Meridian Pictures",
        relationship: "STUDIO",
        verified: true,
      },
    ],
    ...common,
  },
  {
    id: "mov_blue",
    slug: "blue-distance",
    title: "Blue Distance",
    shortDescription: "Two sisters map a coastline about to disappear.",
    synopsis:
      "Two estranged sisters map a coastline that will disappear with the next tide, rediscovering the language they shared as children.",
    year: 2025,
    runtimeMinutes: 98,
    contentRating: "PG",
    originalLanguage: "English",
    image: "/images/twilight-cliffs.jpg",
    poster: "/images/aerial-coast.jpg",
    featured: false,
    genres: ["Drama", "Adventure"],
    tags: ["Sisters", "Coast", "Quiet"],
    people: [
      {
        slug: "nara-sen",
        name: "Nara Sen",
        creditType: "ACTOR",
        roleName: "June",
      },
      {
        slug: "elias-north",
        name: "Elias North",
        creditType: "DIRECTOR",
        roleName: "Director",
      },
    ],
    studios: [
      {
        slug: "studio-north",
        name: "Studio North",
        relationship: "STUDIO",
        verified: true,
      },
    ],
    ...common,
  },
  {
    id: "mov_low_tide",
    slug: "low-tide",
    title: "Low Tide",
    shortDescription: "A map reveals a second shoreline beneath a hometown.",
    synopsis:
      "A marine cartographer finds a second shoreline drawn beneath her hometown and follows it into a mystery the sea has held for generations.",
    year: 2026,
    runtimeMinutes: 107,
    contentRating: "16+",
    originalLanguage: "Thai",
    image: "/images/dark-ocean.jpg",
    poster: "/images/twilight-cliffs.jpg",
    featured: false,
    genres: ["Thriller", "Mystery"],
    tags: ["Ocean", "Map", "Slow burn"],
    people: [
      {
        slug: "mira-vale",
        name: "Mira Vale",
        creditType: "ACTOR",
        roleName: "Lina",
      },
    ],
    studios: [
      {
        slug: "studio-north",
        name: "Studio North",
        relationship: "STUDIO",
        verified: true,
      },
    ],
    ...common,
  },
  {
    id: "mov_golden",
    slug: "golden-hour",
    title: "The Last Golden Hour",
    shortDescription: "An island sunset lasts one minute longer each day.",
    synopsis:
      "A photographer returns to the island where every sunset lasts exactly one minute longer and discovers who has been saving the light.",
    year: 2024,
    runtimeMinutes: 91,
    contentRating: "PG",
    originalLanguage: "English",
    image: "/images/golden-coast.jpg",
    poster: "/images/golden-coast.jpg",
    featured: false,
    genres: ["Romance", "Drama"],
    tags: ["Island", "Photography", "Hopeful"],
    people: [
      {
        slug: "nara-sen",
        name: "Nara Sen",
        creditType: "ACTOR",
        roleName: "May",
      },
    ],
    studios: [
      {
        slug: "studio-north",
        name: "Studio North",
        relationship: "STUDIO",
        verified: true,
      },
    ],
    ...common,
  },
  {
    id: "mov_edge",
    slug: "edge-of-home",
    title: "The Edge of Home",
    shortDescription: "Six families make new rituals along a changing coast.",
    synopsis:
      "An observant documentary following six families as they build new rituals along one of the world’s fastest-changing coastlines.",
    year: 2025,
    runtimeMinutes: 102,
    contentRating: "PG",
    originalLanguage: "English",
    image: "/images/aerial-coast.jpg",
    poster: "/images/twilight-cliffs.jpg",
    featured: false,
    genres: ["Documentary", "Nature"],
    tags: ["Climate", "Family", "Coast"],
    people: [
      {
        slug: "elias-north",
        name: "Elias North",
        creditType: "DIRECTOR",
        roleName: "Director",
      },
    ],
    studios: [
      {
        slug: "studio-north",
        name: "Studio North",
        relationship: "STUDIO",
        verified: true,
      },
    ],
    ...common,
  },
  {
    id: "mov_rain",
    slug: "chromatic-rain",
    title: "Chromatic Rain",
    shortDescription: "Tomorrow’s crimes hide inside the city’s rainfall.",
    synopsis:
      "A sound engineer hears tomorrow’s crimes hidden inside the city’s rainfall and must decide whether changing the future will erase the person she loves.",
    year: 2025,
    runtimeMinutes: 123,
    contentRating: "16+",
    originalLanguage: "Thai",
    image: "/images/neon-street.jpg",
    poster: "/images/neon-avenue.jpg",
    featured: false,
    genres: ["Neo-noir", "Crime"],
    tags: ["Rain", "Sound", "Future"],
    people: [
      {
        slug: "mira-vale",
        name: "Mira Vale",
        creditType: "ACTOR",
        roleName: "Sol",
      },
    ],
    studios: [
      {
        slug: "meridian-pictures",
        name: "Meridian Pictures",
        relationship: "STUDIO",
        verified: true,
      },
    ],
    ...common,
  },
];

export const catalogCategories: CatalogCategory[] = [
  {
    id: "cat_night",
    slug: "after-dark",
    name: "After Dark",
    description:
      "Nocturnal stories, neon mysteries, and cinema that comes alive after sunset.",
    displayStyle: "FEATURE",
    visibility: "PUBLIC",
    membershipMode: "MANUAL",
    sortOrder: 10,
    movieSlugs: ["afterlight", "chromatic-rain", "low-tide"],
  },
  {
    id: "cat_coast",
    slug: "edge-of-the-world",
    name: "Edge of the World",
    description: "Landscapes in motion and the people who call them home.",
    displayStyle: "RAIL",
    visibility: "PUBLIC",
    membershipMode: "MANUAL",
    sortOrder: 20,
    movieSlugs: ["blue-distance", "edge-of-home", "golden-hour"],
  },
];
