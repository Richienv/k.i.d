import { NextRequest, NextResponse } from "next/server"
import { readFile, writeFile, mkdir, readdir, access } from "fs/promises"
import { execSync } from "child_process"
import path from "path"
import { constants as fsConstants } from "fs"

export interface DependencyIssue {
  type: "missing-local-import" | "missing-npm-package" | "required-prop" | "missing-asset"
  name: string
  detail: string
  /** For missing-local-import: the import path; for required-prop: the prop name */
  path?: string
  /** Whether this issue can be auto-fixed */
  autoFixable?: boolean
}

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
  /** Detected dependency issues after installation */
  issues?: DependencyIssue[]
  /** Required props extracted from TypeScript interface */
  requiredProps?: { name: string; type: string }[]
  /** All new files that were created during install */
  installedFiles?: string[]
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

/** Detect all exports (named + default) from a .tsx file */
async function detectAllExports(filePath: string): Promise<{ named: string[]; defaultExport: string | null }> {
  try {
    const content = await readFile(filePath, "utf-8")
    const named: string[] = []
    // Named exports: export function X, export const X, export { X }
    const fnMatches = content.matchAll(/export\s+function\s+([A-Z]\w+)/g)
    for (const m of fnMatches) named.push(m[1])
    const constMatches = content.matchAll(/export\s+const\s+([A-Z]\w+)/g)
    for (const m of constMatches) named.push(m[1])
    // Default
    const defaultMatch = content.match(/export\s+default\s+(?:function\s+)?([A-Z]\w+)/)
    return { named, defaultExport: defaultMatch?.[1] || null }
  } catch {
    return { named: [], defaultExport: null }
  }
}

/** Build wrapper file content for an installed component */
function buildWrapperContent(exportName: string, namedExports: string[], filePath: string): string {
  const importPath = `@/${filePath.replace(".tsx", "")}`
  const isNamed = namedExports.includes(exportName)
  const importStatement = isNamed
    ? `import { ${exportName} } from "${importPath}"`
    : `import ${exportName} from "${importPath}"`
  return `"use client"

${importStatement}

export function InstalledWrapper(props: any) {
  const { __componentId, __nodeId, ...rest } = props
  return <${exportName} {...rest} />
}

export { ${exportName} }
`
}

/** Check if a file exists */
async function fileExists(fp: string): Promise<boolean> {
  try {
    await access(fp, fsConstants.F_OK)
    return true
  } catch {
    return false
  }
}

/** Extract all local imports from a component file */
async function extractLocalImports(filePath: string): Promise<string[]> {
  try {
    const content = await readFile(filePath, "utf-8")
    const imports: string[] = []
    // Match @/ alias imports and relative imports
    const importRegex = /import\s+(?:[^"']+\s+from\s+)?["'](@\/[^"']+|\.\.?\/[^"']+)["']/g
    let match
    while ((match = importRegex.exec(content)) !== null) {
      imports.push(match[1])
    }
    // Dynamic imports
    const dynRegex = /import\s*\(["'](@\/[^"']+|\.\.?\/[^"']+)["']\)/g
    while ((match = dynRegex.exec(content)) !== null) {
      imports.push(match[1])
    }
    return imports
  } catch {
    return []
  }
}

/** Extract required props from TypeScript interface/type in a component file */
async function extractRequiredProps(filePath: string): Promise<{ name: string; type: string; hasDefault: boolean }[]> {
  try {
    const content = await readFile(filePath, "utf-8")
    const props: { name: string; type: string; hasDefault: boolean }[] = []

    // Find the main Props type/interface
    // Match: interface XxxProps { ... } or type XxxProps = { ... }
    const propsBlockRegex = /(?:interface|type)\s+\w*Props\w*(?:<[^>]*>)?\s*(?:=\s*)?\{([^}]+(?:\{[^}]*\}[^}]*)*)\}/g
    let blockMatch
    while ((blockMatch = propsBlockRegex.exec(content)) !== null) {
      const block = blockMatch[1]
      // Parse each prop line:  propName?: type  or  propName: type
      const propRegex = /^\s*(?:\/\/[^\n]*\n\s*|(?:\/\*\*[^*]*\*\/\s*))*([a-zA-Z_$][\w$]*)\s*(\??)\s*:\s*([^;\n]+)/gm
      let propMatch
      while ((propMatch = propRegex.exec(block)) !== null) {
        const propName = propMatch[1]
        const isOptional = propMatch[2] === "?"
        const propType = propMatch[3].trim()
        // Skip callback/function props and internal props
        if (propType.includes("=>") || propName.startsWith("on") || propName.startsWith("__")) continue
        if (!isOptional) {
          props.push({ name: propName, type: propType, hasDefault: false })
        }
      }
    }

    // Check which required props have defaults in the destructured function params
    // Match: function Component({ propName = defaultValue, ... }: Props)
    const destructureRegex = /(?:function\s+\w+|const\s+\w+\s*(?::\s*\w+)?\s*=\s*(?:(?:React\.FC|FC)\s*<[^>]*>\s*)?\(?)\s*\(\s*\{([^}]+)\}/g
    let destructMatch
    while ((destructMatch = destructureRegex.exec(content)) !== null) {
      const params = destructMatch[1]
      for (const prop of props) {
        // Check if this prop has a default value: propName = value
        const hasDefaultRegex = new RegExp(`\\b${prop.name}\\s*=\\s*`, "m")
        if (hasDefaultRegex.test(params)) {
          prop.hasDefault = true
        }
      }
    }

    return props
  } catch {
    return []
  }
}

/** Deep analysis of a component file — check local imports, required props, assets */
async function analyzeComponentFile(filePath: string): Promise<{
  issues: DependencyIssue[]
  requiredProps: { name: string; type: string }[]
  localImports: string[]
}> {
  const projectRoot = process.cwd()
  const issues: DependencyIssue[] = []
  const localImports = await extractLocalImports(filePath)

  // 1. Check local imports resolve to real files
  for (const imp of localImports) {
    let resolvedPath: string
    if (imp.startsWith("@/")) {
      resolvedPath = path.join(projectRoot, imp.replace("@/", ""))
    } else {
      resolvedPath = path.resolve(path.dirname(filePath), imp)
    }
    // Try .tsx, .ts, .jsx, .js, /index.tsx, /index.ts
    const candidates = [
      resolvedPath + ".tsx",
      resolvedPath + ".ts",
      resolvedPath + ".jsx",
      resolvedPath + ".js",
      resolvedPath,
      path.join(resolvedPath, "index.tsx"),
      path.join(resolvedPath, "index.ts"),
    ]
    const exists = await Promise.all(candidates.map(c => fileExists(c)))
    if (!exists.some(Boolean)) {
      const shortName = imp.split("/").pop() || imp
      issues.push({
        type: "missing-local-import",
        name: shortName,
        detail: `Import "${imp}" not found. This sub-component may need to be installed separately.`,
        path: imp,
        autoFixable: imp.includes("components/ui/"),
      })
    }
  }

  // 2. Extract required props (no default value)
  const allProps = await extractRequiredProps(filePath)
  const requiredNoDefault = allProps.filter(p => !p.hasDefault)
  for (const prop of requiredNoDefault) {
    issues.push({
      type: "required-prop",
      name: prop.name,
      detail: `Required prop "${prop.name}" (type: ${prop.type}) has no default value. The component will need this data to render.`,
      path: prop.name,
    })
  }

  // 3. Check for image/asset references that point to local files
  try {
    const content = await readFile(filePath, "utf-8")
    // Match src="/images/...", src="/assets/...", src="/public/..."
    const assetRegex = /(?:src|href)\s*=\s*["']\/(images|assets|public)\/([^"']+)["']/g
    let assetMatch
    while ((assetMatch = assetRegex.exec(content)) !== null) {
      const assetFolder = assetMatch[1]
      const assetRest = assetMatch[2]
      const assetRelPath = assetFolder === "public" ? assetRest : path.join(assetFolder, assetRest)
      const fullPath = path.join(projectRoot, "public", assetRelPath)
      if (!(await fileExists(fullPath))) {
        const referencedUrl = `/${assetFolder}/${assetRest}`
        const publicPath = `/public/${assetRelPath.replace(/\\/g, "/")}`
        issues.push({
          type: "missing-asset",
          name: referencedUrl,
          detail: `Referenced asset "${referencedUrl}" not found (expected at "${publicPath}"). You may need to add this image/file.`,
          path: publicPath,
        })
      }
    }
  } catch {}

  return {
    issues,
    requiredProps: requiredNoDefault.map(p => ({ name: p.name, type: p.type })),
    localImports,
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const validate = searchParams.get("validate")
  const componentId = searchParams.get("id")

  const installed = await getInstalledComponents()

  // If validate=true and id is provided, re-run deep analysis for that component
  if (validate === "true" && componentId) {
    const comp = installed.find(c => c.id === componentId)
    if (comp && comp.filePath) {
      const absolutePath = path.join(process.cwd(), comp.filePath)
      const analysis = await analyzeComponentFile(absolutePath)
      // Update stored issues
      comp.issues = analysis.issues.length > 0 ? analysis.issues : undefined
      comp.requiredProps = analysis.requiredProps.length > 0 ? analysis.requiredProps : undefined
      await saveInstalledComponents(installed)
      return NextResponse.json({ installed, validated: comp })
    }
  }

  return NextResponse.json({ installed })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { installCommand, category, name, description, replace } = body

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

    let installed = await getInstalledComponents()
    const existingIndex = installed.findIndex((c) => c.id === componentId)
    if (existingIndex !== -1) {
      if (replace) {
        // Remove the old entry so we can reinstall
        installed = installed.filter((c) => c.id !== componentId)
      } else {
        return NextResponse.json({ error: "Component already installed", componentId }, { status: 409 })
      }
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
      const detected = await detectAllExports(path.join(projectRoot, filePath))
      const wrapperContent = buildWrapperContent(exportName, detected.named, filePath)
      const wrapperPath = path.join(wrapperDir, `${componentSlug}.tsx`)
      await writeFile(wrapperPath, wrapperContent, "utf-8")
    }

    // 6. Deep dependency analysis — detect missing sub-components, required props, assets
    let issues: DependencyIssue[] = []
    let requiredProps: { name: string; type: string }[] = []
    if (filePath) {
      const absolutePath = path.join(projectRoot, filePath)
      const analysis = await analyzeComponentFile(absolutePath)
      issues = analysis.issues
      requiredProps = analysis.requiredProps
      // Add any npm dependency errors as issues too
      for (const err of depsErrors) {
        issues.push({
          type: "missing-npm-package",
          name: err.split(":")[0]?.replace("Failed to install ", "").trim() || "unknown",
          detail: err,
        })
      }
    }

    // 7. Save metadata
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
      issues: issues.length > 0 ? issues : undefined,
      requiredProps: requiredProps.length > 0 ? requiredProps : undefined,
      installedFiles: newFiles.length > 0 ? newFiles.map(f => `components/ui/${f}`) : undefined,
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
      issues,
      requiredProps,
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
