import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

export async function startWorker({ test = false } = {}) {
  const cwd = fileURLToPath(new URL("../../../../shadowform-strapi-accounts/", import.meta.url));
  const env = { NODE_ENV: test ? "test" : "development" };
  const owner = process.env.SF_PLANNER_OWNER_ID;
  if (!test && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(owner)) {
    env.SF_PLANNER_OWNER_ID = owner;
  }
  for (const key of ["PATH", "SystemRoot", "HOME", "USERPROFILE", "TEMP", "TMP", "APPDATA", "LOCALAPPDATA"]) {
    if (process.env[key]) env[key] = process.env[key];
  }
  const worker = fork("scripts/local-account-worker.js", [], { cwd, env, execArgv: [] });
  const pending = new Map();
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => worker.kill(), 60000);
    worker.on("error", reject);
    worker.on("exit", () => {
      clearTimeout(timer);
      const failure = new Error("Strapi worker stopped");
      reject(failure);
      for (const item of pending.values()) item.reject(failure);
      pending.clear();
    });
    worker.on("message", ({ ready, id, account, denied, conflict }) => {
      if (ready) {
        clearTimeout(timer);
        return resolve();
      }
      const item = pending.get(id);
      if (!item) return;
      pending.delete(id);
      if (conflict) item.resolve({ conflict: true });
      else if (account || denied) item.resolve(account ?? null);
      else item.reject(new Error("Account operation failed"));
    });
  });
  return {
    accounts(action, value) {
      if (!worker.connected) throw new Error("Account service offline");
      const id = randomUUID();
      let timeout;
      return new Promise((resolve, reject) => {
        timeout = setTimeout(() => reject(new Error("Account timeout")), 10000);
        pending.set(id, { resolve, reject });
        worker.send({ id, action, value });
      }).finally(() => {
        clearTimeout(timeout);
        pending.delete(id);
      });
    },
    close() {
      if (worker.connected) worker.disconnect();
    },
  };
}
