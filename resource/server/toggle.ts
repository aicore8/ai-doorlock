import {
  aiLog,
  aiLogChannels,
  isNear,
  KeyedCooldowns,
  onClientCallback,
} from "@aicore8/lib/server";
import { fail, oneArg, readText } from "@aicore8/lib/shared";
import { centreOf, EVENTS } from "common/doors";
import { doors, locks } from "./doors";
import { held, mayUse, setLocked } from "./state";

aiLogChannels({ doors: { active: false } });

/** A door flips at most this often: each flip is a GlobalState write replicated to every player. */
export const DOOR_COOLDOWN_MS = 500;
export const flips = new KeyedCooldowns<string>();

onClientCallback(
  EVENTS.toggle,
  {
    args: oneArg((id) => readText(id, 64)),
    rate: { count: 2, windowMs: 1000 },
    lock: true,
  },
  (source, id) => {
    const door = doors.get(id);
    const c = door ? centreOf(door) : null;
    if (!door || !c || !isNear(source, c, door.distance + 1.5))
      return fail("DOOR_ERR_FAR");
    if (!mayUse(source, door)) return fail("DOOR_ERR_DENIED");
    if (held(id)) return fail("DOOR_ERR_HELD");
    if (!flips.take(id, DOOR_COOLDOWN_MS)) return fail("DOOR_ERR_BUSY");
    const locked = locks.get(id) !== true;
    setLocked(id, locked, source);
    aiLog("doors", `${locked ? "locked" : "unlocked"} ${id}`, { source });
    return { ok: true, locked };
  },
);
