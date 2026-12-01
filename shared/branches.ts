import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const remoteBranchSchema = z.object({
  /** Full ref, e.g. `refs/remotes/origin/main`. Pass this to `setBaseRef`. */
  ref: z.string(),
});

export type RemoteBranch = z.infer<typeof remoteBranchSchema>;

export const branchesListRpc = defineRpc({
  name: "branches.list",
  /** `projectId` is the project's ref id (`ProjectRef.id`); the server resolves its path. */
  input: z.object({ projectId: z.string().min(1) }),
  output: z.object({ branches: z.array(remoteBranchSchema) }),
});
