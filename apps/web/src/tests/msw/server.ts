import { setupServer } from "msw/node";

export const server = setupServer();

export function withHandlers(...args: Parameters<typeof server.use>) {
  return () => server.use(...args);
}
