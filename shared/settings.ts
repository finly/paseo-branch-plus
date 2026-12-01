import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const projectBaseSchema = z.object({
  /** Full remote-tracking ref, e.g. `refs/remotes/origin/dev`. Passed to `setBaseRef`. */
  baseRef: z.string().min(1),
});

export const baseSettingsSchema = z.object({
  /** Keyed by the project's ref id (`ProjectRef.id`). A missing entry means "use origin/main". */
  projects: z.record(z.string().min(1), projectBaseSchema).default({}),
});

export type BaseSettings = z.infer<typeof baseSettingsSchema>;

export const baseSettings = defineSettings({
  id: "base",
  scope: "host",
  version: 1,
  schema: baseSettingsSchema,
  // Version 1 is the first schema; there is nothing older to convert.
  migrate: (values) => values,
});
