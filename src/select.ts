import type {
  FolderCandidate,
  FolderPageFrontmatterOptions,
  FolderSelection,
  ProcessedContent,
  QuartzPluginDataLike,
} from "./types"

const DEFAULT_ORDER_KEYS = ["order", "nav_order", "sidebar_order", "weight", "position"]

export function parseNumericFrontmatterValue(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined
  }

  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed) return undefined
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  return undefined
}

export function hasFolderPageFlag(
  frontmatter: Record<string, unknown> | undefined,
  keys: string[],
): string | undefined {
  if (!frontmatter) return undefined

  for (const key of keys) {
    if (frontmatter[key] === true) {
      return key
    }
  }

  return undefined
}

export function getOrderFromFrontmatter(
  frontmatter: Record<string, unknown> | undefined,
  orderKeys?: string[],
): number | undefined {
  if (!frontmatter) return undefined

  const keys = orderKeys && orderKeys.length > 0 ? orderKeys : DEFAULT_ORDER_KEYS
  for (const key of keys) {
    const order = parseNumericFrontmatterValue(frontmatter[key])
    if (order != null) return order
  }

  return undefined
}

function folderFromSlug(slug: string): string {
  const parts = slug.split("/")
  if (parts.length <= 1) return ""
  return parts.slice(0, -1).join("/")
}

export function collectFolderCandidates(
  content: ProcessedContent,
  options: Pick<FolderPageFrontmatterOptions, "frontmatterKeys" | "includeUnlisted" | "orderKeys">,
): Map<string, FolderCandidate[]> {
  const byFolder = new Map<string, FolderCandidate[]>()

  for (const [, file] of content) {
    const data = (file.data as QuartzPluginDataLike) ?? {}
    if (!options.includeUnlisted && data.unlisted === true) {
      continue
    }

    const slug = data.slug
    if (typeof slug !== "string" || slug.length === 0) {
      continue
    }

    const frontmatter = (data.frontmatter as Record<string, unknown> | undefined) ?? undefined
    const selectedBy = hasFolderPageFlag(frontmatter, options.frontmatterKeys)
    if (!selectedBy) {
      continue
    }

    const folder = folderFromSlug(slug)
    if (folder.length === 0) {
      continue
    }

    const title = typeof frontmatter?.title === "string" ? frontmatter.title : undefined
    const order = getOrderFromFrontmatter(frontmatter, options.orderKeys)

    const bucket = byFolder.get(folder) ?? []
    bucket.push({
      folder,
      slug,
      filePath: typeof data.relativePath === "string" ? data.relativePath : undefined,
      title,
      order,
    })
    byFolder.set(folder, bucket)
  }

  return byFolder
}

function compareCandidates(a: FolderCandidate, b: FolderCandidate): number {
  const aOrder = a.order
  const bOrder = b.order

  if (aOrder != null && bOrder != null && aOrder !== bOrder) {
    return aOrder - bOrder
  }

  if (aOrder != null && bOrder == null) return -1
  if (aOrder == null && bOrder != null) return 1

  return a.slug.localeCompare(b.slug, undefined, { sensitivity: "base" })
}

export function selectFolderRepresentatives(
  candidatesByFolder: Map<string, FolderCandidate[]>,
  options: Pick<FolderPageFrontmatterOptions, "onConflict">,
): {
  folders: Record<string, FolderSelection>
  warnings: string[]
} {
  const folders: Record<string, FolderSelection> = {}
  const warnings: string[] = []

  for (const [folder, candidates] of candidatesByFolder) {
    const sorted = [...candidates].sort(compareCandidates)

    if (sorted.length > 1) {
      const slugs = sorted.map((c) => c.slug).join(", ")
      warnings.push(`Multiple folderPage candidates in "${folder}": ${slugs}`)
      if (options.onConflict === "error") {
        throw new Error(`folder-page-frontmatter: conflict in "${folder}"`) 
      }
    }

    const chosen =
      options.onConflict === "warn-last" && sorted.length > 0
        ? sorted[sorted.length - 1]
        : sorted[0]

    if (!chosen) continue

    folders[folder] = {
      slug: chosen.slug,
      filePath: chosen.filePath,
      title: chosen.title,
      selectedBy: "frontmatter",
      order: chosen.order,
    }
  }

  return { folders, warnings }
}
