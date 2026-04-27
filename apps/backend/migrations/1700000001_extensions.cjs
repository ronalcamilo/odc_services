/* eslint-disable camelcase */

// Extensions (citext, pgcrypto) are assumed to be pre-installed by a DBA /
// superuser. We only verify presence here so the deploy role does not need
// CREATE on the database. To install them once:
//   psql -d <db> -c "CREATE EXTENSION IF NOT EXISTS citext;"
//   psql -d <db> -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;"

exports.shorthands = undefined;

const REQUIRED = ["citext", "pgcrypto"];

exports.up = async (pgm) => {
  for (const name of REQUIRED) {
    pgm.sql(
      `DO $$
       BEGIN
         IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = '${name}') THEN
           RAISE EXCEPTION 'required extension % is not installed — install it as a superuser before running migrations', '${name}';
         END IF;
       END
       $$;`,
    );
  }
};

exports.down = () => {
  // Intentionally a no-op: extensions are managed outside of migrations.
};
