import { notFound } from "next/navigation"
import { readFile } from "fs/promises"
import path from "path"
import type { PageData } from "@/lib/page-builder/types"
import type { Metadata } from "next"
import { BuilderPageRenderer } from "./renderer"

const PAGES_DIR = path.join(process.cwd(), "data", "builder-pages")

async function getPageData(slug: string): Promise<PageData | null> {
  try {
    const filePath = path.join(PAGES_DIR, `${slug}.json`)
    const content = await readFile(filePath, "utf-8")
    return JSON.parse(content) as PageData
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const pageData = await getPageData(slug)
  if (!pageData) return { title: "Page Not Found" }

  return {
    title: pageData.meta.title,
    description: pageData.meta.description,
    ...(pageData.meta.ogImage
      ? { openGraph: { images: [pageData.meta.ogImage] } }
      : {}),
  }
}

export default async function PublishedPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const pageData = await getPageData(slug)

  if (!pageData) return notFound()

  return <BuilderPageRenderer pageData={pageData} />
}
