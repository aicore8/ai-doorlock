import {
  AdminWorld,
  allows,
  callAction,
  getPlayerData,
  GlobalGroup,
  input,
  inventory,
  lockpick,
  notify,
  onMembershipChange,
  onPlayerData,
  Points,
  stateBoolean,
} from "@aicore8/lib/client";
import { RecordObjects } from "@aicore8/lib/shared";
import { Locale } from "common";
import {
  centreOf,
  CODE_MAX,
  CODE_MIN,
  DOOR_PREFIX,
  EVENTS,
  isSwinging,
  LOCKPICK_ITEM,
  mayUseDoor,
  readDoor,
  type Door,
} from "common/doors";
import { DoorSystem } from "./doorSystem";

/** The server's rule (`mayUseDoor`) with this player's memberships, character and items. */
const mayUse = (door: Door): boolean =>
  mayUseDoor(door, allows, getPlayerData("character")?.citizenid, (item) =>
    inventory.hasItem(item),
  );
import { doorFound, promptAt } from "./promptAt";

const world = new AdminWorld(["doors"]);

const toggle = (id: string) =>
  callAction(EVENTS.toggle, [id], { fallback: "DOOR_ERR_FAR" });

/** A locked lockpick door this player may not open, while they carry a lockpick: they may pick it. */
const mayPick = (id: string, door: Door): boolean =>
  door.lockpick &&
  locks.get(id) === true &&
  !mayUse(door) &&
  inventory.hasItem(LOCKPICK_ITEM);

/** A keypad door this player may not open otherwise: they may enter its code. */
const mayCode = (door: Door): boolean => door.keypad && !mayUse(door);

/** Asks for the code; the server checks it (codes never reach clients). */
async function enterCode(id: string, door: Door): Promise<void> {
  const values = await input({
    title: Locale("DOOR_CODE_TITLE"),
    fields: [
      {
        name: "code",
        label: Locale("DOOR_CODE_FIELD"),
        type: "text",
        maxLength: CODE_MAX,
        placeholder: door.label,
      },
    ],
    confirm: Locale("DOOR_CODE_CONFIRM"),
  });
  const code = values?.code;
  if (typeof code !== "string" || code.length < CODE_MIN) return;
  await callAction(EVENTS.code, [id, code], { fallback: "DOOR_ERR_FAR" });
}

/** One pick try: the server opens it, the lib lockpick runs here, the server takes the result. */
async function pick(id: string): Promise<void> {
  if (!(await callAction(EVENTS.pickBegin, [id], { fallback: "DOOR_ERR_FAR" })))
    return;
  const result = await lockpick({ difficulty: "medium", pins: 2 });
  const reply = await callAction(EVENTS.pickResult, [id, result], {
    fallback: "DOOR_ERR_FAR",
  });
  if (reply?.opened === true) notify(Locale("DOOR_PICKED"), "success");
}

/**
 * Doors on this client: registered in the game's door system (so the lock holds even when the door is not streamed),
 * a point each (its label follows the lock), and the lock state from GlobalState (set at join, changes as they come).
 */
const locks = new GlobalGroup(DOOR_PREFIX, stateBoolean);

class Doors {
  private readonly points = new Points();
  private readonly system = new DoorSystem();
  /** One door's objects and point, rebuilt only when that record changes. */
  private readonly objects = new RecordObjects(
    world,
    "doors",
    readDoor,
    (id, door) => this.build(id, door),
  );

  refresh(id?: string): void {
    this.points.refresh(id);
  }

  records(): ReadonlyMap<string, Door> {
    return this.objects.records;
  }

  private build(id: string, door: Door): (() => void) | undefined {
    const centre = centreOf(door);
    if (!centre) return;
    const names = door.leaves.map((leaf, i) => {
      const name = `${id}:${i + 1}`;
      this.system.add(name, leaf, door.type);
      return name;
    });
    this.lock(id, door, locks.get(id) === true);
    this.points.add(id, {
      coords: centre,
      label: () =>
        mayPick(id, door)
          ? Locale("DOOR_PROMPT_PICK", door.label)
          : mayCode(door)
            ? Locale("DOOR_PROMPT_CODE", door.label)
            : Locale(
                locks.get(id) ? "DOOR_PROMPT_UNLOCK" : "DOOR_PROMPT_LOCK",
                door.label,
              ),
      icon: "door-closed",
      radius: door.distance,
      // The prompt sits on the door itself (tgiann-doorlock style), not in the right-hand list.
      world: () => promptAt(door, centre),
      // A locked door's point shows only to who passes its access rule (the server checks the same rule), or to
      // who can pick it, and only when the door's object is in the world.
      canShow: () =>
        (mayUse(door) || mayPick(id, door) || mayCode(door)) && doorFound(door),
      onPressed: () =>
        mayUse(door)
          ? toggle(id)
          : mayPick(id, door)
            ? pick(id)
            : enterCode(id, door),
    });
    return () => {
      for (const name of names) this.system.remove(name);
      this.points.remove(id);
    };
  }

  /** A lock change of a door (GlobalState). */
  apply(id: string, locked: boolean): void {
    const door = this.objects.records.get(id);
    if (door) this.lock(id, door, locked);
  }

  /** Locks or unlocks every object of the door the way its type locks. */
  private lock(id: string, door: Door, locked: boolean): void {
    door.leaves.forEach((_, i) =>
      this.system.setLocked(`${id}:${i + 1}`, locked, isSwinging(door.type)),
    );
  }
}

const doors = new Doors();
onMembershipChange(() => doors.refresh());
onPlayerData("character", () => doors.refresh());
// A key item gained or lost (its total crossed zero): only the doors that take that item are checked again.
inventory.onCount((item, count, previous) => {
  if (count > 0 === previous > 0) return;
  for (const [id, door] of doors.records())
    if (door.items.includes(item) || (item === LOCKPICK_ITEM && door.lockpick))
      doors.refresh(id);
});

locks.onChange((id, locked) => {
  doors.apply(id, locked === true);
  doors.refresh(id);
});
