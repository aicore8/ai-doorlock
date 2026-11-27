import {
  aiLog,
  isNear,
  onClientCallback,
  PlayerMap,
} from "@aicore8/lib/server";
import { fail, readText, record } from "@aicore8/lib/shared";
import { centreOf, CODE_MAX, EVENTS } from "common/doors";
import { doors, locks } from "./doors";
import { panel } from "./panel";
import { held, setLocked } from "./state";
import { DOOR_COOLDOWN_MS, flips } from "./toggle";

/**
 * Keypad doors (kora_doorlock passcode, GPL-3.0): anyone who knows the door's code may lock or unlock it. Codes live
 * in the panel's `codes` file (`sync: "admin"`), so a client never receives one; it only sends a guess, checked here.
 * Five wrong guesses in a minute lock the player out for a minute.
 */
const WRONG_MAX = 5;
const WRONG_WINDOW_MS = 60_000;
const wrong = new PlayerMap<{ count: number; since: number }>();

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
    const tries = wrong.get(source);
    if (tries && now - tries.since >= WRONG_WINDOW_MS) wrong.delete(source);
    else if (tries && tries.count >= WRONG_MAX)
      return fail("DOOR_ERR_CODE_WAIT");
    const code = codeOf(id);
    if (code === null || guess !== code) {
      const t = wrong.get(source) ?? { count: 0, since: now };
      t.count++;
      wrong.set(source, t);
      if (t.count === WRONG_MAX)
        aiLog("doors", `${WRONG_MAX} wrong codes at ${id}`, { source });
      return fail("DOOR_ERR_WRONG_CODE");
    }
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
