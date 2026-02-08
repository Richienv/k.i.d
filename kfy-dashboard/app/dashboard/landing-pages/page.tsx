import { prisma } from '@/lib/prisma'
import { LandingPagesClient } from './landing-pages-client'

async function getLandingPages() {
  const client = await prisma.client.findFirst({
    include: { settings: true },
  })
  if (!client) return { pages: [], clientId: '', appUrl: '' }

  const settingsMap = client.settings.reduce(
    (acc: Record<string, string>, s: { key: string; value: string }) => {
      acc[s.key] = s.value
      return acc
    },
    {} as Record<string, string>
  )

  const pages: any[] = []

  // Legacy page
  const legacySub = settingsMap.landing_page_subdomain
  if (legacySub) {
    pages.push({
      subdomain: legacySub,
      headline: settingsMap.landing_page_headline || client.brandName,
      description: client.offerDescription || '',
      status: 'live',
    })
  }

  // lp_ prefixed pages from automator
  const lpKeys = client.settings.filter((s) =>
    s.key.match(/^lp_(.+?)_headline$/)
  )
  for (const s of lpKeys) {
    const sub = s.key.replace(/^lp_/, '').replace(/_headline$/, '')
    if (sub === legacySub) continue // skip duplicate
    pages.push({
      subdomain: sub,
      headline: s.value,
      description: settingsMap[`lp_${sub}_description`] || '',
      status: settingsMap[`lp_${sub}_status`] || 'draft',
    })
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3456'

  return { pages, clientId: client.id, appUrl }
}

export default async function LandingPagesPage() {
  const { pages, clientId, appUrl } = await getLandingPages()

  return (
    <LandingPagesClient
      initialPages={pages}
      clientId={clientId}
      appUrl={appUrl}
    />
  )
}
