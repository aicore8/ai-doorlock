import {
  aiLog,
  inventory,
  isNear,
  notify,
  onClientCallback,
  PlayerMap,
} from "@aicore8/lib/server";
import { fail, readText } from "@aicore8/lib/shared";
import { Locale } from "common";
import { centreOf, EVENTS, LOCKPICK_ITEM } from "common/doors";
import { doors, locks } from "./doors";
import { held, setLocked } from "./state";

/**
 * Picking a lockpick door (kora_doorlock's lockpick, GPL-3.0): the server opens a try for a locked, unheld door near
 * the player who carries a lockpick, the lib `lockpick` minigame runs on the client, and the result is taken only for
 * that door, from near it, after the time a real try takes. A broken pick is used up.
 */
const MIN_TRY_MS = 2000;
/** One open try per player: door and start time. */
const trying = new PlayerMap<{ id: string; at: number }>();

const nearDoor = (source: number, id: string) => {
  const door = doors.get(id);
  const c = door ? centreOf(door) : null;
  return door && c && isNear(source, c, door.distance + 1.5) ? door : null;
};

onClientCallback(
  EVENTS.pickBegin,
  {
    args: ([id]) => {
      const text = readText(id, 64);
      return text ? [text] : null;
    },
    rate: { count: 4, windowMs: 10_000 },
  },
  (source, id) => {
    const door = nearDoor(source, id);
    if (!door?.lockpick) return fail("DOOR_ERR_FAR");
    if (locks.get(id) !== true) return fail("DOOR_ERR_NOT_LOCKED");
    if (held(id)) return fail("DOOR_ERR_HELD");
    if (!inventory.hasItem(source, LOCKPICK_ITEM))
      return fail("DOOR_ERR_NO_PICK");
    trying.set(source, { id, at: GetGameTimer() });
    return { ok: true };
  },
);

onClientCallback(
  EVENTS.pickResult,
  {
    args: ([id, result]) => {
      const text = readText(id, 64);
      return text &&
        (result === "opened" || result === "broken" || result === "cancelled")
        ? [text, result]
        : null;
    },
    lock: true,
  },
  (source, id, result) => {
    const open = trying.get(source);
    trying.delete(source);
    if (!open || open.id !== id) return fail("DOOR_ERR_FAR");
    if (result === "broken") {
      inventory.removeItem(source, LOCKPICK_ITEM, 1);
      notify(source, Locale("DOOR_PICK_BROKE"), "error");
      return { ok: true, opened: false };
    }
    if (result !== "opened" || GetGameTimer() - open.at < MIN_TRY_MS)
      return { ok: true, opened: false };
    if (!nearDoor(source, id) || locks.get(id) !== true || held(id))
      return fail("DOOR_ERR_FAR");
    if (!inventory.hasItem(source, LOCKPICK_ITEM))
      return fail("DOOR_ERR_NO_PICK");
    setLocked(id, false, source);
    aiLog("doors", `picked ${id}`, { source });
    return { ok: true, opened: true };
  },
);
