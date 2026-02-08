import { NextRequest, NextResponse } from "next/server"
import { generateFullProject, generateNextJsPage } from "@/lib/page-builder/code-generator"
import type { PageData } from "@/lib/page-builder/types"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageData, format } = body as { pageData: PageData; format?: "page" | "project" }

    if (!pageData || !pageData.root) {
      return NextResponse.json({ error: "Invalid page data" }, { status: 400 })
    }

    if (format === "project") {
      const files = generateFullProject(pageData)
      return NextResponse.json({ files })
    }

    // Default: return just the page code
    const code = generateNextJsPage(pageData)
    return NextResponse.json({ code })
  } catch (error: any) {
    console.error("Code generation error:", error)
    return NextResponse.json({ error: error.message || "Generation failed" }, { status: 500 })
  }
}
