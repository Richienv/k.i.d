import { NextRequest, NextResponse } from "next/server"
import { readFile, writeFile, mkdir } from "fs/promises"
import path from "path"

interface CustomComponent {
  id: string
  name: string
  registryUrl: string
  category: string
  installCommand: string
  addedAt: string
}

interface SavedData {
  saved: string[]
  custom: CustomComponent[]
}

const SAVED_FILE = path.join(process.cwd(), "data", "builder-saved-components.json")

async function getSavedData(): Promise<SavedData> {
  try {
    const content = await readFile(SAVED_FILE, "utf-8")
    return JSON.parse(content)
  } catch {
    return { saved: [], custom: [] }
  }
}

async function saveData(data: SavedData) {
  await mkdir(path.dirname(SAVED_FILE), { recursive: true })
  await writeFile(SAVED_FILE, JSON.stringify(data, null, 2), "utf-8")
}

export async function GET() {
  const data = await getSavedData()
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  try {
    const { componentId, action, custom } = await request.json()
    const data = await getSavedData()

    if (action === "save") {
      if (!data.saved.includes(componentId)) {
        data.saved.push(componentId)
      }
      // If custom metadata provided, add/update it
      if (custom) {
        const existingIdx = data.custom.findIndex(c => c.id === componentId)
        if (existingIdx >= 0) {
          data.custom[existingIdx] = custom
        } else {
          data.custom.push(custom)
        }
      }
    } else if (action === "remove") {
      const idx = data.saved.indexOf(componentId)
      if (idx >= 0) data.saved.splice(idx, 1)
      // Also remove from custom if present
      data.custom = data.custom.filter(c => c.id !== componentId)
    }

    await saveData(data)
    return NextResponse.json({ success: true, ...data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
