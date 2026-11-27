import { aiLog, isNear, onClientCallback, online } from "@aicore8/lib/server";
import { fail, readText, record } from "@aicore8/lib/shared";
import { centreOf, CODE_MAX, EVENTS } from "common/doors";
import { doors, locks } from "./doors";
import { panel } from "./panel";
import { held, setLocked } from "./state";
import { DOOR_COOLDOWN_MS, flips } from "./toggle";

/**
 * Keypad doors (kora_doorlock passcode, GPL-3.0): anyone who knows the door's code may lock or unlock it. Codes live
 * in the panel's `codes` file (`sync: "admin"`), so a client never receives one; it only sends a guess, checked here.
 * Five wrong guesses lock the character out for a minute (by citizenid: a reconnect does not reset it), and twenty
 * wrong guesses at one door from anyone close its keypad for ten minutes (many accounts cannot share the guessing).
 */
const PLAYER_MAX = 5;
const PLAYER_LOCK_MS = 60_000;
const DOOR_MAX = 20;
const DOOR_LOCK_MS = 600_000;

/** Wrong guesses inside the window that began at `first`, and the lockout's end (0 = none). */
interface Tries {
  count: number;
  first: number;
  until: number;
}
const byPlayer = new Map<string, Tries>();
const byDoor = new Map<string, Tries>();

const lockedOut = (map: Map<string, Tries>, key: string, now: number) =>
  (map.get(key)?.until ?? 0) > now;

/**
 * One wrong guess; true when it started a lockout. Guesses count inside a window as long as the lockout (a slip
 * now and then never adds up); stale entries are dropped once the map grows.
 */
function miss(
  map: Map<string, Tries>,
  key: string,
  max: number,
  ms: number,
  now: number,
): boolean {
  let tries = map.get(key);
  if (!tries || (tries.until <= now && now - tries.first > ms)) {
    if (map.size > 1000)
      for (const [k, t] of map)
        if (t.until <= now && now - t.first > ms) map.delete(k);
    tries = { count: 0, first: now, until: 0 };
    map.set(key, tries);
  }
  tries.count++;
  if (tries.count < max) return false;
  tries.count = 0;
  tries.first = now;
  tries.until = now + ms;
  return true;
}

/** The code set for a door, or null when it has none. */
function codeOf(id: string): string | null {
  for (const value of Object.values(panel.get("codes"))) {
    const v = record(value);
    if (v.door === id && typeof v.code === "string" && v.code !== "")
      return v.code;
  }
  return null;
}

onClientCallback(
  EVENTS.code,
  {
    args: ([id, code]) => {
      const door = readText(id, 64);
      const guess = readText(code, CODE_MAX);
      return door && guess ? [door, guess] : null;
    },
    rate: { count: 2, windowMs: 1000 },
    lock: true,
  },
  (source, id, guess) => {
    const door = doors.get(id);
    const c = door ? centreOf(door) : null;
    if (!door?.keypad || !c || !isNear(source, c, door.distance + 1.5))
      return fail("DOOR_ERR_FAR");
    const now = Date.now();
    const who = online.character(source)?.citizenid ?? `source:${source}`;
    if (lockedOut(byPlayer, who, now) || lockedOut(byDoor, id, now))
      return fail("DOOR_ERR_CODE_WAIT");
    const code = codeOf(id);
    if (code === null || guess !== code) {
      if (miss(byPlayer, who, PLAYER_MAX, PLAYER_LOCK_MS, now))
        aiLog("doors", `${PLAYER_MAX} wrong codes at ${id}`, { source });
      if (miss(byDoor, id, DOOR_MAX, DOOR_LOCK_MS, now))
        aiLog("doors", `keypad of ${id} closed: ${DOOR_MAX} wrong codes`, {
          source,
        });
      return fail("DOOR_ERR_WRONG_CODE");
    }
    byPlayer.delete(who);
    if (held(id)) return fail("DOOR_ERR_HELD");
    if (!flips.take(id, DOOR_COOLDOWN_MS)) return fail("DOOR_ERR_BUSY");
    const locked = locks.get(id) !== true;
    setLocked(id, locked, source);
    aiLog("doors", `${locked ? "locked" : "unlocked"} ${id} with its code`, {
      source,
    });
    return { ok: true, locked };
  },
);
