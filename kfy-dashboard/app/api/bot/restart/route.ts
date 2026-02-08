import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST() {
  try {
    const client = await prisma.client.findFirst()

    if (!client) {
      return NextResponse.json({ error: "No client found" }, { status: 404 })
    }

    const workspaceId = client.openclawWorkspaceId

    if (workspaceId) {
      // In production, this would call the OpenClaw API to restart the bot
      // await openclawAPI.restartWorkspace(workspaceId)
      console.log(`[Bot Restart] Restarting workspace: ${workspaceId}`)
    }

    return NextResponse.json({
      success: true,
      message: "Bot restart initiated",
    })
  } catch (error) {
    console.error("[Bot Restart] Error:", error)
    return NextResponse.json(
      { error: "Failed to restart bot" },
      { status: 500 }
    )
  }
}
