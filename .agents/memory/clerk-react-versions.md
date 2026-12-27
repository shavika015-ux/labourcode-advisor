---
name: Clerk and React workspace versions
description: Compatibility note for adding Clerk to a React + Vite web artifact in this workspace.
---

Use a React and React DOM pair that satisfies the installed Clerk React package's peer requirements. If the workspace catalog is pinned to an older exact version for other artifact types, override both packages locally in the web artifact rather than changing the shared catalog. After package changes, Vite may keep serving an old optimized React bundle even after a workflow restart; clear that artifact's `node_modules/.vite` cache and restart the web workflow if the old version mismatch persists.

**Why:** Clerk's current supported React range may move ahead of the workspace's pinned React version, and the stale Vite cache can make a fixed package installation look broken.

**How to apply:** When adding or upgrading Clerk in a React + Vite artifact, check the package peer warnings, keep `react` and `react-dom` exactly aligned, and refresh Vite's dependency cache after version changes.
