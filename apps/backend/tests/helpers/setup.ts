import "dotenv/config";

// Override DATABASE_URL with the test DB URL BEFORE any module imports env.
if (process.env.DATABASE_URL_TEST) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
}

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = "test";
}
