import type { PluginClientContext } from "@getpaseo/plugin/client";
import { ApplyDefaultBase } from "./client/apply-default-base";
import { BaseManagement } from "./client/base-management";
import { BranchCleanup } from "./client/branch-cleanup";
import { messages } from "./client/i18n";

export default function contribute(client: PluginClientContext) {
  const removeItem = client.addNewWorkspaceItem({ id: "apply-default-base", Component: ApplyDefaultBase });
  const removeScreen = client.addSettingsScreen({
    id: "bases",
    title: messages.message("bases.title"),
    icon: "GitBranch",
    Component: BaseManagement,
  });
  const removeCleanup = client.addSettingsScreen({
    id: "cleanup",
    title: messages.message("cleanup.title"),
    icon: "Trash2",
    Component: BranchCleanup,
  });
  // One Command Center item per settings tab; Paseo titles the section with the plugin id.
  const removeBasesCommand = client.addCommandCenterItem({
    id: "open-bases",
    context: "global",
    title: messages.message("bases.title"),
    icon: "GitBranch",
    keywords: ["Branch+"],
    onSelect: ({ openSettings }) => openSettings("bases"),
  });
  const removeCleanupCommand = client.addCommandCenterItem({
    id: "clean-up-branches",
    context: "global",
    title: messages.message("cleanup.title"),
    icon: "Trash2",
    keywords: ["Branch+"],
    onSelect: ({ openSettings }) => openSettings("cleanup"),
  });
  return () => {
    removeItem();
    removeScreen();
    removeCleanup();
    removeBasesCommand();
    removeCleanupCommand();
  };
}
