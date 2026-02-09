import { NextRequest, NextResponse } from "next/server"
import { execSync } from "child_process"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { package: packageName, componentId } = body

    if (!packageName) {
      return NextResponse.json({ error: "Package name is required" }, { status: 400 })
    }

    // Validate package name to prevent command injection
    if (!/^[@a-z0-9\-\/]+$/.test(packageName)) {
      return NextResponse.json({ error: "Invalid package name" }, { status: 400 })
    }

    const projectRoot = process.cwd()

    try {
      // Install the package
      const cmd = `npm install ${packageName} --save`
      const output = execSync(cmd, {
        cwd: projectRoot,
        timeout: 90000,
        stdio: ["pipe", "pipe", "pipe"],
      }).toString()

      return NextResponse.json({
        success: true,
        package: packageName,
        output: output.slice(0, 500),
      })
    } catch (execErr: any) {
      const errorOutput = (execErr.stdout?.toString() || "") + (execErr.stderr?.toString() || "")
      return NextResponse.json(
        {
          error: `Failed to install ${packageName}`,
          details: errorOutput.slice(0, 500),
        },
        { status: 500 }
      )
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
