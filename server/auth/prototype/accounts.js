// Local design fixture only. No HTTP handlers or production connections.
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";

export function createAccountPrototype({ getOwnerId = () => undefined } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE accounts (
      id TEXT PRIMARY KEY NOT NULL,
      blocked INTEGER NOT NULL DEFAULT 0 CHECK (blocked IN (0,1))
    );
    CREATE TABLE identities (
      provider TEXT NOT NULL CHECK (provider IN ('discord','battlenet')),
      subject TEXT NOT NULL,
      account TEXT NOT NULL REFERENCES accounts(id),
      PRIMARY KEY(provider,subject),
      UNIQUE(account,provider)
    );
    CREATE TABLE guilds (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL
    );
    CREATE TABLE memberships (
      guild TEXT NOT NULL REFERENCES guilds(id),
      account TEXT NOT NULL REFERENCES accounts(id),
      role TEXT NOT NULL CHECK (role IN ('member','admin')),
      PRIMARY KEY(guild,account)
    );
  `);

  function atomic(operation) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = operation();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  function active(id) {
    return typeof id === "string" &&
      !!db.prepare("SELECT 1 FROM accounts WHERE id=? AND blocked=0").get(id);
  }
  function requireOwner(actor) {
    if (!active(actor) || actor !== getOwnerId()) throw new Error("Owner required");
  }
  function membership(guild, account) {
    return db.prepare("SELECT role FROM memberships WHERE guild=? AND account=?")
      .get(guild, account)?.role;
  }
  function grant(guild, account, role) {
    if (!active(account)) throw new Error("Inactive account");
    db.prepare("INSERT INTO memberships VALUES (?,?,?)").run(guild, account, role);
  }

  // Only a trusted provider adapter may supply this pair. Never accept it from a browser.
  function identityOwner(provider, subject) {
    if (!["discord", "battlenet"].includes(provider) ||
        typeof subject !== "string" || !subject.trim()) throw new Error("Invalid identity");
    return db.prepare("SELECT account FROM identities WHERE provider=? AND subject=?")
      .get(provider, subject)?.account;
  }
  const attach = db.prepare("INSERT INTO identities VALUES (?,?,?)");

  return {
    close: () => db.close(),
    signIn({ provider, subject }) {
      return atomic(() => {
        const id = identityOwner(provider, subject);
        if (id) {
          if (!active(id)) throw new Error("Inactive account");
          return id;
        }
        const account = randomUUID();
        db.prepare("INSERT INTO accounts(id) VALUES (?)").run(account);
        attach.run(provider, subject, account);
        return account;
      });
    },
    link(actor, { provider, subject }) {
      return atomic(() => {
        if (!active(actor)) throw new Error("Inactive account");
        const existing = identityOwner(provider, subject);
        if (existing === actor) return;
        if (existing || db.prepare("SELECT 1 FROM identities WHERE account=? AND provider=?")
          .get(actor, provider)) throw new Error("Identity conflict");
        attach.run(provider, subject, actor);
      });
    },
    unlink(actor, provider) {
      return atomic(() => {
        if (!active(actor)) throw new Error("Inactive account");
        db.prepare("DELETE FROM identities WHERE account=? AND provider=?").run(actor, provider);
        if (!db.prepare("SELECT 1 FROM identities WHERE account=?").get(actor)) {
          throw new Error("Keep one login");
        }
      });
    },
    createGuild(actor, name, firstAdmin) {
      requireOwner(actor);
      return atomic(() => {
        const id = randomUUID();
        db.prepare("INSERT INTO guilds VALUES (?,?)").run(id, name);
        grant(id, firstAdmin, "admin");
        return id;
      });
    },
    role(actor, guild) {
      if (!active(actor) || !db.prepare("SELECT 1 FROM guilds WHERE id=?").get(guild)) return null;
      return actor === getOwnerId() ? "owner" : membership(guild, actor) ?? null;
    },
    admitMember(actor, guild, account) {
      if (!active(actor) || (actor !== getOwnerId() && membership(guild, actor) !== "admin")) {
        throw new Error("Guild admin required");
      }
      grant(guild, account, "member");
    },
    setOfficer(actor, guild, account, enabled) {
      requireOwner(actor);
      if (typeof enabled !== "boolean" || !active(account) || !membership(guild, account)) {
        throw new Error("Invalid membership");
      }
      return atomic(() => {
        db.prepare("UPDATE memberships SET role=? WHERE guild=? AND account=?")
          .run(enabled ? "admin" : "member", guild, account);
        if (!db.prepare("SELECT 1 FROM memberships JOIN accounts ON accounts.id=memberships.account WHERE guild=? AND role='admin' AND blocked=0").get(guild)) {
          throw new Error("Keep an active officer");
        }
      });
    },
  };
}
