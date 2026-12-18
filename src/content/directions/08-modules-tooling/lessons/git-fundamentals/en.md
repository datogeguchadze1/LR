---
title: Git Fundamentals
summary: Git remembers every state of your project and makes it possible for several people to work on it at the same time. This lesson shows commits, branches and merging, how to resolve a conflict calmly, and how to undo almost anything.
objectives:
  - Record changes in meaningful commits
  - Work with branches and merge them
  - Resolve a merge conflict
  - Choose the right way of undoing something
---

## Why version control {#why}

`project-final.zip`, `project-final-2.zip`, `project-final-really.zip`. Everybody has started out like this. Git solves the problem thoroughly: you can go back to every earlier state, see who changed which line and why, and try something out without risking what works. It is also the basis of all collaboration, since practically every team uses it.

:::beginner
Think of a computer game with save points. Before the difficult part you save. If it goes wrong, you load the saved state.

In Git, such a save point is called a **commit**. But you decide yourself what goes into it. That is why there are three places:

1. **Working directory**: your files, just as you are editing them.
2. **Staging area**: a box in which you put what belongs in the next commit.
3. **History**: all commits so far.

```bash
git status                      # what has changed?
git add cart.js                 # put it in the box
git commit -m "Show the total"  # close the box and label it
git log --oneline               # look at all the save points
```

You will need these four commands every day. If you are unsure, `git status` always helps. It also tells you what you can do next.
:::

:::deep

## What a commit really is {#objects}

A commit does not contain the differences but a complete snapshot of all files. Unchanged files are only referred to, which is why it takes up little space. In addition it contains the author, the date, the message and the identifier of its **parent**. All of this is turned into a checksum (a hash), such as `a1b2c3d`. If even one letter changed, the hash would be a different one. A history can therefore not be changed unnoticed.

## A branch is only a pointer {#pointers}

A branch is a small file containing the hash of one commit. `HEAD` points to the branch on which you are working. With each commit the pointer moves one step ahead. Creating a branch costs nothing, no matter how large the project is.

## Merge or rebase {#rebase}

`git merge` creates a commit with two parents and keeps the history exactly as it was. `git rebase main` takes your commits off and puts them on top of the latest state. The history becomes a straight line, but the commits receive new hashes. Hence the golden rule: never rebase commits that others already have.

## The safety net {#reflog}

Git does not immediately delete anything. `git reflog` shows every position of `HEAD` over the past weeks, including those that no longer belong to any branch. After a mistaken `reset` you find the hash there and get everything back with `git switch -c rescue <hash>`. Only what was never committed is really lost.
:::

## A good commit {#commits}

A commit should do **one** thing. Then it can be understood, checked and undone individually. With `git add -p` you can even choose parts of a file.

| Weak message   | Better message                                    |
| -------------- | ------------------------------------------------- |
| `fix`          | `Round the total to two decimal places`           |
| `changes`      | `Add a filter for the price`                      |
| `asdf`         | `Remove the unused discount module`               |

The first line says **what** happens, in up to about 70 characters. If the reason is not obvious, leave an empty line and explain the **why**. In half a year somebody will be grateful for it, and it will probably be you.

Before the first commit, create a `.gitignore`:

```text title=".gitignore"
node_modules/
dist/
.env
```

## Branches {#branches}

On a branch you can work without disturbing others:

```bash
git switch -c price-filter   # create a branch and go to it
# ... work and commit ...
git switch main              # back to the main branch
git merge price-filter       # bring in the changes
git branch -d price-filter   # tidy up
```

In the history it looks like this:

```text
A---B-------E   main
     \     /
      C---D     price-filter
```

`B` is the last common ancestor, the **merge base**. Git compares both sides with it and joins the changes.

## When both change the same line {#conflicts}

If two people change different lines, Git joins them by itself. If it is the same line, only a human being can decide. Git marks the place:

```text
<<<<<<< HEAD
const tax = 0.18;
=======
const tax = 0.2;
>>>>>>> price-filter
```

Above is your version, below the other. This is how to proceed:

1. Read both and understand what each one wanted.
2. Write the right result. It may also be a mixture.
3. Remove the three lines with the marks.
4. Test, then `git add` and `git commit`.

A conflict is not a mistake, merely a question. And with `git merge --abort` you return to the state before it at any time.

## Working together {#remote}

A server such as GitHub keeps a copy of the repository, usually named `origin`:

| Command                       | Effect                                                   |
| ----------------------------- | -------------------------------------------------------- |
| `git clone <address>`         | Fetch a project for the first time                       |
| `git pull`                    | Fetch and merge new commits of the others                |
| `git push`                    | Send your own commits                                    |
| `git push -u origin <branch>` | Send a new branch for the first time                     |

In teams you do not merge directly but open a **pull request**. Others read the changes and comment, automated tests run, and only then does the branch go into `main`.

## Undoing something {#undo}

| Situation                                             | Command                                  |
| ----------------------------------------------------- | ---------------------------------------- |
| Discard changes to a file, they are gone afterwards   | `git restore cart.js`                    |
| Take a file out of the box again                      | `git restore --staged cart.js`           |
| Correct the last commit, if it has not been sent yet  | `git commit --amend`                     |
| Undo a commit that has already been sent              | `git revert <hash>`                      |
| Put something aside for a moment                      | `git stash`, later `git stash pop`       |

`revert` creates a new commit that does the opposite. It is therefore safe for shared branches. `git reset --hard` discards everything without asking and belongs only on your own machine, if anywhere.

## Common mistakes {#mistakes}

:::mistake[Committing a secret]
Deleting it in the next commit is not enough, because it remains in the history. Consider it public and replace it immediately.
:::

:::mistake[One giant commit at the end of the day]
Nobody can check it, and you cannot undo a single part of it. Commit after each completed step.
:::

:::mistake[git push --force on a shared branch]
This deletes the work of others. On your own branch, use `--force-with-lease`, which stops if somebody has sent something in the meantime.
:::

:::mistake[Choosing one side blindly in a conflict]
"Accept mine" may throw away somebody's correction. Understand first, then decide.
:::

## Practice {#practice}

::exercise{slug="git-history"}

::exercise{slug="git-predict-pointers"}

::exercise{slug="git-fix-conflict"}

::exercise{slug="git-complete-commands"}

::exercise{slug="git-safe-undo"}

::exercise{slug="git-merge-base"}

## Check your knowledge {#check}

::knowledge-check
