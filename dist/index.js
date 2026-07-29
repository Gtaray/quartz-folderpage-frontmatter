// src/emitter.ts
import fs from "fs/promises";
import path from "path";

// src/select.ts
var DEFAULT_ORDER_KEYS = ["order", "nav_order", "sidebar_order", "weight", "position"];
function parseNumericFrontmatterValue(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : void 0;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return void 0;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : void 0;
  }
  return void 0;
}
function hasFolderPageFlag(frontmatter, keys) {
  if (!frontmatter) return void 0;
  for (const key of keys) {
    if (frontmatter[key] === true) {
      return key;
    }
  }
  return void 0;
}
function getOrderFromFrontmatter(frontmatter, orderKeys) {
  if (!frontmatter) return void 0;
  const keys = orderKeys && orderKeys.length > 0 ? orderKeys : DEFAULT_ORDER_KEYS;
  for (const key of keys) {
    const order = parseNumericFrontmatterValue(frontmatter[key]);
    if (order != null) return order;
  }
  return void 0;
}
function folderFromSlug(slug) {
  const parts = slug.split("/");
  if (parts.length <= 1) return "";
  return parts.slice(0, -1).join("/");
}
function collectFolderCandidates(content, options) {
  const byFolder = /* @__PURE__ */ new Map();
  for (const [, file] of content) {
    const data = file.data ?? {};
    if (!options.includeUnlisted && data.unlisted === true) {
      continue;
    }
    const slug = data.slug;
    if (typeof slug !== "string" || slug.length === 0) {
      continue;
    }
    const frontmatter = data.frontmatter ?? void 0;
    const selectedBy = hasFolderPageFlag(frontmatter, options.frontmatterKeys);
    if (!selectedBy) {
      continue;
    }
    const folder = folderFromSlug(slug);
    if (folder.length === 0) {
      continue;
    }
    const title = typeof frontmatter?.title === "string" ? frontmatter.title : void 0;
    const order = getOrderFromFrontmatter(frontmatter, options.orderKeys);
    const bucket = byFolder.get(folder) ?? [];
    bucket.push({
      folder,
      slug,
      filePath: typeof data.relativePath === "string" ? data.relativePath : void 0,
      title,
      order
    });
    byFolder.set(folder, bucket);
  }
  return byFolder;
}
function compareCandidates(a, b) {
  const aOrder = a.order;
  const bOrder = b.order;
  if (aOrder != null && bOrder != null && aOrder !== bOrder) {
    return aOrder - bOrder;
  }
  if (aOrder != null && bOrder == null) return -1;
  if (aOrder == null && bOrder != null) return 1;
  return a.slug.localeCompare(b.slug, void 0, { sensitivity: "base" });
}
function selectFolderRepresentatives(candidatesByFolder, options) {
  const folders = {};
  const warnings = [];
  for (const [folder, candidates] of candidatesByFolder) {
    const sorted = [...candidates].sort(compareCandidates);
    if (sorted.length > 1) {
      const slugs = sorted.map((c) => c.slug).join(", ");
      warnings.push(`Multiple folderPage candidates in "${folder}": ${slugs}`);
      if (options.onConflict === "error") {
        throw new Error(`folder-page-frontmatter: conflict in "${folder}"`);
      }
    }
    const chosen = options.onConflict === "warn-last" && sorted.length > 0 ? sorted[sorted.length - 1] : sorted[0];
    if (!chosen) continue;
    folders[folder] = {
      slug: chosen.slug,
      filePath: chosen.filePath,
      title: chosen.title,
      selectedBy: "frontmatter",
      order: chosen.order
    };
  }
  return { folders, warnings };
}

// src/emitter.ts
var defaultOptions = {
  frontmatterKeys: ["folderPage"],
  includeUnlisted: false,
  onConflict: "warn-first",
  orderKeys: ["order", "nav_order", "sidebar_order", "weight", "position"],
  outputSlug: "static/folderPageMap"
};
function joinSegments(...segments) {
  return segments.filter((segment) => segment.length > 0).join("/").replace(/\/+/g, "/");
}
var writeFile = async (args) => {
  const pathToPage = joinSegments(args.ctx.argv.output, args.slug + args.ext);
  const dir = path.dirname(pathToPage);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(pathToPage, args.content);
  return pathToPage;
};
function normalizeOptions(options) {
  return {
    ...defaultOptions,
    ...options,
    frontmatterKeys: options?.frontmatterKeys && options.frontmatterKeys.length > 0 ? options.frontmatterKeys : defaultOptions.frontmatterKeys,
    orderKeys: options?.orderKeys && options.orderKeys.length > 0 ? options.orderKeys : defaultOptions.orderKeys
  };
}
var FolderPageFrontmatter = (userOptions) => {
  const options = normalizeOptions(userOptions);
  const emitAll = async (ctx, content) => {
    const candidates = collectFolderCandidates(content, options);
    const { folders, warnings } = selectFolderRepresentatives(candidates, options);
    for (const warning of warnings) {
      console.warn(`[folder-page-frontmatter] ${warning}`);
    }
    const payload = {
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      frontmatterKeys: options.frontmatterKeys,
      folders
    };
    const output = await writeFile({
      ctx,
      content: JSON.stringify(payload),
      slug: options.outputSlug,
      ext: ".json"
    });
    return [output];
  };
  return {
    name: "FolderPageFrontmatter",
    emit: (ctx, content) => emitAll(ctx, content),
    partialEmit: (ctx, content) => emitAll(ctx, content)
  };
};
export {
  FolderPageFrontmatter,
  collectFolderCandidates,
  getOrderFromFrontmatter,
  hasFolderPageFlag,
  parseNumericFrontmatterValue,
  selectFolderRepresentatives
};
//# sourceMappingURL=index.js.map