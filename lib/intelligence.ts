import type { Row } from "./model";
/** Optional, server-side only. Supply explicitly selected records after consent. */
export interface ReflectionProvider {
  reflect(request: {
    purpose: "weekly" | "monthly" | "goals" | "habits" | "career" | "deadlines";
    records: ReadonlyArray<
      Pick<Row, "kind" | "title" | "date" | "progress" | "body">
    >;
  }): Promise<{ summary: string; questions: string[] }>;
}
