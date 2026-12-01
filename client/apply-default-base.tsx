import { useEffect, useRef, useState } from "react";
import { useNewWorkspace, useRpc } from "@getpaseo/plugin/client";
import { useToast } from "@getpaseo/plugin/client/ui";
import { branchesListRpc, type RemoteBranch } from "../shared/branches";
import { useT } from "./i18n";
import { savedBaseRef, useBaseSettings, withBaseRef } from "./settings";

export const ORIGIN_MAIN = "refs/remotes/origin/main";

/** Base to apply: the saved default if it still exists, else `origin/main`, else `null` (keep Paseo's). */
export function pickBaseRef(saved: string | null, branches: readonly RemoteBranch[]): string | null {
  const refs = new Set(branches.map((branch) => branch.ref));
  if (saved && refs.has(saved)) return saved;
  return refs.has(ORIGIN_MAIN) ? ORIGIN_MAIN : null;
}

/**
 * Applies the project's default base once per mount (the item remounts when project or host
 * changes). Waits for Paseo's own default, then replaces it unless the user picked a base first.
 * Remembers the user's remote-branch picks in Paseo's Base picker as the project's default
 * (`origin/main` clears it).
 */
export function ApplyDefaultBase() {
  const newWorkspace = useNewWorkspace();
  const settings = useBaseSettings();
  const listBranches = useRpc(branchesListRpc);
  const t = useT();
  const toast = useToast();

  const latest = useRef(newWorkspace);
  latest.current = newWorkspace;
  const started = useRef(false);

  const { project, isolation, baseRef } = newWorkspace;
  const settingsSettled = settings.status !== "loading";

  // Paseo's default is the first known base; any later change before we apply is the user's pick.
  const paseoDefault = useRef<string | null | undefined>(undefined);
  if (paseoDefault.current === undefined && baseRef) {
    paseoDefault.current = baseRef.type === "branch" ? baseRef.name : null;
  }

  // Last base seen (`null` for a change request), the base the plugin itself is applying, and
  // whether the user changed the base after Paseo's default (then the apply step never runs).
  const lastBase = useRef<string | null | undefined>(undefined);
  const ownPick = useRef<string | null>(null);
  const userPicked = useRef(false);

  // Latest pick not yet saved (`ref: null` clears the default), a save in flight, failed saves in a row.
  const pendingPick = useRef<{ projectId: string; ref: string | null } | null>(null);
  const saveInFlight = useRef(false);
  const saveFailures = useRef(0);
  const [saveRound, setSaveRound] = useState(0);

  useEffect(() => {
    if (!baseRef) return;
    const name = baseRef.type === "branch" ? baseRef.name : null;
    const previous = lastBase.current;
    lastBase.current = name;
    // Skip Paseo's initial default, unchanged bases and the plugin's own pick.
    if (previous === undefined || name === previous) return;
    if (name !== null && name === ownPick.current) {
      ownPick.current = null;
      return;
    }
    userPicked.current = true;
    if (name === null || !project || isolation !== "worktree") return;
    // Only remote-tracking refs: the apply step checks the saved ref against remote branches.
    // Paseo's picker doesn't mark local-only branches, so say why this pick isn't remembered.
    if (!name.startsWith("refs/remotes/")) {
      toast.show(t("bases.localOnly", { name: name.replace(/^refs\/heads\//, "") }), { variant: "info" });
      return;
    }
    pendingPick.current = { projectId: project.id, ref: name === ORIGIN_MAIN ? null : name };
    saveFailures.current = 0;
    // Runs on base changes only; project and isolation are read as of this render.
  }, [baseRef]);

  // Saves the latest pick once settings are ready, one save at a time against the current revision.
  useEffect(() => {
    const pick = pendingPick.current;
    if (!pick || saveInFlight.current || settings.status !== "ready") return;
    saveInFlight.current = true;
    void (async () => {
      const next = withBaseRef(settings.values, pick.projectId, pick.ref);
      const saved = await settings.save(next, settings.revision);
      if (!saved && ++saveFailures.current < 3) {
        // Revision conflict (another save won): reload, then retry with the current values.
        await settings.reload();
      } else {
        saveFailures.current = 0;
        if (pendingPick.current === pick) pendingPick.current = null;
      }
      saveInFlight.current = false;
      // Re-run this effect: a newer pick may be waiting.
      setSaveRound((round) => round + 1);
    })();
  }, [baseRef, settings, saveRound]);

  useEffect(() => {
    if (started.current || !project || !baseRef || !settingsSettled) return;
    if (isolation !== "worktree") return;
    // Waiting for a known default is the "once" point: a change-request base means skip for good.
    started.current = true;
    if (baseRef.type !== "branch" || baseRef.name !== paseoDefault.current) return;

    const initial = baseRef.name;
    const saved = settings.status === "ready" ? savedBaseRef(settings.values, project.id) : null;

    void (async () => {
      try {
        const { branches } = await listBranches({ projectId: project.id });
        const target = pickBaseRef(saved, branches);
        const current = latest.current;
        // The user picked something (base, isolation or project) while branches loaded.
        if (current.project?.id !== project.id || current.isolation !== "worktree") return;
        // The base already changed but the effect marking the pick has not run yet.
        if (current.baseRef?.type !== "branch" || current.baseRef.name !== initial) return;
        if (userPicked.current || !target || target === initial) return;
        ownPick.current = target;
        await current.setBaseRef({ type: "branch", name: target });
      } catch {
        ownPick.current = null;
        // RPC or setBaseRef failed: leave Paseo's default.
      }
    })();
  }, [project, isolation, baseRef, settingsSettled, settings, listBranches]);

  return null;
}
