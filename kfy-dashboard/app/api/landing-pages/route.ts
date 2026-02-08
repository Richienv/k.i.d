import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/landing-pages — list all landing pages for the client
export async function GET() {
  try {
    const client = await prisma.client.findFirst({
      include: { settings: true },
    })
    if (!client) {
      return NextResponse.json({ data: [] })
    }

    // Each landing page is defined by a set of settings with a common prefix
    // Core settings: landing_page_subdomain, landing_page_headline
    // We also store per-page settings like lp_{subdomain}_headline, lp_{subdomain}_cta, etc.
    const subdomainSetting = client.settings.find(
      (s) => s.key === 'landing_page_subdomain'
    )

    // Gather all lp_ prefixed settings
    const lpSettings = client.settings.filter((s) => s.key.startsWith('lp_'))

    // Build a map of subdomain -> config
    const pages: Record<string, any> = {}

    // Legacy single landing page
    if (subdomainSetting) {
      const sub = subdomainSetting.value
      const headlineSetting = client.settings.find(
        (s) => s.key === 'landing_page_headline'
      )
      pages[sub] = {
        subdomain: sub,
        headline: headlineSetting?.value || client.brandName,
        description: client.offerDescription || '',
        status: 'live',
        clientId: client.id,
        createdAt: subdomainSetting.createdAt,
      }
    }

    // Additional landing pages from lp_ prefix
    for (const s of lpSettings) {
      const match = s.key.match(/^lp_(.+?)_(headline|description|cta|status)$/)
      if (match) {
        const [, sub, field] = match
        if (!pages[sub]) {
          pages[sub] = {
            subdomain: sub,
            headline: '',
            description: '',
            cta: 'Get Started',
            status: 'draft',
            clientId: client.id,
            createdAt: s.createdAt,
          }
        }
        pages[sub][field] = s.value
      }
    }

    const list = Object.values(pages).sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    return NextResponse.json({ data: list })
  } catch (error) {
    console.error('[landing-pages] GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}

// POST /api/landing-pages — create a new landing page
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { subdomain, headline, description, cta } = body

    if (!subdomain || !headline) {
      return NextResponse.json(
        { error: 'subdomain and headline are required' },
        { status: 400 }
      )
    }

    // Validate subdomain format
    const slug = subdomain
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')

    if (!slug) {
      return NextResponse.json(
        { error: 'Invalid subdomain' },
        { status: 400 }
      )
    }

    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ error: 'No client found' }, { status: 404 })
    }

    // Check if subdomain already exists
    const existing = await prisma.setting.findFirst({
      where: {
        clientId: client.id,
        key: 'landing_page_subdomain',
        value: slug,
      },
    })

    const existingLp = await prisma.setting.findFirst({
      where: {
        clientId: client.id,
        key: `lp_${slug}_headline`,
      },
    })

    if (existing || existingLp) {
      return NextResponse.json(
        { error: 'Subdomain already exists' },
        { status: 409 }
      )
    }

    // Store as lp_ prefixed settings
    await prisma.setting.createMany({
      data: [
        { clientId: client.id, key: `lp_${slug}_headline`, value: headline },
        {
          clientId: client.id,
          key: `lp_${slug}_description`,
          value: description || '',
        },
        {
          clientId: client.id,
          key: `lp_${slug}_cta`,
          value: cta || 'Get Started',
        },
        { clientId: client.id, key: `lp_${slug}_status`, value: 'live' },
      ],
    })

    // Also create the landing_page_subdomain setting so the /lp/[subdomain] route works
    await prisma.setting.create({
      data: {
        clientId: client.id,
        key: 'landing_page_subdomain',
        value: slug,
      },
    }).catch(() => {
      // May already exist if this is the first page, upsert instead
    })

    // Store headline in the standard setting too
    await prisma.setting.upsert({
      where: {
        clientId_key: { clientId: client.id, key: `landing_page_headline_${slug}` },
      },
      create: {
        clientId: client.id,
        key: `landing_page_headline_${slug}`,
        value: headline,
      },
      update: { value: headline },
    })

    return NextResponse.json({
      data: {
        subdomain: slug,
        headline,
        description: description || '',
        cta: cta || 'Get Started',
        status: 'live',
        url: `/lp/${slug}`,
      },
    })
  } catch (error) {
    console.error('[landing-pages] POST error:', error)
    return NextResponse.json({ error: 'Failed to create' }, { status: 500 })
  }
}
