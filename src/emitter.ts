import fs from "node:fs/promises"
import path from "node:path"
import { collectFolderCandidates, selectFolderRepresentatives } from "./select"
import type {
  BuildCtx,
  FilePath,
  FolderPageFrontmatterOptions,
  FolderPageMap,
  FullSlug,
  ProcessedContent,
  QuartzEmitterPlugin,
} from "./types"

const defaultOptions: FolderPageFrontmatterOptions = {
  frontmatterKeys: ["folderPage"],
  includeUnlisted: false,
  onConflict: "warn-first",
  orderKeys: ["order", "nav_order", "sidebar_order", "weight", "position"],
  outputSlug: "static/folderPageMap",
}

function joinSegments(...segments: string[]): string {
  return segments.filter((segment) => segment.length > 0).join("/").replace(/\/+/g, "/")
}

const writeFile = async (args: {
  ctx: BuildCtx
  content: string
  slug: FullSlug
  ext: string
}): Promise<FilePath> => {
  const pathToPage = joinSegments(args.ctx.argv.output, args.slug + args.ext) as FilePath
  const dir = path.dirname(pathToPage)
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(pathToPage, args.content)
  return pathToPage
}

function normalizeOptions(
  options?: Partial<FolderPageFrontmatterOptions>,
): FolderPageFrontmatterOptions {
  return {
    ...defaultOptions,
    ...options,
    frontmatterKeys:
      options?.frontmatterKeys && options.frontmatterKeys.length > 0
        ? options.frontmatterKeys
        : defaultOptions.frontmatterKeys,
    orderKeys: options?.orderKeys && options.orderKeys.length > 0 ? options.orderKeys : defaultOptions.orderKeys,
  }
}

export const FolderPageFrontmatter: QuartzEmitterPlugin<Partial<FolderPageFrontmatterOptions>> = (
  userOptions,
) => {
  const options = normalizeOptions(userOptions)

  const emitAll = async (ctx: BuildCtx, content: ProcessedContent): Promise<FilePath[]> => {
    const candidates = collectFolderCandidates(content, options)
    const { folders, warnings } = selectFolderRepresentatives(candidates, options)

    for (const warning of warnings) {
      console.warn(`[folder-page-frontmatter] ${warning}`)
    }

    const payload: FolderPageMap = {
      generatedAt: new Date().toISOString(),
      frontmatterKeys: options.frontmatterKeys,
      folders,
    }

    const output = await writeFile({
      ctx,
      content: JSON.stringify(payload),
      slug: options.outputSlug as FullSlug,
      ext: ".json",
    })

    return [output]
  }

  return {
    name: "FolderPageFrontmatter",
    emit: (ctx, content) => emitAll(ctx, content),
    partialEmit: (ctx, content) => emitAll(ctx, content),
  }
}
