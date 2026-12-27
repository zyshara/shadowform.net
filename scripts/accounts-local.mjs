import "dotenv/config";
import { createPilot } from "../server/auth/pilot/app.js";
import { discordProvider, origin } from "../server/auth/pilot/discord.js";
import { startWorker } from "../server/auth/pilot/worker.js";

if (process.env.NODE_ENV === "production") throw new Error("Local development only");
const { DISCORD_CLIENT_ID: id, DISCORD_CLIENT_SECRET: secret } = process.env;
const provider = id && secret ? discordProvider(id, secret) : null;
const worker = await startWorker();
const server = createPilot({ provider, accounts: worker.accounts })
  .listen(3100, "127.0.0.1", () => console.log("Local Shadowform accounts:", origin));
server.on("error", error => {
  worker.close();
  throw error;
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => { server.close(); worker.close(); });
}
