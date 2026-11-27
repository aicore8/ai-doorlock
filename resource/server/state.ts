import { inventory, online } from "@aicore8/lib/server";
import { mayUseDoor, type Door } from "common/doors";
import { doors, locks } from "./doors";

/**
 * Every lock change goes through `setLocked`: the linked door follows, an unlock arms the door's auto lock, and the
 * server event `ai-doorlock:changed (id, locked, source | null)` tells other scripts. Held doors (a heist or a scene
 * script's `HoldDoor`) refuse players until released; the state before the hold comes back on release or when the
 * holding script stops. Ideas from kora_doorlock (autolock, linked doors, characters, items; GPL-3.0) and WHIP's
 * held doors (`server/doors.lua`, LGPL-3.0).
 */
export const CHANGED_EVENT = "ai-doorlock:changed";

const autoLocks = new Map<string, ReturnType<typeof setTimeout>>();
const holds = new Map<string, { owner: string; before: boolean }>();

export function setLocked(
  id: string,
  locked: boolean,
  by: number | null,
  linked = true,
): void {
  const door = doors.get(id);
  if (!door) return;
  const timer = autoLocks.get(id);
  if (timer) clearTimeout(timer);
  autoLocks.delete(id);
  if (locks.get(id) !== locked) {
    locks.set(id, locked);
    emit(CHANGED_EVENT, id, locked, by);
  }
  if (!locked && door.autoLock > 0 && !holds.has(id))
    autoLocks.set(
      id,
      setTimeout(() => {
        autoLocks.delete(id);
        if (!holds.has(id)) setLocked(id, true, null, true);
      }, door.autoLock * 1000),
    );
  // A held linked door stays as its holder set it.
  if (
    linked &&
    door.linked &&
    door.linked !== id &&
    doors.has(door.linked) &&
    !holds.has(door.linked)
  )
    setLocked(door.linked, locked, by, false);
}

/** Whether a player may lock / unlock the door: its job / gang rule, its character list or a key item. */
export const mayUse = (source: number, door: Door): boolean =>
  mayUseDoor(
    door,
    (rule) => online.allows(source, rule),
    online.character(source)?.citizenid,
    (item) => inventory.hasItem(source, item),
  );

export const held = (id: string): boolean => holds.has(id);

export function hold(id: string, locked: boolean, owner: string): boolean {
  if (!doors.has(id)) return false;
  const current = holds.get(id);
  // Another script's hold is never taken over (its release and its stop would no longer free the door).
  if (current && current.owner !== owner) return false;
  holds.set(id, {
    owner,
    before: current ? current.before : locks.get(id) === true,
  });
  setLocked(id, locked, null);
  return true;
}

export function release(id: string, owner?: string): void {
  const h = holds.get(id);
  if (!h || (owner !== undefined && h.owner !== owner)) return;
  holds.delete(id);
  setLocked(id, h.before, null);
}

on("onResourceStop", (resource: string) => {
  for (const [id, h] of holds) if (h.owner === resource) release(id);
});
