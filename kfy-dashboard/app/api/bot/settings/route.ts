import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function PATCH(request: NextRequest) {
  try {
    const updates = await request.json()

    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ error: "No client found" }, { status: 404 })
    }

    // Handle botTone update on Client model
    if (updates.botTone) {
      await prisma.client.update({
        where: { id: client.id },
        data: { botTone: updates.botTone },
      })
    }

    // Handle other settings as key-value pairs
    const settingKeys = Object.keys(updates).filter((k) => k !== "botTone")
    for (const key of settingKeys) {
      await prisma.setting.upsert({
        where: {
          clientId_key: {
            clientId: client.id,
            key,
          },
        },
        update: { value: String(updates[key]) },
        create: {
          clientId: client.id,
          key,
          value: String(updates[key]),
        },
      })
    }

    return NextResponse.json({
      success: true,
      message: "Settings updated",
    })
  } catch (error) {
    console.error("[Bot Settings] Error:", error)
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const client = await prisma.client.findFirst({
      include: { settings: true },
    })

    if (!client) {
      return NextResponse.json({ error: "No client found" }, { status: 404 })
    }

    // Convert key-value settings to object
    const settingsMap: Record<string, string> = {}
    client.settings.forEach((s) => {
      settingsMap[s.key] = s.value
    })

    return NextResponse.json({
      success: true,
      settings: {
        botTone: client.botTone,
        ...settingsMap,
      },
    })
  } catch (error) {
    console.error("[Bot Settings] Error:", error)
    return NextResponse.json(
      { error: "Failed to get settings" },
      { status: 500 }
    )
  }
}
