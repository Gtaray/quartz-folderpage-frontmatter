import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { FolderPageFrontmatter } from "../src/emitter"
import type { ProcessedContent } from "../src/types"

describe("FolderPageFrontmatter emitter", () => {
  it("emits folder map json", async () => {
    const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "folder-map-"))
    const plugin = FolderPageFrontmatter({ outputSlug: "static/folderPageMap" })

    const content: ProcessedContent = [
      [null, { data: { slug: "mesa/cities/drift", relativePath: "content/Mesa/Cities/Drift.md", frontmatter: { title: "Drift", folderPage: true } } }],
      [null, { data: { slug: "mesa/cities/edge", relativePath: "content/Mesa/Cities/Edge.md", frontmatter: { title: "Edge" } } }],
    ]

    const outputs = await plugin.emit({ argv: { output: outDir } }, content)
    expect(outputs.length).toBe(1)

    const outputPath = outputs[0]
    const json = JSON.parse(await fs.readFile(outputPath, "utf8")) as {
      folders: Record<string, { slug: string; title?: string }>
    }

    expect(json.folders["mesa/cities"].slug).toBe("mesa/cities/drift")
    expect(json.folders["mesa/cities"].title).toBe("Drift")
  })

  it("generates syntactically valid explorer bridge script", () => {
    const plugin = FolderPageFrontmatter({ enableExplorerLinkBridge: true })
    const resources = plugin.externalResources?.({ argv: { output: "/tmp" } })
    const script = resources?.js?.[0]?.script

    expect(typeof script).toBe("string")
    expect(() => new Function(script as string)).not.toThrow()
  })
})
