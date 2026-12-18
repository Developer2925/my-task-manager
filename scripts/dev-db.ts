// Local MongoDB for development. Data persists in .data/mongo. Port 27017.
import { MongoMemoryServer } from "mongodb-memory-server";
import { mkdirSync } from "node:fs";
import path from "node:path";

async function main() {
  const dbPath = path.resolve(process.cwd(), ".data/mongo");
  mkdirSync(dbPath, { recursive: true });
  const server = await MongoMemoryServer.create({ instance: { port: 27017, dbPath, storageEngine: "wiredTiger" } });
  console.log(`mongo up: ${server.getUri()}my-task-manager`);
  process.on("SIGINT", async () => {
    await server.stop();
    process.exit(0);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
