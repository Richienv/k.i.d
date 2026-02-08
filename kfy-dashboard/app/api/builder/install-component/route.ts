import { NextRequest, NextResponse } from "next/server"
import { readFile, writeFile, mkdir, readdir } from "fs/promises"
import { execSync } from "child_process"
import path from "path"

export interface InstalledComponent {
  id: string
  name: string
  description: string
  category: string
  author: string
  slug: string
  installCommand: string
  sourceUrl: string
  /** Relative path to the installed component file, e.g. "components/ui/button-colorful.tsx" */
  filePath: string | null
  /** The default-exported or named-exported symbol we detected */
  exportName: string | null
  installedAt: string
}

const INSTALLED_FILE = path.join(process.cwd(), "data", "builder-installed-components.json")
const UI_DIR = path.join(process.cwd(), "components", "ui")

async function getInstalledComponents(): Promise<InstalledComponent[]> {
  try {
    const content = await readFile(INSTALLED_FILE, "utf-8")
    return JSON.parse(content)
  } catch {
    return []
  }
}

async function saveInstalledComponents(components: InstalledComponent[]) {
  await mkdir(path.dirname(INSTALLED_FILE), { recursive: true })
  await writeFile(INSTALLED_FILE, JSON.stringify(components, null, 2), "utf-8")
}

/** Snapshot files in components/ui before install */
async function snapshotUIDir(): Promise<Set<string>> {
  try {
    const files = await readdir(UI_DIR)
    return new Set(files)
  } catch {
    return new Set()
  }
}

/** Extract external npm package names from import statements in a file */
async function extractExternalImports(filePath: string): Promise<string[]> {
  try {
    const content = await readFile(filePath, "utf-8")
    const imports: string[] = []
    
    // Match: import ... from "package" or import "package"
    const importRegex = /import\s+(?:[^"']+\s+from\s+)?["']([^"'.][^"']*)["']/g
    let match
    while ((match = importRegex.exec(content)) !== null) {
      const pkg = match[1]
      // Skip relative imports, @/ alias imports, and node built-ins
      if (pkg.startsWith(".") || pkg.startsWith("@/") || pkg.startsWith("~/")) continue
      // Extract the package name (handle scoped packages like @org/pkg)
      const pkgName = pkg.startsWith("@") 
        ? pkg.split("/").slice(0, 2).join("/") 
        : pkg.split("/")[0]
      if (!imports.includes(pkgName)) imports.push(pkgName)
    }
    
    // Also check dynamic imports: import("package")
    const dynamicRegex = /import\s*\(["']([^"'.][^"']*)["']\)/g
    while ((match = dynamicRegex.exec(content)) !== null) {
      const pkg = match[1]
      if (pkg.startsWith(".") || pkg.startsWith("@/") || pkg.startsWith("~/")) continue
      const pkgName = pkg.startsWith("@") 
        ? pkg.split("/").slice(0, 2).join("/") 
        : pkg.split("/")[0]
      if (!imports.includes(pkgName)) imports.push(pkgName)
    }
    
    return imports
  } catch {
    return []
  }
}

/** Get currently installed packages from package.json */
async function getInstalledPackages(): Promise<Set<string>> {
  try {
    const pkgJson = await readFile(path.join(process.cwd(), "package.json"), "utf-8")
    const pkg = JSON.parse(pkgJson)
    const deps = new Set<string>()
    if (pkg.dependencies) Object.keys(pkg.dependencies).forEach(d => deps.add(d))
    if (pkg.devDependencies) Object.keys(pkg.devDependencies).forEach(d => deps.add(d))
    return deps
  } catch {
    return new Set()
  }
}

/** Common built-in/framework packages that don't need installation */
const BUILTIN_PACKAGES = new Set([
  "react", "react-dom", "next", "next/image", "next/link", "next/navigation",
  "fs", "path", "os", "crypto", "http", "https", "stream", "util", "events",
  "child_process", "buffer", "querystring", "url", "assert", "zlib"
])

/** Install missing npm packages */
async function installMissingPackages(packages: string[]): Promise<{ installed: string[], errors: string[] }> {
  const installedPkgs = await getInstalledPackages()
  const missing = packages.filter(pkg => !installedPkgs.has(pkg) && !BUILTIN_PACKAGES.has(pkg))
  
  const installed: string[] = []
  const errors: string[] = []
  
  if (missing.length === 0) return { installed, errors }
  
  // Install all missing packages in one command
  try {
    const cmd = `npm install ${missing.join(" ")} --save`
    execSync(cmd, {
      cwd: process.cwd(),
      timeout: 120000,
      stdio: ["pipe", "pipe", "pipe"],
    })
    installed.push(...missing)
  } catch (err: any) {
    // Try installing packages one by one if batch install fails
    for (const pkg of missing) {
      try {
        execSync(`npm install ${pkg} --save`, {
          cwd: process.cwd(),
          timeout: 60000,
          stdio: ["pipe", "pipe", "pipe"],
        })
        installed.push(pkg)
      } catch (e: any) {
        errors.push(`Failed to install ${pkg}: ${e.message?.slice(0, 100) || "unknown error"}`)
      }
    }
  }
  
  return { installed, errors }
}

/** Detect the export name from a .tsx file */
async function detectExportName(filePath: string): Promise<string | null> {
  try {
    const content = await readFile(filePath, "utf-8")
    // Look for: export function ComponentName / export const ComponentName / export default
    const fnMatch = content.match(/export\s+function\s+([A-Z]\w+)/)
    if (fnMatch) return fnMatch[1]
    const constMatch = content.match(/export\s+const\s+([A-Z]\w+)/)
    if (constMatch) return constMatch[1]
    const defaultMatch = content.match(/export\s+default\s+(?:function\s+)?([A-Z]\w+)/)
    if (defaultMatch) return defaultMatch[1]
    return null
  } catch {
    return null
  }
}

export async function GET() {
  const installed = await getInstalledComponents()
  return NextResponse.json({ installed })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { installCommand, category, name, description } = body

    if (!installCommand || !category) {
      return NextResponse.json({ error: "installCommand and category are required" }, { status: 400 })
    }

    const urlMatch = installCommand.match(/https:\/\/21st\.dev\/r\/([^\/\s]+)\/([^\/\s]+)/)
    if (!urlMatch) {
      return NextResponse.json({
        error: "Invalid 21st.dev install command. Expected: npx shadcn@latest add https://21st.dev/r/author/component-name",
      }, { status: 400 })
    }

    const author = urlMatch[1]
    const componentSlug = urlMatch[2]
    const componentId = `21-custom-${author}-${componentSlug}`

    const installed = await getInstalledComponents()
    if (installed.some((c) => c.id === componentId)) {
      return NextResponse.json({ error: "Component already installed", componentId }, { status: 409 })
    }

    // 1. Snapshot files before install
    const beforeFiles = await snapshotUIDir()

    // 2. Run the npx shadcn command with --overwrite to skip prompts
    const projectRoot = process.cwd()
    let cmd = installCommand.trim().replace(/^npx\s+/, "npx ")
    // Append --overwrite and --yes if not already present
    if (!cmd.includes("--overwrite")) cmd += " --overwrite"
    if (!cmd.includes("--yes")) cmd += " --yes"
    let installOutput = ""
    try {
      installOutput = execSync(cmd, {
        cwd: projectRoot,
        timeout: 60000,
        stdio: ["pipe", "pipe", "pipe"],
        env: { ...process.env, CI: "true" },
      }).toString()
    } catch (execErr: any) {
      // shadcn may exit non-zero but still install files — check stderr too
      installOutput = (execErr.stdout?.toString() || "") + (execErr.stderr?.toString() || "")
    }

    // 3. Detect new files
    const afterFiles = await snapshotUIDir()
    const newFiles = [...afterFiles].filter((f) => !beforeFiles.has(f) && f.endsWith(".tsx"))

    let filePath: string | null = null
    let exportName: string | null = null

    if (newFiles.length > 0) {
      // Pick the file that best matches the component slug
      const bestMatch = newFiles.find((f) => f.replace(".tsx", "") === componentSlug) || newFiles[0]
      filePath = `components/ui/${bestMatch}`
      exportName = await detectExportName(path.join(UI_DIR, bestMatch))
    } else {
      // Maybe the file already existed or was placed elsewhere — try to find it
      const guessFile = `${componentSlug}.tsx`
      try {
        await readFile(path.join(UI_DIR, guessFile), "utf-8")
        filePath = `components/ui/${guessFile}`
        exportName = await detectExportName(path.join(UI_DIR, guessFile))
      } catch {
        // File not found — component may not have installed correctly
      }
    }

    // 4. Detect and install missing npm dependencies
    let depsInstalled: string[] = []
    let depsErrors: string[] = []
    if (filePath) {
      const absolutePath = path.join(projectRoot, filePath)
      const externalImports = await extractExternalImports(absolutePath)
      const result = await installMissingPackages(externalImports)
      depsInstalled = result.installed
      depsErrors = result.errors
    }

    // 5. Generate the builder wrapper if we found the file
    if (filePath && exportName) {
      const wrapperDir = path.join(projectRoot, "lib", "page-builder", "components", "installed")
      await mkdir(wrapperDir, { recursive: true })

      const wrapperContent = `"use client"

import { ${exportName} } from "@/${filePath.replace(".tsx", "")}"

export function InstalledWrapper(props: any) {
  // Strip builder-internal props before passing to the real component
  const { __componentId, __nodeId, ...rest } = props
  return <${exportName} {...rest} />
}

export { ${exportName} }
`
      const wrapperPath = path.join(wrapperDir, `${componentSlug}.tsx`)
      await writeFile(wrapperPath, wrapperContent, "utf-8")
    }

    // 6. Save metadata
    const displayName = name || componentSlug.split("-").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")

    const newComponent: InstalledComponent = {
      id: componentId,
      name: displayName,
      description: description || `Component by ${author}`,
      category,
      author,
      slug: componentSlug,
      installCommand: installCommand.trim(),
      sourceUrl: `https://21st.dev/r/${author}/${componentSlug}`,
      filePath,
      exportName,
      installedAt: new Date().toISOString(),
    }

    installed.push(newComponent)
    await saveInstalledComponents(installed)

    return NextResponse.json({
      success: true,
      component: newComponent,
      fileInstalled: !!filePath,
      installOutput: installOutput.slice(0, 500),
      depsInstalled,
      depsErrors,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { componentId, newExportName } = body

    if (!componentId || !newExportName) {
      return NextResponse.json({ error: "componentId and newExportName required" }, { status: 400 })
    }

    const installed = await getInstalledComponents()
    const component = installed.find((c) => c.id === componentId)

    if (!component) {
      return NextResponse.json({ error: "Component not found" }, { status: 404 })
    }
    if (!component.filePath) {
      return NextResponse.json({ error: "Component has no file" }, { status: 400 })
    }

    // Re-detect exports to get accurate named vs default info
    const detected = await detectAllExports(path.join(UI_DIR, component.slug + ".tsx"))

    // Update the component metadata
    component.exportName = newExportName
    await saveInstalledComponents(installed)

    // Regenerate the wrapper file with the correct import syntax
    const projectRoot = process.cwd()
    const wrapperDir = path.join(projectRoot, "lib", "page-builder", "components", "installed")
    const wrapperContent = buildWrapperContent(newExportName, detected.named, component.filePath)
    const wrapperPath = path.join(wrapperDir, component.slug + ".tsx")
    await writeFile(wrapperPath, wrapperContent, "utf-8")

    return NextResponse.json({ success: true, component })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const componentId = searchParams.get("id")

    if (!componentId) {
      return NextResponse.json({ error: "Component ID required" }, { status: 400 })
    }

    const installed = await getInstalledComponents()
    const filtered = installed.filter((c) => c.id !== componentId)

    if (filtered.length === installed.length) {
      return NextResponse.json({ error: "Component not found" }, { status: 404 })
    }

    await saveInstalledComponents(filtered)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
