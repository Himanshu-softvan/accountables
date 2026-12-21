import { api } from "./api";

export type SearchGroup = "organizations" | "contacts" | "deals";
export type SearchResults = Record<
  SearchGroup,
  Array<{ id: number; name: string }>
>;

export function searchRecords(term: string): Promise<SearchResults> {
  return api<SearchResults>(`/search?term=${encodeURIComponent(term)}`);
}
