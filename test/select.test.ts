import { describe, expect, it } from "vitest"
import {
  collectFolderCandidates,
  getOrderFromFrontmatter,
  hasFolderPageFlag,
  parseNumericFrontmatterValue,
  selectFolderRepresentatives,
} from "../src/select"
import type { ProcessedContent } from "../src/types"

describe("parseNumericFrontmatterValue", () => {
  it("parses numbers and numeric strings", () => {
    expect(parseNumericFrontmatterValue(3)).toBe(3)
    expect(parseNumericFrontmatterValue(" 4.5 ")).toBe(4.5)
  })

  it("returns undefined for invalid values", () => {
    expect(parseNumericFrontmatterValue("abc")).toBeUndefined()
    expect(parseNumericFrontmatterValue(" ")).toBeUndefined()
    expect(parseNumericFrontmatterValue(null)).toBeUndefined()
  })
})

describe("hasFolderPageFlag", () => {
  it("returns key when value is true", () => {
    expect(hasFolderPageFlag({ folderPage: true }, ["folderPage"])).toBe("folderPage")
  })

  it("does not treat non-boolean true as selected", () => {
    expect(hasFolderPageFlag({ folderPage: "true" }, ["folderPage"])).toBeUndefined()
  })
})

describe("getOrderFromFrontmatter", () => {
  it("uses configured key priority", () => {
    expect(getOrderFromFrontmatter({ nav_order: 8 }, ["order", "nav_order"])).toBe(8)
  })
})

describe("collectFolderCandidates", () => {
  it("collects only flagged non-root pages", () => {
    const content: ProcessedContent = [
      [null, { data: { slug: "mesa/cities/drift", relativePath: "content/Mesa/Cities/Drift.md", frontmatter: { folderPage: true, order: 2 } } }],
      [null, { data: { slug: "mesa/cities/edge", relativePath: "content/Mesa/Cities/Edge.md", frontmatter: { folderPage: false } } }],
      [null, { data: { slug: "index", relativePath: "content/Index.md", frontmatter: { folderPage: true } } }],
    ]

    const byFolder = collectFolderCandidates(content, {
      frontmatterKeys: ["folderPage"],
      includeUnlisted: false,
      orderKeys: ["order"],
    })

    expect(byFolder.size).toBe(1)
    expect(byFolder.get("mesa/cities")?.[0].slug).toBe("mesa/cities/drift")
  })

  it("skips unlisted pages when includeUnlisted is false", () => {
    const content: ProcessedContent = [
      [null, { data: { slug: "mesa/cities/drift", unlisted: true, frontmatter: { folderPage: true } } }],
    ]

    const byFolder = collectFolderCandidates(content, {
      frontmatterKeys: ["folderPage"],
      includeUnlisted: false,
      orderKeys: ["order"],
    })

    expect(byFolder.size).toBe(0)
  })
})

describe("selectFolderRepresentatives", () => {
  it("chooses the lowest order candidate", () => {
    const byFolder = new Map([
      [
        "mesa/cities",
        [
          { folder: "mesa/cities", slug: "mesa/cities/edge", order: 5 },
          { folder: "mesa/cities", slug: "mesa/cities/drift", order: 2 },
        ],
      ],
    ])

    const result = selectFolderRepresentatives(byFolder, { onConflict: "warn-first" })

    expect(result.folders["mesa/cities"].slug).toBe("mesa/cities/drift")
    expect(result.warnings.length).toBe(1)
  })

  it("throws on conflict when onConflict is error", () => {
    const byFolder = new Map([
      [
        "mesa/cities",
        [
          { folder: "mesa/cities", slug: "mesa/cities/edge" },
          { folder: "mesa/cities", slug: "mesa/cities/drift" },
        ],
      ],
    ])

    expect(() => selectFolderRepresentatives(byFolder, { onConflict: "error" })).toThrowError()
  })
})
