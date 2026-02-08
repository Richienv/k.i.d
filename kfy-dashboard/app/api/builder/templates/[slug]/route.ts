import { NextRequest, NextResponse } from "next/server"
import { readFile, unlink } from "fs/promises"
import path from "path"

const TEMPLATES_DIR = path.join(process.cwd(), "data", "builder-templates")

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const filePath = path.join(TEMPLATES_DIR, `${slug}.json`)
    const content = await readFile(filePath, "utf-8")
    const data = JSON.parse(content)
    return NextResponse.json({ pageData: data })
  } catch {
    return NextResponse.json({ error: "Template not found" }, { status: 404 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const filePath = path.join(TEMPLATES_DIR, `${slug}.json`)
    await unlink(filePath)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Template not found" }, { status: 404 })
  }
}
