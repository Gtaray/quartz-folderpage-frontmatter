# quartz-folderpage-frontmatter

Quartz v5 emitter plugin that selects one representative file per folder using frontmatter and emits a JSON mapping.

This plugin does **not** create folder routes like `/folder/`. It keeps URL behavior file-only and is intended for navigation helpers that want a preferred note per folder.

It also includes an Explorer link bridge (enabled by default) that makes folder entries open the selected representative file when available.

## Install

```bash
npx quartz plugin add github:Gtaray/quartz-folderpage-frontmatter
```

## Configure

```yaml
plugins:
  - source: github:quartz-community/folder-page
    enabled: false

  - source: github:Gtaray/quartz-folderpage-frontmatter
    enabled: true
    options:
      frontmatterKeys:
        - folderPage
      includeUnlisted: false
      onConflict: warn-first
      orderKeys:
        - order
        - nav_order
        - sidebar_order
        - weight
        - position
      outputSlug: static/folderPageMap
      enableExplorerLinkBridge: true
```

## Frontmatter

Add `folderPage: true` to exactly one file in a folder.

```yaml
---
title: Drift
folderPage: true
order: 1
---
```

## Output

The plugin emits JSON at `static/folderPageMap.json` by default.

## Explorer behavior

With `enableExplorerLinkBridge: true`:

- If Explorer is in `link` mode, mapped folders have their links rewritten to the selected file slug.
- If Explorer is in `collapse` mode, clicking a mapped folder title navigates to the selected file, while unmapped folders keep normal collapse behavior.

This allows file-only navigation without relying on `/folder/` pages.

Example payload:

```json
{
  "generatedAt": "2026-07-29T12:00:00.000Z",
  "frontmatterKeys": ["folderPage"],
  "folders": {
    "mesa/cities": {
      "slug": "mesa/cities/drift",
      "filePath": "content/Mesa/Cities/Drift.md",
      "title": "Drift",
      "selectedBy": "frontmatter",
      "order": 1
    }
  }
}
```

## Conflict behavior

If multiple files in a folder are flagged:

- `warn-first` (default): warn and keep the first candidate after sorting.
- `warn-last`: warn and keep the last candidate after sorting.
- `error`: throw and fail the build.

Sorting precedence is:

1. `orderKeys` numeric frontmatter (lowest first)
2. slug lexical order

## Scripts

```bash
npm run check
npm run build
```
