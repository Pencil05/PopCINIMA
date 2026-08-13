import type { Metadata } from "next";
import { HomeExperience } from "./components/HomeExperience";
import { movies, rails } from "./data/movies";

export const metadata: Metadata = {
  title: "Watch beyond the expected",
};

export default function Home() {
  return <HomeExperience movies={movies} rails={rails} />;
}
