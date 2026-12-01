import { useSettings } from "@getpaseo/plugin/client";
import { baseSettings, type BaseSettings } from "../shared/settings";

/** Host-scoped per-project default bases. */
export function useBaseSettings() {
  return useSettings(baseSettings);
}

/** Saved default base ref for a project, or `null` when none is saved. */
export function savedBaseRef(values: BaseSettings, projectId: string): string | null {
  return values.projects[projectId]?.baseRef ?? null;
}

/** New settings document with the project's default set, or cleared when `baseRef` is `null`. */
export function withBaseRef(values: BaseSettings, projectId: string, baseRef: string | null): BaseSettings {
  const { [projectId]: _previous, ...rest } = values.projects;
  return { ...values, projects: baseRef ? { ...rest, [projectId]: { baseRef } } : rest };
}
