Branch+ fait partir les nouveaux espaces de travail en worktree de la branche distante, et non de la branche extraite dans votre checkout principal. Par défaut, c'est `origin/main`. Si vous choisissez une autre branche distante dans le sélecteur de base de Nouvel espace de travail, Branch+ la mémorise pour ce projet et la réutilise la fois suivante. Il ajoute aussi un écran de réglages pour nettoyer les branches locales devenues inutiles.

## Configuration

- Nécessite Paseo 0.16.0 ou plus récent. Testé sur 0.17.5 et 0.18.2.
- Aucune configuration nécessaire. Une fois installé, il fonctionne dans Nouvel espace de travail pour tous les projets Git.
- Disponible en anglais, chinois (simplifié), japonais, coréen, espagnol, français, portugais (Brésil), russe et arabe.

## Base des nouveaux espaces de travail

- **Par défaut :** quand vous ouvrez Nouvel espace de travail avec l'isolation par worktree, Branch+ choisit comme base la branche mémorisée du projet, ou `origin/main` si aucune n'est mémorisée.
- **Mémoriser un choix :** choisir une branche distante comme `origin/dev` dans le sélecteur de base l'utilise pour cet espace de travail et la mémorise pour le projet. Choisir à nouveau `origin/main` l'efface. Le choix est enregistré dès que vous le faites, même si vous ne créez pas l'espace de travail.
- **Votre choix l'emporte :** si vous changez la base avant que Branch+ applique la sienne, votre choix est conservé.
- **Ignorés :** l'isolation locale, les bases de change request et les projets qui ne sont pas des dépôts Git.
- **Branche disparue :** si la branche mémorisée n'existe plus sur le dépôt distant, Branch+ utilise `origin/main` à la place.

## Bases mémorisées

Un onglet de réglages qui liste chaque projet dont la base mémorisée n'est pas `origin/main`, avec la branche mémorisée. Réinitialisez un projet, ceux sélectionnés ou tous (avec confirmation). Un projet réinitialisé repart de `origin/main`.

## Nettoyage des branches

Un onglet de réglages qui liste les branches locales de chaque projet Git, avec une carte repliable par projet, et les boutons **Tout déplier** et **Tout replier**.

- **Branche distante supprimée :** branches dont l'upstream n'existe plus, marquées **Fusionnée dans origin/main** ou **Introuvable dans origin/main (peut-être fusionnée par squash)**.
- **Locale uniquement (jamais poussée) :** branches qui n'ont jamais eu d'upstream, marquées comme fusionnées dans `origin/main` ou avec le nombre de commits absents d'`origin/main`.
- **Suppression impossible :** branches extraites dans un worktree (checkout principal compris) ou encore présentes sur un dépôt distant. Elles apparaissent estompées, avec la raison, et ne peuvent pas être sélectionnées.
- Chaque branche supprimable affiche le sujet et la date de son dernier commit.
- Rien n'est présélectionné. Sélectionnez les branches une par une, par projet ou toutes à la fois.
- Avant la suppression, une confirmation liste toutes les branches sélectionnées. Branch+ revérifie chaque branche juste avant de la supprimer, et le résultat indique celles qui ont été ignorées ou ont échoué.
- Seules les branches locales sont supprimées (`git branch -D`). Les branches distantes ne sont jamais touchées.

## Command Center

Deux éléments, **Bases mémorisées** et **Nettoyage des branches**, ouvrent l'onglet de réglages correspondant. Ils figurent dans la section `branch-plus`, que Paseo affiche quand un hôte est actif, par exemple dans un espace de travail.

## Accès aux données

- Lit les projets de votre hôte Paseo et exécute Git dans le dossier de chaque projet pour lister les branches distantes et locales. Ne supprime une branche locale qu'après votre confirmation.
- Les bases mémorisées sont enregistrées dans les réglages du plugin sur l'hôte Paseo. Elles sont propres à chaque utilisateur et à chaque hôte : partagées par vos appareils connectés à cet hôte, mais pas avec d'autres personnes ni d'autres hôtes.
- Ne contacte aucun service en dehors de Paseo et ne fait pas de fetch des dépôts distants lui-même.

## Limites

- **Les branches distantes ne sont à jour qu'au dernier fetch.** Branch+ lit les branches de suivi distantes déjà présentes dans le dépôt. Paseo fait un fetch avec prune d'`origin` en arrière-plan, donc une branche supprimée sur le dépôt distant peut encore servir de base, ou ne pas encore apparaître comme **Branche distante supprimée**, jusqu'au fetch suivant.
- **Seules les branches distantes sont mémorisées.** Choisir une branche uniquement locale l'utilise pour cet espace de travail, et un message indique qu'elle ne sera pas mémorisée.
- **Les dépôts sans `origin/main`** gardent la base par défaut de Paseo, sauf si vous avez choisi une branche distante pour le projet. Dans le nettoyage des branches, aucune de leurs branches n'apparaît comme fusionnée.
- **La détection des fusions** ne reconnaît que les branches fusionnées par un commit de fusion ou en fast-forward. Les branches fusionnées par squash ou par rebase apparaissent comme introuvables dans `origin/main`.
- **Espaces de travail archivés :** supprimer la branche d'un espace de travail Paseo archivé empêche de restaurer cet espace de travail. La confirmation vous le rappelle.
