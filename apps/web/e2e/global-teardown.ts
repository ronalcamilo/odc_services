import { pool } from "./_helpers";

export default async function globalTeardown(): Promise<void> {
  await pool.end();
}
