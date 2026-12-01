import type { RpcInput } from "@getpaseo/plugin";
import { execCommand, type PluginHandlerContext } from "@getpaseo/plugin/server";
import type { RemoteBranch, branchesListRpc } from "../shared/branches";

/** Git prints `%00` as a NUL byte; a literal NUL is not allowed in a process argument. */
const FIELD = "\u0000";

export async function resolveProject(paseo: PluginHandlerContext["paseo"], projectId: string) {
  const { projects } = await paseo.projects.list();
  const project = projects.find((entry) => entry.projectId === projectId);
  if (!project) throw new Error(`Unknown project: ${projectId}`);
  return project;
}

export async function listRemoteBranches(
  { projectId }: RpcInput<typeof branchesListRpc>,
  { paseo }: PluginHandlerContext,
): Promise<{ branches: RemoteBranch[] }> {
  const project = await resolveProject(paseo, projectId);
  if (project.projectKind !== "git") return { branches: [] };

  const { stdout } = await execCommand(
    "git",
    [
      "for-each-ref",
      "--sort=refname",
      "--format=%(refname)%00%(symref)",
      "refs/remotes",
    ],
    { cwd: project.projectRootPath, timeout: 10_000 },
  );

  const branches: RemoteBranch[] = [];
  for (const line of stdout.split("\n")) {
    if (!line) continue;
    const [ref, symref] = line.split(FIELD);
    if (!ref || symref || ref.endsWith("/HEAD")) continue;
    branches.push({ ref });
  }
  return { branches };
}
