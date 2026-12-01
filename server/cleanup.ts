import type { RpcInput } from "@getpaseo/plugin";
import { execCommand, type PluginHandlerContext } from "@getpaseo/plugin/server";
import { isDeletable, type LocalBranch, type cleanupDeleteRpc } from "../shared/cleanup";
import { resolveProject } from "./branches";

/** Git prints `%00` as a NUL byte; a literal NUL is not allowed in a process argument. */
const FIELD = "\u0000";
const ORIGIN_MAIN = "refs/remotes/origin/main";

function git(cwd: string, args: string[]) {
  return execCommand("git", args, { cwd, timeout: 10_000 });
}

/** All local branches with their upstream state and the worktree (main checkout included) using them. */
async function localBranches(cwd: string): Promise<LocalBranch[]> {
  const { stdout } = await git(cwd, [
    "for-each-ref",
    "--sort=refname",
    "--format=%(refname)%00%(upstream:short)%00%(upstream:track)%00%(worktreepath)%00%(committerdate:unix)%00%(subject)",
    "refs/heads",
  ]);
  // Fails when there is no origin/main; then nothing counts as merged and `ahead` stays null.
  const merged = await git(cwd, ["for-each-ref", `--merged=${ORIGIN_MAIN}`, "--format=%(refname)", "refs/heads"])
    .then(({ stdout }) => new Set(stdout.split("\n")))
    .catch(() => null);

  const branches: LocalBranch[] = [];
  for (const line of stdout.split("\n")) {
    const [ref, upstream = "", track, worktree, date, subject] = line.split(FIELD);
    if (!ref) continue;
    const kind = !upstream ? "local" : track === "[gone]" ? "gone" : "tracked";
    const ahead =
      kind === "local" && merged
        ? Number((await git(cwd, ["rev-list", "--count", `${ORIGIN_MAIN}..${ref}`])).stdout.trim())
        : null;
    branches.push({
      name: ref.replace(/^refs\/heads\//, ""),
      subject: subject ?? "",
      date: Number(date),
      merged: merged?.has(ref) ?? false,
      kind,
      upstream,
      worktree: worktree || null,
      ahead,
    });
  }
  return branches;
}

export async function listLocalBranches(_input: unknown, { paseo }: PluginHandlerContext) {
  const { projects } = await paseo.projects.list();
  const result = [];
  for (const project of projects) {
    if (project.projectKind !== "git") continue;
    const branches = await localBranches(project.projectRootPath).catch(() => []);
    const name = project.projectCustomName || project.projectDisplayName;
    result.push({ projectId: project.projectId, name, branches });
  }
  return { projects: result };
}

export async function deleteBranches(
  { projectId, branches }: RpcInput<typeof cleanupDeleteRpc>,
  { paseo }: PluginHandlerContext,
) {
  const project = await resolveProject(paseo, projectId);
  if (project.projectKind !== "git") throw new Error(`Not a Git project: ${projectId}`);
  const cwd = project.projectRootPath;
  // Re-check on the server: only branches without a live upstream that no worktree uses.
  const candidates = new Set((await localBranches(cwd)).filter(isDeletable).map((branch) => branch.name));

  const results = [];
  for (const name of branches) {
    if (!candidates.has(name)) {
      results.push({ name, status: "skipped" as const });
      continue;
    }
    try {
      // -D: squash-merged and never-pushed branches are not merged as far as Git knows; the user confirmed.
      await git(cwd, ["branch", "-D", "--", name]);
      results.push({ name, status: "deleted" as const });
    } catch (error) {
      const message = (error as { stderr?: string }).stderr?.trim().split("\n")[0] || String(error);
      results.push({ name, status: "failed" as const, error: message });
    }
  }
  return { results };
}
