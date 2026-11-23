import { homedir } from "node:os";
import { join } from "node:path";

export default function fffDataPaths(): void {
  // GUI/RPC launchers may not inherit pi/flags.zsh. Set defaults in the factory,
  // before pi-fff resolves its environment during session_start.
  const dataDir = join(homedir(), ".local", "share", "fff");
  process.env.FFF_FRECENCY_DB ??= join(dataDir, "frecency");
  process.env.FFF_HISTORY_DB ??= join(dataDir, "history");
}
