import { env } from "./config/env.js";
import { createServer } from "./server.js";

async function main(): Promise<void> {
  const { httpServer } = await createServer();
  httpServer.listen(env.PORT, () => {
    console.log(`backend ready on http://localhost:${env.PORT}/graphql`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
