import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRpc, useTranslation, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import { Icon, Modal, SettingsCard, SettingsRow, SettingsSection } from "@getpaseo/plugin/client/ui";
import { cleanupDeleteRpc, cleanupListRpc, isDeletable, type CleanupProject as Project, type LocalBranch } from "../shared/cleanup";
import { Button } from "./base-management";
import { messages } from "./i18n";

type Theme = PluginSurfaceProps["theme"];
interface Outcome {
  key: string;
  label: string;
  error: string;
}

/** Selection key; NUL can't appear in a project ID or branch name. */
const keyOf = (projectId: string, branch: string) => `${projectId}\u0000${branch}`;

function Checkbox({ theme, checked, disabled, label, text, onPress, testID }: {
  theme: Theme;
  checked: boolean;
  disabled?: boolean;
  label: string;
  /** Visible text before the box. */
  text?: string;
  onPress(): void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={{ flexDirection: "row", alignItems: "center", gap: 8, opacity: disabled ? 0.4 : 1 }}
    >
      {text && <Text style={{ color: theme.colors.foregroundMuted, fontSize: 13 }}>{text}</Text>}
      <Icon name={checked ? "SquareCheck" : "Square"} size={18} color={theme.colors.foregroundMuted} />
    </Pressable>
  );
}

/** Group label inside a project card, lined up with the rows. */
function GroupLabel({ theme, text }: { theme: Theme; text: string }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: theme.colors.surface2 }}>
      <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12, fontWeight: "600" }}>{text}</Text>
    </View>
  );
}

/**
 * Local branches per project. Branches whose upstream is gone or that were never pushed can be
 * deleted (after confirmation); branches in use or still on a remote are shown disabled.
 */
export function BranchCleanup({ theme, layout }: PluginSurfaceProps) {
  const { t, locale } = useTranslation(messages);
  const list = useRpc(cleanupListRpc);
  const remove = useRpc(cleanupDeleteRpc);
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState<number | null>(null);
  const [failures, setFailures] = useState<Outcome[]>([]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  async function load() {
    try {
      const result = await list({});
      setProjects(result.projects);
      // A single project starts open; with more, the page stays one row per project.
      if (result.projects.length === 1) setExpanded(new Set([result.projects[0]!.projectId]));
      // Nothing is preselected: every deletion is an explicit pick.
      setSelected(new Set());
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (loadFailed) return <Text style={{ color: theme.colors.statusDanger }}>{t("cleanup.loadFailed")}</Text>;
  if (!projects) return null;

  const deletableKeys = (p: Project) => p.branches.filter(isDeletable).map((b) => keyOf(p.projectId, b.name));
  const allKeys = projects.flatMap(deletableKeys);
  const chosen = projects
    .map((p) => ({ project: p, names: p.branches.map((b) => b.name).filter((name) => selected.has(keyOf(p.projectId, name))) }))
    .filter((entry) => entry.names.length > 0);
  const count = chosen.reduce((sum, entry) => sum + entry.names.length, 0);

  function setKeys(keys: readonly string[], on: boolean) {
    const next = new Set(selected);
    for (const key of keys) {
      if (on) next.add(key);
      else next.delete(key);
    }
    setSelected(next);
  }

  function toggleExpanded(projectId: string) {
    const next = new Set(expanded);
    if (!next.delete(projectId)) next.add(projectId);
    setExpanded(next);
  }

  async function deleteSelected() {
    setConfirm(false);
    setBusy(true);
    let total = 0;
    const failed: Outcome[] = [];
    for (const { project, names } of chosen) {
      const label = (name: string) => `${project.name} / ${name}`;
      try {
        const { results } = await remove({ projectId: project.projectId, branches: names });
        for (const result of results) {
          if (result.status === "deleted") total += 1;
          else {
            const error = result.status === "skipped" ? t("cleanup.skipped") : (result.error ?? "");
            failed.push({ key: keyOf(project.projectId, result.name), label: label(result.name), error });
          }
        }
      } catch (error) {
        for (const name of names) failed.push({ key: keyOf(project.projectId, name), label: label(name), error: String(error) });
      }
    }
    setDeleted(total);
    setFailures(failed);
    await load();
    setBusy(false);
  }

  const allSelected = allKeys.length > 0 && allKeys.every((key) => selected.has(key));
  const allExpanded = projects.every((p) => expanded.has(p.projectId));
  function note(branch: LocalBranch): string {
    if (branch.worktree) return t("cleanup.inUse", { path: branch.worktree });
    if (branch.kind === "tracked") return t("cleanup.onRemote", { upstream: branch.upstream });
    if (branch.kind === "gone") return branch.merged ? t("cleanup.merged") : t("cleanup.notMerged");
    if (branch.ahead === null) return t("cleanup.neverPushed");
    return branch.merged ? t("cleanup.localMerged") : t("cleanup.localAhead", { count: branch.ahead });
  }

  const expandButton = (
    <Button
      theme={theme}
      label={allExpanded ? t("cleanup.collapseAll") : t("cleanup.expandAll")}
      onPress={() => setExpanded(new Set(allExpanded ? [] : projects.map((p) => p.projectId)))}
      testID="branch-plus-cleanup-expand-all"
    />
  );
  const selectButton = (
    <Button
      theme={theme}
      label={allSelected ? t("cleanup.clearSelection") : t("cleanup.selectAll")}
      onPress={() => setKeys(allKeys, !allSelected)}
      disabled={allKeys.length === 0}
      testID="branch-plus-cleanup-select-all"
    />
  );
  const deleteButton = (
    <Button
      theme={theme}
      danger
      label={t("cleanup.deleteSelected", { count })}
      onPress={() => setConfirm(true)}
      disabled={busy || count === 0}
      testID="branch-plus-cleanup-delete"
    />
  );
  // Phones: two equal buttons on one row, then a full-width delete; the header row is too narrow.
  const actions =
    projects.length === 0 ? null : layout.compact ? (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>{expandButton}</View>
          <View style={{ flex: 1 }}>{selectButton}</View>
        </View>
        {deleteButton}
      </View>
    ) : (
      <View style={{ flexDirection: "row", gap: 8 }}>
        {expandButton}
        {selectButton}
        {deleteButton}
      </View>
    );

  return (
    <View>
      <SettingsSection
        title={t("cleanup.title")}
        info={t("cleanup.hint")}
        trailing={!layout.compact && actions}
        testID="branch-plus-cleanup"
      >
        <View style={{ gap: 12 }}>
          {layout.compact && actions}
          {deleted !== null && (
            <SettingsCard testID="branch-plus-cleanup-result">
              <SettingsRow label={t("cleanup.deleted", { count: deleted })} />
              {failures.map((failure) => (
                <SettingsRow key={failure.key} label={failure.label} error={failure.error} />
              ))}
            </SettingsCard>
          )}
          {allKeys.length === 0 && (
            <SettingsCard>
              <SettingsRow label={t("cleanup.emptyTitle")} hint={t("cleanup.emptyHint")} testID="branch-plus-cleanup-empty" />
            </SettingsCard>
          )}
          {projects.map((project) => {
            const keys = deletableKeys(project);
            const picked = keys.filter((key) => selected.has(key)).length;
            const open = expanded.has(project.projectId);
            const groups = [
              { label: t("cleanup.groupGone"), kept: false, branches: project.branches.filter((b) => isDeletable(b) && b.kind === "gone") },
              { label: t("cleanup.groupLocal"), kept: false, branches: project.branches.filter((b) => isDeletable(b) && b.kind === "local") },
              { label: t("cleanup.groupKept"), kept: true, branches: project.branches.filter((b) => !isDeletable(b)) },
            ].filter((group) => group.branches.length > 0);
            return (
              <SettingsCard key={project.projectId} testID={`branch-plus-cleanup-card-${project.projectId}`}>
                <SettingsRow
                  label={project.name}
                  hint={keys.length > 0 ? t("cleanup.summary", { selected: picked, count: keys.length }) : t("cleanup.nothingToDelete")}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                    {keys.length > 0 && (
                      <Checkbox
                        theme={theme}
                        checked={picked === keys.length}
                        label={t("cleanup.selectProject", { name: project.name })}
                        text={t("cleanup.selectAll")}
                        onPress={() => setKeys(keys, picked !== keys.length)}
                        testID={`branch-plus-cleanup-project-${project.projectId}`}
                      />
                    )}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t(open ? "cleanup.collapse" : "cleanup.expand", { name: project.name })}
                      onPress={() => toggleExpanded(project.projectId)}
                      testID={`branch-plus-cleanup-toggle-${project.projectId}`}
                    >
                      <Icon name={open ? "ChevronDown" : "ChevronRight"} size={18} color={theme.colors.foregroundMuted} />
                    </Pressable>
                  </View>
                </SettingsRow>
                {open &&
                  groups.map((group) => (
                    // Branches that can't be deleted are faded as a block.
                    <View key={group.label} style={{ opacity: group.kept ? 0.6 : 1 }}>
                      <GroupLabel theme={theme} text={group.label} />
                      {group.branches.map((branch) => {
                        const key = keyOf(project.projectId, branch.name);
                        const date = new Date(branch.date * 1000).toLocaleDateString(locale);
                        const extra = note(branch);
                        return (
                          // The group wrapper hides the card's own row dividers, so draw them here.
                          <View key={key} style={{ borderTopWidth: 1, borderColor: theme.colors.border }}>
                            <SettingsRow label={branch.name} hint={`${branch.subject} · ${date}${extra && `\n${extra}`}`}>
                              <Checkbox
                                theme={theme}
                                checked={selected.has(key)}
                                disabled={!isDeletable(branch)}
                                label={t("cleanup.select", { name: branch.name })}
                                onPress={() => setKeys([key], !selected.has(key))}
                                testID={`branch-plus-cleanup-branch-${branch.name}`}
                              />
                            </SettingsRow>
                          </View>
                        );
                      })}
                    </View>
                  ))}
              </SettingsCard>
            );
          })}
        </View>
      </SettingsSection>
      <Modal title={t("cleanup.confirmTitle")} open={confirm} onOpenChange={setConfirm}>
        <Modal.Content>
          <Text style={{ color: theme.colors.foreground }}>{t("cleanup.confirmBody", { count })}</Text>
          <Text style={{ color: theme.colors.foreground }}>{t("cleanup.confirmArchived")}</Text>
          <Text style={{ color: theme.colors.foregroundMuted, fontFamily: "monospace" }}>
            {chosen.flatMap(({ project, names }) => names.map((name) => `${project.name} / ${name}`)).join("\n")}
          </Text>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
            <Button theme={theme} label={t("cleanup.cancel")} onPress={() => setConfirm(false)} testID="branch-plus-cleanup-cancel" />
            <Button
              theme={theme}
              danger
              label={t("cleanup.delete")}
              onPress={() => void deleteSelected()}
              testID="branch-plus-cleanup-confirm"
            />
          </View>
        </Modal.Content>
      </Modal>
    </View>
  );
}
