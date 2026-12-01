# Branch+

**Start from origin/main. Clean up the rest.**

![Branch+ for Paseo: new workspaces start from origin/main or your remembered branch, and stale local branches are cleaned up with a confirmation](assets/00-thumbnail.png)

Branch+ makes new Paseo worktree workspaces start from the remote branch instead of whatever branch your main checkout has checked out, and cleans up stale local branches.

https://github.com/user-attachments/assets/60c2a65f-03ae-4a2e-af6c-aed700caca13

- **Main checkout on an old feature branch?** New workspaces still start from `origin/main`.
- **Working off `origin/dev` for a while?** Pick it once and the project keeps using it.
- **Dozens of merged branches piling up?** List them per project and delete them together.
- **Worried about deleting the wrong one?** Branches in use or still on a remote can't be selected, and nothing is deleted without a confirmation.

![New workspace with the base set to origin/main](assets/01-new-workspace.png)

## Get started

Requires Paseo 0.16.0 or later on the daemon and the app.

1. Turn on **Enable plugins** in **Settings > Plugins**.
2. Install Branch+:

   ```bash
   paseo plugin add finly/branch-plus
   ```

   Or paste `finly/branch-plus` into **Settings > Plugins > Plugin source** and select **Install plugin**.

No configuration needed. Once installed, it works in **New workspace** for every Git project.

## Why Branch+

- **Fresh by default.** Paseo fetches a remote base right before creating the worktree; a local branch is only as fresh as your last pull.
- **No extra controls.** Branch+ uses Paseo's own Base picker. Your pick is the setting.
- **Per project.** Each project remembers its own base.
- **Safe cleanup.** Only local branches are deleted, each checked again right before deleting.

## New workspace base

- **Default:** when you open **New workspace** with worktree isolation, Branch+ sets the base to the project's remembered branch, or to `origin/main` when nothing is remembered.
- **Remember a pick:** choosing a remote branch such as `origin/dev` in the Base picker uses it for that workspace and remembers it for the project. Choosing `origin/main` again clears it. The pick is saved as soon as you make it, even if you don't create the workspace.
- **Your pick wins:** if you change the base before Branch+ applies its default, your choice is kept.
- **Skipped:** local isolation, change request bases, and projects that aren't Git repositories.
- **Missing branch:** if the remembered branch no longer exists on the remote, Branch+ uses `origin/main` instead.

![The next New workspace in the project starts from the remembered origin/dev](assets/02-remembered-pick.png)

## Remembered bases

A settings tab listing every project whose remembered base is not `origin/main`, with the remembered branch.

- **Reset** one project, the selected ones, or all of them (with a confirmation).
- A reset project starts from `origin/main` again.

![Remembered bases settings tab](assets/03-remembered-bases.png)

![Confirmation before resetting all remembered bases](assets/04-reset-all.png)

## Branch cleanup

A settings tab listing the local branches of every Git project, one collapsible card per project, with **Expand all** and **Collapse all**.

- **Remote branch deleted:** branches whose upstream is gone, labeled **Merged into origin/main** or **Not found in origin/main (maybe squash-merged)**.
- **Local only (never pushed):** branches that never had an upstream, labeled as merged into `origin/main` or with the number of commits not in `origin/main`.
- **Can't be deleted:** branches checked out in any worktree (the main checkout included) or still on a remote. They are shown faded with the reason and can't be selected.
- **Last commit** subject and date on each deletable branch.
- **Nothing preselected.** Select branches one by one, per project, or all at once.
- **Confirmation** lists every selected branch before deleting. Branch+ checks each branch again right before deleting it, and the result lists any branch that was skipped or failed.
- **Local only.** Branches are deleted with `git branch -D`. Remote branches are never touched.

![Branch cleanup with remote-deleted, local-only, and in-use branches](assets/05-branch-cleanup.png)

![Confirmation listing every branch to delete](assets/06-delete-confirm.png)

## Command Center

Two items, **Remembered bases** and **Branch cleanup**, open the matching settings tab. They are listed under the `branch-plus` section, which Paseo shows when a host is active, for example inside a workspace.

![Branch+ items in the Command Center](assets/07-command-center.png)

## Your language

**9 languages:** English, Chinese (Simplified), Japanese, Korean, Spanish, French, Portuguese (Brazil), Russian, and Arabic.

## Data access

- Reads the projects of your Paseo host and runs Git in each project's folder to list remote and local branches. Deletes a local branch only after you confirm.
- Remembered bases are saved in plugin settings on the Paseo host. They are per user and per host: shared by your devices connected to that host, not by other people or other hosts.
- Contacts no service outside Paseo and doesn't fetch from remotes itself.

## Limits

- **Remote branches are only as fresh as the last fetch.** Branch+ reads the remote-tracking branches already in the repository. Paseo fetches and prunes `origin` in the background, so a branch deleted on the remote can still be used as a base, or not yet show as **Remote branch deleted**, until the next fetch.
- **Only remote branches are remembered.** Picking a local-only branch uses it for that workspace, and a notice says it won't be remembered.
- **Repositories without `origin/main`** keep Paseo's default base unless you've picked a remote branch for the project. In branch cleanup, no branch in them shows as merged.
- **Merge detection** only recognizes branches merged with a merge commit or fast-forward. Squash-merged and rebase-merged branches show as not found in `origin/main`.
- **Archived workspaces:** deleting the branch of an archived Paseo workspace means that workspace can no longer be restored. The confirmation reminds you of this.

## Development

```bash
npm install
npm run typecheck
paseo plugin install "$PWD" --id branch-plus
paseo plugin reload branch-plus
```

## License

[MIT](LICENSE)
