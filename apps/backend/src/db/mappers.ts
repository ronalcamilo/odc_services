/**
 * Key-only case converters for pg row objects.
 *
 * NOTE: only top-level keys are remapped. Nested objects/arrays pass through
 * unchanged. If you need recursion, do it explicitly at the call site.
 */

export type Row<T> = T & Record<string, unknown>;

export function snakeToCamel(s: string): string {
  return s.replace(/_([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
}

export function camelToSnake(s: string): string {
  return s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

export function mapRow<T>(row: Record<string, unknown> | undefined): T | null {
  if (!row) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[snakeToCamel(k)] = v;
  }
  // any cast at the boundary: caller asserts the shape via T
  return out as unknown as T;
}

export function mapRows<T>(rows: Record<string, unknown>[]): T[] {
  return rows.map((r) => mapRow<T>(r) as T);
}
