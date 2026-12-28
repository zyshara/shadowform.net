import "dotenv/config";
import { createPilot } from "../server/auth/pilot/app.js";
import { discordProvider, origin } from "../server/auth/pilot/discord.js";
import { startWorker } from "../server/auth/pilot/worker.js";
import { fetchForeverGuild } from "../server/auth/pilot/kden.js";
import { battleNetProvider } from "../server/auth/pilot/battlenet.js";

if (process.env.NODE_ENV === "production") throw new Error("Local development only");
const { DISCORD_CLIENT_ID: id, DISCORD_CLIENT_SECRET: secret } = process.env;
const provider = id && secret ? discordProvider(id, secret) : null;
const { BATTLENET_CLIENT_ID, BATTLENET_CLIENT_SECRET } = process.env;
const battlenet = BATTLENET_CLIENT_ID && BATTLENET_CLIENT_SECRET
  ? battleNetProvider(BATTLENET_CLIENT_ID, BATTLENET_CLIENT_SECRET) : null;
const worker = await startWorker();
const lookupGuild = name => fetchForeverGuild(name,BATTLENET_CLIENT_ID,BATTLENET_CLIENT_SECRET);
async function syncGuilds() {
  const list = await worker.accounts("guildList");
  if (!list.some(g=>g.key === "forever:us:35728")) list.push({key:"forever:us:35728",name:"KDEN"});
  for (const entry of list) {
    try {
      const guild = await lookupGuild(entry.name);
      if (guild.key !== entry.key) throw new Error("Guild ID changed");
      await worker.accounts("refreshGuild",{guild});
    } catch {
      console.warn("Roster sync failed for",entry.key);
    }
  }
}
async function refresh() {
  try { await syncGuilds(); }
  catch { console.warn("Unable to read registered guild list"); }
  finally { setTimeout(refresh,30*60*1000).unref(); }
}
if (battlenet) void refresh();
const server = createPilot({ provider, battlenet, lookupGuild, accounts: worker.accounts })
  .listen(3100, "127.0.0.1", () => console.log("Local Shadowform accounts:", origin));
server.on("error", error => {
  worker.close();
  throw error;
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => { server.close(); worker.close(); });
}
