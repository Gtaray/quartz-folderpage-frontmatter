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
  enableExplorerLinkBridge: true,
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
    orderKeys:
      options?.orderKeys && options.orderKeys.length > 0
        ? options.orderKeys
        : defaultOptions.orderKeys,
  }
}

function buildExplorerBridgeScript(outputSlug: string): string {
  const mapPath = `${outputSlug}.json`

  return `
(() => {
  const mapPath = ${JSON.stringify(mapPath)}
  let mapPromise = null

  function trimLeadingSlashes(value) {
    let v = String(value || "")
    while (v.startsWith("/")) v = v.slice(1)
    return v
  }

  function trimTrailingSlashes(value) {
    let v = String(value || "")
    while (v.endsWith("/")) v = v.slice(0, -1)
    return v
  }

  function joinBase(path) {
    const base = (document.body && document.body.dataset && document.body.dataset.basepath) || "."
    if (base === "." || base === "./") return "./" + trimLeadingSlashes(path)
    const normalizedBase = base.endsWith("/") ? base.slice(0, -1) : base
    return normalizedBase + "/" + trimLeadingSlashes(path)
  }

  function normalizeFolderKey(raw) {
    let key = trimTrailingSlashes(trimLeadingSlashes(raw))
    if (key.endsWith("/index")) {
      key = key.slice(0, -"/index".length)
    }
    return key
  }

  async function getFolderMap() {
    if (!mapPromise) {
      mapPromise = fetch(joinBase(mapPath))
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null)
    }
    return mapPromise
  }

  function navigateTo(url, evt) {
    if (evt && (evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.button === 1)) {
      window.open(url, "_blank")
      return
    }
    window.location.assign(url)
  }

  async function applyFolderLinks() {
    const map = await getFolderMap()
    const folders = map && map.folders ? map.folders : null
    if (!folders) return

    const explorers = document.querySelectorAll(".explorer")
    for (const explorer of explorers) {
      const folderContainers = explorer.querySelectorAll(".folder-container")
      for (const container of folderContainers) {
        const folderPath = container.getAttribute("data-folderpath") || ""
        const key = normalizeFolderKey(folderPath)
        if (!key) continue

        const selected = folders[key]
        if (!selected || !selected.slug) continue

        const targetHref = joinBase(String(selected.slug))
        const folderLink = container.querySelector("a.folder-button")
        if (folderLink) {
          folderLink.setAttribute("href", targetHref)
          folderLink.setAttribute("data-folderpage-frontmatter", "true")
          continue
        }

        const folderButton = container.querySelector("button.folder-button")
        if (folderButton && !folderButton.dataset.folderPageFrontmatterBound) {
          folderButton.dataset.folderPageFrontmatterBound = "true"
          folderButton.addEventListener(
            "click",
            (evt) => {
              evt.preventDefault()
              evt.stopPropagation()
              if (typeof evt.stopImmediatePropagation === "function") {
                evt.stopImmediatePropagation()
              }
              navigateTo(targetHref, evt)
            },
            { capture: true },
          )
        }
      }
    }
  }

  function scheduleApply() {
    setTimeout(() => {
      applyFolderLinks().catch(() => {})
    }, 0)
  }

  document.addEventListener("render", scheduleApply)
  document.addEventListener("nav", scheduleApply)
  scheduleApply()
})()
`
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
    externalResources() {
      if (!options.enableExplorerLinkBridge) {
        return undefined
      }

      return {
        js: [
          {
            loadTime: "afterDOMReady",
            contentType: "inline",
            script: buildExplorerBridgeScript(options.outputSlug),
          },
        ],
      }
    },
  }
}
