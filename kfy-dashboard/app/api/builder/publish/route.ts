import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import type { PageData } from "@/lib/page-builder/types"

const PAGES_DIR = path.join(process.cwd(), "data", "builder-pages")

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageData, slug } = body as { pageData: PageData; slug: string }

    if (!pageData || !pageData.root) {
      return NextResponse.json({ error: "Invalid page data" }, { status: 400 })
    }

    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      return NextResponse.json(
        { error: "Slug must be lowercase alphanumeric with hyphens only" },
        { status: 400 }
      )
    }

    // Ensure directory exists
    await mkdir(PAGES_DIR, { recursive: true })

    // Save page data as JSON
    const filePath = path.join(PAGES_DIR, `${slug}.json`)
    const dataToSave = {
      ...pageData,
      slug,
      publishedAt: new Date().toISOString(),
    }
    await writeFile(filePath, JSON.stringify(dataToSave, null, 2), "utf-8")

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    const pageUrl = `${appUrl}/p/${slug}`

    return NextResponse.json({
      success: true,
      url: pageUrl,
      slug,
    })
  } catch (error: any) {
    console.error("Publish error:", error)
    return NextResponse.json({ error: error.message || "Publish failed" }, { status: 500 })
  }
}

export async function GET() {
  try {
    const { readdir } = await import("fs/promises")
    await mkdir(PAGES_DIR, { recursive: true })
    const files = await readdir(PAGES_DIR)
    const pages = files
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(".json", ""))

    return NextResponse.json({ pages })
  } catch {
    return NextResponse.json({ pages: [] })
  }
}
