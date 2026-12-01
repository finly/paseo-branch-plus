import type { PluginServerContext } from "@getpaseo/plugin/server";
import { listRemoteBranches } from "./server/branches";
import { deleteBranches, listLocalBranches } from "./server/cleanup";
import { branchesListRpc } from "./shared/branches";
import { cleanupDeleteRpc, cleanupListRpc } from "./shared/cleanup";
import { baseSettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  server.registerSettings(baseSettings);
  server.handle(branchesListRpc, listRemoteBranches);
  server.handle(cleanupListRpc, listLocalBranches);
  server.handle(cleanupDeleteRpc, deleteBranches);
  return () => {};
}
