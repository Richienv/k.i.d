import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const { active } = await request.json()

    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ error: "No client found" }, { status: 404 })
    }

    await prisma.setting.upsert({
      where: {
        clientId_key: {
          clientId: client.id,
          key: "botActive",
        },
      },
      update: { value: String(active) },
      create: {
        clientId: client.id,
        key: "botActive",
        value: String(active),
      },
    })

    return NextResponse.json({
      success: true,
      botActive: active,
    })
  } catch (error) {
    console.error("[Bot Toggle] Error:", error)
    return NextResponse.json(
      { error: "Failed to toggle bot" },
      { status: 500 }
    )
  }
}
