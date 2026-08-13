export type Movie = {
  id: string;
  title: string;
  eyebrow: string;
  year: number;
  rating: string;
  runtime: string;
  match: number;
  genres: string[];
  synopsis: string;
  image: string;
  tone: string;
  progress?: number;
};

export const movies: Movie[] = [
  {
    id: "afterlight",
    title: "Afterlight",
    eyebrow: "PopMovie premiere",
    year: 2026,
    rating: "13+",
    runtime: "1h 54m",
    match: 98,
    genres: ["Sci-fi", "Mystery", "Drama"],
    synopsis:
      "When every streetlight in Meridian begins remembering the people beneath it, a night courier races sunrise to uncover whose memories are missing.",
    image: "/images/neon-avenue.jpg",
    tone: "ember",
    progress: 63,
  },
  {
    id: "blue-distance",
    title: "Blue Distance",
    eyebrow: "Quiet horizons",
    year: 2025,
    rating: "PG",
    runtime: "1h 38m",
    match: 94,
    genres: ["Drama", "Adventure"],
    synopsis:
      "Two estranged sisters map a coastline that will disappear with the next tide.",
    image: "/images/twilight-cliffs.jpg",
    tone: "ocean",
    progress: 27,
  },
  {
    id: "low-tide",
    title: "Low Tide",
    eyebrow: "New this week",
    year: 2026,
    rating: "16+",
    runtime: "1h 47m",
    match: 91,
    genres: ["Thriller", "Mystery"],
    synopsis:
      "A marine cartographer finds a second shoreline drawn beneath her hometown.",
    image: "/images/dark-ocean.jpg",
    tone: "midnight",
  },
  {
    id: "golden-hour",
    title: "The Last Golden Hour",
    eyebrow: "Staff pick",
    year: 2024,
    rating: "PG",
    runtime: "1h 31m",
    match: 89,
    genres: ["Romance", "Drama"],
    synopsis:
      "A photographer returns to the island where every sunset lasts exactly one minute longer.",
    image: "/images/golden-coast.jpg",
    tone: "gold",
  },
  {
    id: "edge-of-home",
    title: "The Edge of Home",
    eyebrow: "From Studio North",
    year: 2025,
    rating: "PG",
    runtime: "1h 42m",
    match: 87,
    genres: ["Documentary", "Nature"],
    synopsis:
      "Six families build new rituals along one of the world’s fastest-changing coastlines.",
    image: "/images/aerial-coast.jpg",
    tone: "jade",
  },
  {
    id: "chromatic-rain",
    title: "Chromatic Rain",
    eyebrow: "Audience favorite",
    year: 2025,
    rating: "16+",
    runtime: "2h 03m",
    match: 92,
    genres: ["Neo-noir", "Crime"],
    synopsis:
      "A sound engineer hears tomorrow’s crimes hidden inside the city’s rainfall.",
    image: "/images/neon-street.jpg",
    tone: "violet",
  },
];

export type Rail = {
  id: string;
  title: string;
  subtitle: string;
  movieIds: string[];
};

export const rails: Rail[] = [
  {
    id: "continue",
    title: "Continue watching",
    subtitle: "Pick up exactly where you left off",
    movieIds: ["afterlight", "blue-distance", "chromatic-rain", "low-tide"],
  },
  {
    id: "trending",
    title: "Trending tonight",
    subtitle: "Stories moving through PopMovie right now",
    movieIds: [
      "low-tide",
      "chromatic-rain",
      "golden-hour",
      "edge-of-home",
      "afterlight",
    ],
  },
  {
    id: "staff",
    title: "Made to linger",
    subtitle: "Handpicked films with something more to say",
    movieIds: [
      "golden-hour",
      "edge-of-home",
      "blue-distance",
      "afterlight",
      "chromatic-rain",
    ],
  },
];
