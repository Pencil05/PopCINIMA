export type SearchDocument = {
  id: string;
  entity: "MOVIE" | "PERSON" | "STUDIO" | "CATEGORY";
  title: string;
  summary?: string;
};

export interface SearchProvider {
  search(
    query: string,
    options: { limit: number; cursor?: string },
  ): Promise<{ items: SearchDocument[]; nextCursor?: string }>;
  index(documents: readonly SearchDocument[]): Promise<void>;
  remove(ids: readonly string[]): Promise<void>;
}
