import { provideExport, registerExport } from "@aicore8/lib/server";
import { doors, locks } from "./doors";
import { hold, release, setLocked } from "./state";

/** Exports (own, and ox_doorlock's setDoorState / getDoor names under the name it `provide`s). */
const setState = (id: unknown, locked: unknown) => {
  if (typeof id === "string" && doors.has(id))
    setLocked(id, locked === true || locked === 1, null);
};
/** (id, locked): sets the door and keeps players from changing it until `ReleaseDoor` (or the calling script stops). */
registerExport(
  "HoldDoor",
  (id: unknown, locked: unknown) =>
    typeof id === "string" &&
    hold(id, locked !== false, GetInvokingResource() ?? "unknown"),
);
/** (id): ends the calling script's hold; the state from before the hold comes back. */
registerExport("ReleaseDoor", (id: unknown) => {
  if (typeof id === "string") release(id, GetInvokingResource() ?? "unknown");
});
registerExport("SetDoorState", setState);
registerExport(
  "IsLocked",
  (id: unknown) => typeof id === "string" && locks.get(id) === true,
);
provideExport("ox_doorlock", "setDoorState", setState);
provideExport("ox_doorlock", "getDoor", (id: unknown) => {
  const door = typeof id === "string" ? doors.get(id) : undefined;
  return door
    ? {
        id: door.id,
        name: door.label,
        state: locks.get(door.id) === true ? 1 : 0,
      }
    : null;
});
