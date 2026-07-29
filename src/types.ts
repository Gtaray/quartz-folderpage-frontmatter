export type FilePath = string
export type FullSlug = string

export type QuartzPluginDataLike = Record<string, unknown>
export type ProcessedContent = Array<[unknown, { data: QuartzPluginDataLike }]>

export interface BuildCtx {
  argv: { output: string }
}

export interface StaticResourcesLike {
  js?: Array<{
    loadTime: "beforeDOMReady" | "afterDOMReady"
    contentType: "inline" | "external"
    script?: string
    src?: string
  }>
}

export type QuartzEmitterPlugin<TOptions> = (opts?: TOptions) => {
  name: string
  emit: (ctx: BuildCtx, content: ProcessedContent) => Promise<FilePath[]>
  partialEmit: (ctx: BuildCtx, content: ProcessedContent) => Promise<FilePath[]>
  externalResources?: (ctx: BuildCtx) => StaticResourcesLike | undefined
}

export interface FolderCandidate {
  folder: string
  slug: FullSlug
  filePath?: FilePath
  title?: string
  order?: number
}

export interface FolderSelection {
  slug: FullSlug
  filePath?: FilePath
  title?: string
  selectedBy: string
  order?: number
}

export interface FolderPageMap {
  generatedAt: string
  frontmatterKeys: string[]
  folders: Record<string, FolderSelection>
}

export interface FolderPageFrontmatterOptions {
  frontmatterKeys: string[]
  includeUnlisted: boolean
  onConflict: "warn-first" | "warn-last" | "error"
  orderKeys: string[]
  outputSlug: string
  enableExplorerLinkBridge: boolean
}
