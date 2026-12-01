import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const localBranchSchema = z.object({
  /** Local branch name, e.g. `feat/old-thing`. */
  name: z.string(),
  subject: z.string(),
  /** Last commit date, Unix seconds. */
  date: z.number(),
  /** Reachable from `origin/main`. */
  merged: z.boolean(),
  /** `gone`: its upstream was deleted; `local`: never had an upstream; `tracked`: upstream still exists. */
  kind: z.enum(["gone", "local", "tracked"]),
  /** Upstream short name, e.g. `origin/feat/x`; empty for `local`. */
  upstream: z.string(),
  /** Worktree that has it checked out (the main checkout included), else `null`. */
  worktree: z.string().nullable(),
  /** Commits not in `origin/main`, for `local` branches; `null` otherwise or without `origin/main`. */
  ahead: z.number().nullable(),
});

export type LocalBranch = z.infer<typeof localBranchSchema>;

/** Only branches without a live upstream that no worktree uses can be deleted. */
export function isDeletable(branch: LocalBranch): boolean {
  return branch.kind !== "tracked" && !branch.worktree;
}

export const cleanupProjectSchema = z.object({
  projectId: z.string(),
  name: z.string(),
  branches: z.array(localBranchSchema),
});

export type CleanupProject = z.infer<typeof cleanupProjectSchema>;

/** Every local branch per Git project; the client offers only `isDeletable` ones for deletion. */
export const cleanupListRpc = defineRpc({
  name: "cleanup.list",
  input: z.object({}),
  output: z.object({ projects: z.array(cleanupProjectSchema) }),
});

/** Deletes the named branches of one project; the server only deletes current cleanup candidates. */
export const cleanupDeleteRpc = defineRpc({
  name: "cleanup.delete",
  input: z.object({ projectId: z.string().min(1), branches: z.array(z.string().min(1)).min(1) }),
  output: z.object({
    results: z.array(
      z.object({
        name: z.string(),
        /** `skipped`: no longer a cleanup candidate, left alone. */
        status: z.enum(["deleted", "skipped", "failed"]),
        error: z.string().optional(),
      }),
    ),
  }),
});
