import { NextRequest, NextResponse } from "next/server"
import { readFile, stat } from "fs/promises"
import path from "path"
import type { PageData } from "@/lib/page-builder/types"
import {
  generateNodeJsx,
  generateLayoutFile,
  generateGlobalsCss,
  generateTailwindConfig,
  generatePostcssConfig,
  generateTsConfig,
} from "@/lib/page-builder/code-generator"

interface InstalledComponent {
  id: string
  name: string
  slug: string
  filePath: string | null
  exportName: string | null
  author: string
}

interface AnalysisStep {
  id: string
  label: string
  status: "pending" | "done" | "warning"
  detail?: string
}

interface AnalysisResult {
  steps: AnalysisStep[]
  files: { path: string; content: string }[]
  binaryFiles: { path: string; base64: string }[]
  summary: {
    totalFiles: number
    componentFiles: number
    configFiles: number
    mediaAssets: number
    npmDependencies: string[]
    resolvedImports: number
    unresolvedImports: string[]
    warnings: string[]
  }
}

const INSTALLED_FILE = path.join(process.cwd(), "data", "builder-installed-components.json")
const PROJECT_ROOT = process.cwd()

async function getInstalledComponents(): Promise<InstalledComponent[]> {
  try {
    const content = await readFile(INSTALLED_FILE, "utf-8")
    return JSON.parse(content)
  } catch {
    return []
  }
}

async function readFileContent(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, "utf-8")
  } catch {
    return null
  }
}

async function resolveFilePath(basePath: string): Promise<string | null> {
  const extensions = [".tsx", ".ts", ".jsx", ".js", ""]
  const indexFiles = ["/index.tsx", "/index.ts", "/index.jsx", "/index.js"]

  for (const ext of extensions) {
    const candidate = basePath + ext
    try {
      const s = await stat(candidate)
      if (s.isFile()) return candidate
    } catch {
      continue
    }
  }

  for (const idx of indexFiles) {
    const candidate = basePath + idx
    try {
      const s = await stat(candidate)
      if (s.isFile()) return candidate
    } catch {
      continue
    }
  }

  return null
}

function extractImportPaths(content: string): string[] {
  const paths: string[] = []

  const staticRegex = /(?:import|export)\s+(?:[^"']*\s+from\s+)?["']([^"']+)["']/g
  let match
  while ((match = staticRegex.exec(content)) !== null) {
    paths.push(match[1])
  }

  const dynamicRegex = /import\s*\(\s*["']([^"']+)["']\s*\)/g
  while ((match = dynamicRegex.exec(content)) !== null) {
    paths.push(match[1])
  }

  const requireRegex = /require\s*\(\s*["']([^"']+)["']\s*\)/g
  while ((match = requireRegex.exec(content)) !== null) {
    paths.push(match[1])
  }

  return paths
}

async function deepResolveImports(
  filePath: string,
  collected: Map<string, string>,
  visited: Set<string>,
  unresolvedImports: Set<string>
): Promise<void> {
  const absolutePath = path.isAbsolute(filePath) ? filePath : path.resolve(PROJECT_ROOT, filePath)
  if (visited.has(absolutePath)) return
  visited.add(absolutePath)

  const content = await readFileContent(absolutePath)
  if (!content) return

  const relPath = path.relative(PROJECT_ROOT, absolutePath)
  collected.set(relPath, content)

  const imports = extractImportPaths(content)
  for (const imp of imports) {
    let targetBasePath: string | null = null

    if (imp.startsWith("@/")) {
      targetBasePath = path.join(PROJECT_ROOT, imp.replace("@/", ""))
    } else if (imp.startsWith("./") || imp.startsWith("../")) {
      targetBasePath = path.resolve(path.dirname(absolutePath), imp)
    } else {
      continue
    }

    const resolved = await resolveFilePath(targetBasePath)
    if (resolved) {
      await deepResolveImports(resolved, collected, visited, unresolvedImports)
    } else {
      unresolvedImports.add(imp)
    }
  }
}

async function validateAllImports(collectedFiles: Map<string, string>): Promise<string[]> {
  const unresolved: string[] = []

  for (const [filePath, content] of collectedFiles) {
    const imports = extractImportPaths(content)
    for (const imp of imports) {
      if (imp.startsWith("@/")) {
        const stripped = imp.replace("@/", "")
        const resolved = await resolveFilePath(path.join(PROJECT_ROOT, stripped))
        if (!resolved) unresolved.push(`${imp} (from ${filePath})`)
      } else if (imp.startsWith("./") || imp.startsWith("../")) {
        const currentDir = path.dirname(path.join(PROJECT_ROOT, filePath))
        const resolved = await resolveFilePath(path.resolve(currentDir, imp))
        if (!resolved) unresolved.push(`${imp} (from ${filePath})`)
      }
    }
  }

  return [...new Set(unresolved)]
}

function collectAllComponentIds(node: { componentId: string; children: any[] }): string[] {
  const ids: string[] = [node.componentId]
  if (node.children) {
    for (const child of node.children) ids.push(...collectAllComponentIds(child))
  }
  return ids
}

const MEDIA_EXTENSIONS = /\.(png|jpe?g|gif|svg|webp|ico|mp4|webm|mov|avi|mp3|wav|ogg|lottie|json)(\?[^"')\s]*)?$/i
const URL_REGEX = /https?:\/\/[^\s"'`<>()]+\.(png|jpe?g|gif|svg|webp|ico|mp4|webm|mov|avi|mp3|wav|ogg|lottie|json)(\?[^\s"'`<>()]*)?/gi

function extractMediaUrls(rootNode: any, sourceFiles: Map<string, string>): string[] {
  const urls = new Set<string>()

  function scanProps(obj: any) {
    if (!obj || typeof obj !== "object") {
      if (typeof obj === "string" && obj.startsWith("http") && MEDIA_EXTENSIONS.test(obj)) {
        urls.add(obj)
      }
      return
    }

    if (Array.isArray(obj)) {
      obj.forEach(scanProps)
      return
    }

    for (const v of Object.values(obj)) scanProps(v)
  }

  function scanNode(node: any) {
    if (node.props) scanProps(node.props)
    if (node.children) node.children.forEach(scanNode)
  }

  scanNode(rootNode)

  for (const content of sourceFiles.values()) {
    let match
    const regex = new RegExp(URL_REGEX.source, "gi")
    while ((match = regex.exec(content)) !== null) {
      urls.add(match[0])
    }
  }

  return [...urls]
}

async function fetchMediaAssets(urls: string[]): Promise<{ url: string; localPath: string; base64: string | null }[]> {
  const results: { url: string; localPath: string; base64: string | null }[] = []
  const seen = new Set<string>()

  for (const url of urls) {
    if (seen.has(url)) continue
    seen.add(url)

    let safeName = "asset"
    try {
      const urlObj = new URL(url)
      const parts = urlObj.pathname.split("/")
      const rawName = parts[parts.length - 1] || "asset"
      const cleaned = rawName.replace(/[^a-zA-Z0-9._-]/g, "_")
      const hash = url.split("").reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)
      const hashStr = Math.abs(hash).toString(36).slice(0, 6)
      const dotIdx = cleaned.lastIndexOf(".")
      safeName = dotIdx > 0
        ? `${cleaned.slice(0, dotIdx)}-${hashStr}${cleaned.slice(dotIdx)}`
        : `${cleaned}-${hashStr}.bin`
    } catch {
      const hash = url.split("").reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)
      safeName = `asset-${Math.abs(hash).toString(36).slice(0, 6)}.bin`
    }

    const localPath = `public/assets/${safeName}`

    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
      if (!res.ok) {
        results.push({ url, localPath, base64: null })
        continue
      }
      const buffer = await res.arrayBuffer()
      const base64 = Buffer.from(buffer).toString("base64")
      results.push({ url, localPath, base64 })
    } catch {
      results.push({ url, localPath, base64: null })
    }
  }

  return results
}

/**
 * Recursively read all files from a component file and its local imports.
 * Returns a map of relative paths → content.
 */
async function resolveLocalImports(
  filePath: string,
  basePath: string,
  collected: Map<string, string>,
  visited: Set<string>
): Promise<void> {
  const absolutePath = path.resolve(basePath, filePath)
  if (visited.has(absolutePath)) return
  visited.add(absolutePath)

  const content = await readFileContent(absolutePath)
  if (!content) return

  // Store with relative path from project root
  const relPath = path.relative(PROJECT_ROOT, absolutePath)
  collected.set(relPath, content)

  // Find @/ alias imports and resolve them
  const importRegex = /from\s+["'](@\/[^"']+)["']/g
  let match
  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1].replace("@/", "")
    // Try .tsx, .ts, .jsx, .js extensions
    const extensions = [".tsx", ".ts", ".jsx", ".js", ""]
    for (const ext of extensions) {
      const candidate = path.join(PROJECT_ROOT, importPath + ext)
      try {
        const s = await stat(candidate)
        if (s.isFile()) {
          await resolveLocalImports(importPath + ext, PROJECT_ROOT, collected, visited)
          break
        }
      } catch {
        continue
      }
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageData } = body as { pageData: PageData }

    if (!pageData || !pageData.root) {
      return NextResponse.json({ error: "Invalid page data" }, { status: 400 })
    }

    const steps: AnalysisStep[] = []
    const warnings: string[] = []

    const usedNodeIds = collectAllComponentIds(pageData.root)
    steps.push({
      id: "scan-tree",
      label: "Scanning page tree",
      status: "done",
      detail: `Found ${usedNodeIds.length} component(s) on canvas`,
    })

    const installedComponents = await getInstalledComponents()
    const usedInstalled = installedComponents.filter((c) => usedNodeIds.includes(c.id))
    const builtinIds = usedNodeIds.filter((id) => !usedInstalled.some((c) => c.id === id))
    steps.push({
      id: "match-components",
      label: "Matching installed components",
      status: "done",
      detail: `${usedInstalled.length} installed, ${builtinIds.length} built-in`,
    })

    const componentFiles = new Map<string, string>()
    const visited = new Set<string>()
    const unresolvedImports = new Set<string>()

    for (const comp of usedInstalled) {
      if (!comp.filePath) continue
      const absPath = path.join(PROJECT_ROOT, comp.filePath)
      await deepResolveImports(absPath, componentFiles, visited, unresolvedImports)
    }

    const utilsPath = path.join(PROJECT_ROOT, "lib/utils.ts")
    await deepResolveImports(utilsPath, componentFiles, visited, unresolvedImports)

    steps.push({
      id: "resolve-deps",
      label: "Resolving file dependencies",
      status: unresolvedImports.size > 0 ? "warning" : "done",
      detail: `Resolved ${componentFiles.size} source file(s)${unresolvedImports.size > 0 ? `, ${unresolvedImports.size} unresolved` : ""}`,
    })

    const unresolvedList = await validateAllImports(componentFiles)
    if (unresolvedList.length > 0) {
      warnings.push(...unresolvedList.map((u) => `Unresolved import: ${u}`))
    }

    steps.push({
      id: "validate-imports",
      label: "Validating all imports",
      status: unresolvedList.length > 0 ? "warning" : "done",
      detail: unresolvedList.length > 0 ? `${unresolvedList.length} import(s) could not be verified` : "All imports verified",
    })

    const extraDeps = await collectExternalDeps(componentFiles)
    const npmDeps = extraDeps.map((d) => {
      const atIdx = d.lastIndexOf("@")
      return atIdx > 0 ? d.slice(0, atIdx) : d
    })

    steps.push({
      id: "collect-npm",
      label: "Detecting npm dependencies",
      status: "done",
      detail: `Found ${npmDeps.length} external package(s)`,
    })

    const mediaUrls = extractMediaUrls(pageData.root, componentFiles)
    const mediaAssets = await fetchMediaAssets(mediaUrls)
    const successfulMedia = mediaAssets.filter((m) => m.base64 !== null)
    const failedMedia = mediaAssets.filter((m) => m.base64 === null)
    if (failedMedia.length > 0) {
      warnings.push(...failedMedia.map((m) => `Failed to download: ${m.url}`))
    }

    for (const asset of successfulMedia) {
      // In Next.js, public/assets/file.png is served as /assets/file.png
      const publicUrl = asset.localPath.replace('public/', '/')
      for (const [filePath, content] of componentFiles) {
        if (content.includes(asset.url)) {
          componentFiles.set(filePath, content.split(asset.url).join(publicUrl))
        }
      }
    }

    steps.push({
      id: "collect-media",
      label: "Collecting media assets",
      status: failedMedia.length > 0 ? "warning" : "done",
      detail: `${successfulMedia.length} asset(s) downloaded${failedMedia.length > 0 ? `, ${failedMedia.length} failed` : ""}`,
    })

    const files: { path: string; content: string }[] = [
      { path: "app/layout.tsx", content: generateLayoutFile(pageData) },
      { path: "app/globals.css", content: generateGlobalsCss() },
      { path: "tailwind.config.ts", content: generateTailwindConfig() },
      { path: "postcss.config.js", content: generatePostcssConfig() },
      { path: "tsconfig.json", content: generateTsConfig() },
      { path: "next.config.js", content: `/** @type {import('next').NextConfig} */\nconst nextConfig = {\n  transpilePackages: [\n    "@paper-design/shaders-react",\n    "@paper-design/shaders",\n  ],\n}\nmodule.exports = nextConfig\n` },
    ]

    for (const [relPath, content] of componentFiles) {
      files.push({ path: relPath, content })
    }

    let pageCode = await generateExportPageCode(pageData, usedInstalled)
    for (const asset of successfulMedia) {
      // In Next.js, public/assets/file.png is served as /assets/file.png
      const publicUrl = asset.localPath.replace('public/', '/')
      pageCode = pageCode.split(asset.url).join(publicUrl)
    }
    files.push({ path: "app/page.tsx", content: pageCode })

    const packageJson = generateExportPackageJson(pageData, extraDeps)
    files.push({ path: "package.json", content: packageJson })

    files.push({ path: "README.md", content: generateReadme(pageData) })

    const binaryFiles = successfulMedia.map((m) => ({ path: m.localPath, base64: m.base64! }))
    const configCount = files.filter((f) =>
      ["package.json", "tsconfig.json", "tailwind.config.ts", "postcss.config.js", "next.config.js", "README.md"].includes(f.path)
    ).length

    steps.push({
      id: "generate-files",
      label: "Generating project files",
      status: "done",
      detail: `${files.length + binaryFiles.length} total file(s) ready`,
    })

    const analysis: AnalysisResult = {
      steps,
      files,
      binaryFiles,
      summary: {
        totalFiles: files.length + binaryFiles.length,
        componentFiles: componentFiles.size,
        configFiles: configCount,
        mediaAssets: successfulMedia.length,
        npmDependencies: npmDeps,
        resolvedImports: componentFiles.size,
        unresolvedImports: unresolvedList,
        warnings,
      },
    }

    return NextResponse.json(analysis)
  } catch (error: any) {
    console.error("Export error:", error)
    return NextResponse.json({ error: error.message || "Export failed" }, { status: 500 })
  }
}

/**
 * Generate page.tsx that imports and renders both builtin and installed components.
 */
async function usesDefaultExport(filePath: string, exportName: string): Promise<boolean> {
  const content = await readFileContent(path.join(PROJECT_ROOT, filePath))
  if (!content) return false
  const defaultExportRegex = new RegExp(`export\\s+default\\s+(function\\s+)?${exportName}\\b`)
  return defaultExportRegex.test(content)
}

async function generateExportPageCode(
  pageData: PageData,
  usedInstalled: InstalledComponent[]
): Promise<string> {
  // Build import map for installed components
  const importLines: string[] = []
  const componentMap = new Map<string, string>()

  for (const comp of usedInstalled) {
    if (!comp.filePath || !comp.exportName) continue
    const importPath = `@/${comp.filePath.replace(/\\.tsx?$/, "")}`
    const isDefault = await usesDefaultExport(comp.filePath, comp.exportName)
    if (isDefault) {
      importLines.push(`import ${comp.exportName} from "${importPath}"`)
    } else {
      importLines.push(`import { ${comp.exportName} } from "${importPath}"`)
    }
    componentMap.set(comp.id, comp.exportName)
  }

  // Generate sections
  const sections = pageData.root.children
    .map((child) => {
      const installedName = componentMap.get(child.componentId)
      if (installedName) {
        // Render installed component with its props
        const propsStr = Object.entries(child.props || {})
          .filter(([k]) => !k.startsWith("__"))
          .map(([k, v]) => {
            if (typeof v === "string") return `${k}="${v}"`
            return `${k}={${JSON.stringify(v)}}`
          })
          .join(" ")
        return `      <${installedName}${propsStr ? " " + propsStr : ""} />`
      }
      // Generate inline JSX for builtin components
      return generateNodeJsx(child)
    })
    .join("\n\n")

  const importsBlock = importLines.length > 0 ? importLines.join("\n") + "\n\n" : ""

  return `import type { Metadata } from "next"

${importsBlock}export const metadata: Metadata = {
  title: "${pageData.meta.title || "Landing Page"}",
  description: "${pageData.meta.description || ""}",
}

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white">
${sections}
    </main>
  )
}
`
}

/**
 * Collect external npm package names from all component source files.
 */
async function collectExternalDeps(
  files: Map<string, string>
): Promise<string[]> {
  const deps = new Set<string>()
  const builtins = new Set([
    "react", "react-dom", "next", "fs", "path", "os", "crypto",
    "http", "https", "stream", "util", "events",
  ])

  for (const content of files.values()) {
    const imports = extractImportPaths(content)
    for (const pkg of imports) {
      if (pkg.startsWith(".") || pkg.startsWith("@/") || pkg.startsWith("~/")) continue
      const pkgName = pkg.startsWith("@")
        ? pkg.split("/").slice(0, 2).join("/")
        : pkg.split("/")[0]
      if (!builtins.has(pkgName)) deps.add(pkgName)
    }
  }

  // Read versions from current package.json
  const result: string[] = []
  try {
    const pkgJson = JSON.parse(await readFile(path.join(PROJECT_ROOT, "package.json"), "utf-8"))
    const allDeps = { ...pkgJson.dependencies, ...pkgJson.devDependencies }
    for (const dep of deps) {
      result.push(allDeps[dep] ? `${dep}@${allDeps[dep]}` : dep)
    }
  } catch {
    result.push(...deps)
  }

  return result
}

function generateExportPackageJson(
  pageData: PageData,
  extraDeps: string[]
): string {
  const slug = pageData.slug || "landing-page"
  const deps: Record<string, string> = {
    next: "14.2.0",
    react: "^18",
    "react-dom": "^18",
  }

  // Add extra deps from components
  for (const dep of extraDeps) {
    const atIdx = dep.lastIndexOf("@")
    if (atIdx > 0) {
      deps[dep.slice(0, atIdx)] = dep.slice(atIdx + 1)
    } else {
      deps[dep] = "latest"
    }
  }

  // Common deps used by 21st.dev/shadcn components
  if (!deps["class-variance-authority"]) deps["class-variance-authority"] = "^0.7"
  if (!deps["clsx"]) deps["clsx"] = "^2"
  if (!deps["tailwind-merge"]) deps["tailwind-merge"] = "^2"
  if (!deps["lucide-react"]) deps["lucide-react"] = "^0.400"
  if (!deps["@radix-ui/react-slot"]) deps["@radix-ui/react-slot"] = "^1.0.2"
  if (!deps["framer-motion"]) deps["framer-motion"] = "^12"
  if (!deps["@paper-design/shaders-react"]) deps["@paper-design/shaders-react"] = "^0.0.71"

  return JSON.stringify(
    {
      name: slug,
      version: "0.1.0",
      private: true,
      scripts: {
        dev: "next dev",
        build: "next build",
        start: "next start",
      },
      dependencies: deps,
      devDependencies: {
        typescript: "^5",
        "@types/node": "^20",
        "@types/react": "^18",
        "@types/react-dom": "^18",
        tailwindcss: "^4",
        "@tailwindcss/postcss": "^4",
        postcss: "^8",
        autoprefixer: "^10",
      },
    },
    null,
    2
  )
}

function generateReadme(pageData: PageData): string {
  return `# ${pageData.meta.title || "Landing Page"}

${pageData.meta.description || "A landing page built with the KFY Page Builder."}

## Getting Started

\`\`\`bash
npm install
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) to view your page.

## Tech Stack

- **Next.js 14** — React framework
- **Tailwind CSS** — Utility-first CSS
- **TypeScript** — Type safety

## Project Structure

\`\`\`
app/
  layout.tsx    — Root layout with fonts
  page.tsx      — Your landing page
  globals.css   — Tailwind base styles
components/
  ui/           — UI components (from 21st.dev)
lib/
  utils.ts      — Utility helpers (cn)
\`\`\`
`
}
