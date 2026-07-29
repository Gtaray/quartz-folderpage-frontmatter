type FilePath = string;
type FullSlug = string;
type QuartzPluginDataLike = Record<string, unknown>;
type ProcessedContent = Array<[unknown, {
    data: QuartzPluginDataLike;
}]>;
interface BuildCtx {
    argv: {
        output: string;
    };
}
type QuartzEmitterPlugin<TOptions> = (opts?: TOptions) => {
    name: string;
    emit: (ctx: BuildCtx, content: ProcessedContent) => Promise<FilePath[]>;
    partialEmit: (ctx: BuildCtx, content: ProcessedContent) => Promise<FilePath[]>;
};
interface FolderCandidate {
    folder: string;
    slug: FullSlug;
    filePath?: FilePath;
    title?: string;
    order?: number;
}
interface FolderSelection {
    slug: FullSlug;
    filePath?: FilePath;
    title?: string;
    selectedBy: string;
    order?: number;
}
interface FolderPageMap {
    generatedAt: string;
    frontmatterKeys: string[];
    folders: Record<string, FolderSelection>;
}
interface FolderPageFrontmatterOptions {
    frontmatterKeys: string[];
    includeUnlisted: boolean;
    onConflict: "warn-first" | "warn-last" | "error";
    orderKeys: string[];
    outputSlug: string;
}

declare const FolderPageFrontmatter: QuartzEmitterPlugin<Partial<FolderPageFrontmatterOptions>>;

declare function parseNumericFrontmatterValue(value: unknown): number | undefined;
declare function hasFolderPageFlag(frontmatter: Record<string, unknown> | undefined, keys: string[]): string | undefined;
declare function getOrderFromFrontmatter(frontmatter: Record<string, unknown> | undefined, orderKeys?: string[]): number | undefined;
declare function collectFolderCandidates(content: ProcessedContent, options: Pick<FolderPageFrontmatterOptions, "frontmatterKeys" | "includeUnlisted" | "orderKeys">): Map<string, FolderCandidate[]>;
declare function selectFolderRepresentatives(candidatesByFolder: Map<string, FolderCandidate[]>, options: Pick<FolderPageFrontmatterOptions, "onConflict">): {
    folders: Record<string, FolderSelection>;
    warnings: string[];
};

export { type BuildCtx, type FilePath, type FolderCandidate, FolderPageFrontmatter, type FolderPageFrontmatterOptions, type FolderPageMap, type FolderSelection, type FullSlug, type ProcessedContent, type QuartzPluginDataLike, collectFolderCandidates, getOrderFromFrontmatter, hasFolderPageFlag, parseNumericFrontmatterValue, selectFolderRepresentatives };
