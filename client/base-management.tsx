import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useProject, useProjects, type PluginSurfaceProps, type ProjectRef } from "@getpaseo/plugin/client";
import { Icon, Modal, SettingsCard, SettingsRow, SettingsSection, useToast } from "@getpaseo/plugin/client/ui";
import { ORIGIN_MAIN } from "./apply-default-base";
import { useT } from "./i18n";
import { useBaseSettings, withBaseRef } from "./settings";

type Theme = PluginSurfaceProps["theme"];

/** `refs/remotes/origin/dev` -> `origin/dev`. */
function shortName(ref: string): string {
  return ref.replace(/^refs\/remotes\//, "");
}

export function Button({ theme, label, onPress, disabled, danger, testID }: {
  theme: Theme;
  label: string;
  onPress(): void;
  disabled?: boolean;
  danger?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: danger ? theme.colors.statusDanger : theme.colors.border,
        backgroundColor: danger ? theme.colors.statusDanger : theme.colors.surface1,
        opacity: disabled ? 0.5 : 1,
        alignItems: "center",
      }}
    >
      <Text style={{ color: danger ? theme.colors.accentForeground : theme.colors.foreground, fontSize: 13 }}>
        {label}
      </Text>
    </Pressable>
  );
}

interface RowProps {
  theme: Theme;
  projectId: string;
  baseRef: string;
  selected: boolean;
  busy: boolean;
  onToggle(): void;
  onReset(): void;
}

/** Row with the project's display name, or its ID when Paseo no longer knows the project. */
function NamedProjectRow(props: RowProps) {
  const ref = useProjects().find((project) => project.id === props.projectId);
  return ref ? <KnownProjectRow {...props} projectRef={ref} /> : <ProjectRow {...props} name={props.projectId} />;
}

function KnownProjectRow({ projectRef, ...props }: RowProps & { projectRef: ProjectRef }) {
  const name = useProject(projectRef, (project) => project.displayName);
  return <ProjectRow {...props} name={name || props.projectId} />;
}

function ProjectRow({ theme, projectId, name, baseRef, selected, busy, onToggle, onReset }: RowProps & { name: string }) {
  const t = useT();
  return (
    <SettingsRow label={name} hint={shortName(baseRef)} testID={`branch-plus-row-${projectId}`}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          accessibilityLabel={t("bases.select", { name })}
          onPress={onToggle}
          testID={`branch-plus-select-${projectId}`}
        >
          <Icon name={selected ? "SquareCheck" : "Square"} size={18} color={theme.colors.foregroundMuted} />
        </Pressable>
        <Button theme={theme} label={t("bases.reset")} onPress={onReset} disabled={busy} testID={`branch-plus-reset-${projectId}`} />
      </View>
    </SettingsRow>
  );
}

/** Lists projects whose remembered base is not `origin/main`; resets one, the selected, or all. */
export function BaseManagement({ theme, layout }: PluginSurfaceProps) {
  const t = useT();
  const toast = useToast();
  const settings = useBaseSettings();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [confirmAll, setConfirmAll] = useState(false);

  if (settings.status === "loading") return null;
  if (settings.status !== "ready") {
    return <Text style={{ color: theme.colors.statusDanger }}>{t("bases.loadFailed")}</Text>;
  }

  const entries = Object.entries(settings.values.projects).filter(([, entry]) => entry.baseRef !== ORIGIN_MAIN);
  const ids = entries.map(([projectId]) => projectId);
  const chosen = ids.filter((projectId) => selected.has(projectId));
  const busy = settings.saving;

  async function reset(projectIds: readonly string[]) {
    if (settings.status !== "ready") return;
    const next = projectIds.reduce((values, projectId) => withBaseRef(values, projectId, null), settings.values);
    if (await settings.save(next, settings.revision)) setSelected(new Set());
    else toast.error(t("bases.saveFailed"));
  }

  function toggle(projectId: string) {
    const next = new Set(selected);
    if (!next.delete(projectId)) next.add(projectId);
    setSelected(next);
  }

  // Phones: the header row is too narrow, so the buttons go above the card at equal width.
  const fill = layout.compact ? { flex: 1 } : undefined;
  const actions = entries.length > 0 && (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <View style={fill}>
        <Button theme={theme} label={t("bases.resetSelected")} onPress={() => void reset(chosen)} disabled={busy || chosen.length === 0} testID="branch-plus-reset-selected" />
      </View>
      <View style={fill}>
        <Button theme={theme} label={t("bases.resetAll")} onPress={() => setConfirmAll(true)} disabled={busy} testID="branch-plus-reset-all" />
      </View>
    </View>
  );

  return (
    <View>
      <SettingsSection title={t("bases.title")} info={t("bases.hint")} trailing={!layout.compact && actions} testID="branch-plus-bases">
        <View style={{ gap: 12 }}>
          {layout.compact && actions}
          <SettingsCard>
            {entries.length === 0 ? (
              <SettingsRow label={t("bases.emptyTitle")} hint={t("bases.emptyHint")} testID="branch-plus-empty" />
            ) : (
              entries.map(([projectId, entry]) => (
                <NamedProjectRow
                  key={projectId}
                  theme={theme}
                  projectId={projectId}
                  baseRef={entry.baseRef}
                  selected={selected.has(projectId)}
                  busy={busy}
                  onToggle={() => toggle(projectId)}
                  onReset={() => void reset([projectId])}
                />
              ))
            )}
          </SettingsCard>
        </View>
      </SettingsSection>
      <Modal title={t("bases.confirmTitle")} open={confirmAll} onOpenChange={setConfirmAll}>
        <Modal.Content>
          <Text style={{ color: theme.colors.foreground }}>{t("bases.confirmBody")}</Text>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
            <Button theme={theme} label={t("bases.cancel")} onPress={() => setConfirmAll(false)} testID="branch-plus-confirm-cancel" />
            <Button
              theme={theme}
              danger
              label={t("bases.resetAll")}
              disabled={busy}
              onPress={() => {
                setConfirmAll(false);
                void reset(ids);
              }}
              testID="branch-plus-confirm-reset-all"
            />
          </View>
        </Modal.Content>
      </Modal>
    </View>
  );
}
