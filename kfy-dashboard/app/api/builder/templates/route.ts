import { NextRequest, NextResponse } from "next/server"
import { readdir, readFile, writeFile, mkdir } from "fs/promises"
import path from "path"
import type { PageData } from "@/lib/page-builder/types"

const TEMPLATES_DIR = path.join(process.cwd(), "data", "builder-templates")

export async function GET() {
  try {
    await mkdir(TEMPLATES_DIR, { recursive: true })
    const files = await readdir(TEMPLATES_DIR)
    const templates = []

    for (const file of files) {
      if (!file.endsWith(".json")) continue
      try {
        const content = await readFile(path.join(TEMPLATES_DIR, file), "utf-8")
        const data = JSON.parse(content)
        templates.push({
          slug: file.replace(".json", ""),
          name: data.name || file.replace(".json", ""),
          description: data.meta?.description || "",
          componentCount: data.root?.children?.length || 0,
          updatedAt: data.savedAt || null,
        })
      } catch {
        // skip invalid files
      }
    }

    return NextResponse.json({ templates })
  } catch {
    return NextResponse.json({ templates: [] })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageData, templateName } = body as { pageData: PageData; templateName: string }

    if (!pageData || !pageData.root) {
      return NextResponse.json({ error: "Invalid page data" }, { status: 400 })
    }

    const slug = (templateName || pageData.name || "untitled")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")

    await mkdir(TEMPLATES_DIR, { recursive: true })

    const dataToSave = {
      ...pageData,
      savedAt: new Date().toISOString(),
    }

    const filePath = path.join(TEMPLATES_DIR, `${slug}.json`)
    await writeFile(filePath, JSON.stringify(dataToSave, null, 2), "utf-8")

    return NextResponse.json({
      success: true,
      slug,
      filePath: `data/builder-templates/${slug}.json`,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
