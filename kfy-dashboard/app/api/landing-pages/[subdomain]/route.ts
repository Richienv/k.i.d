import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

// PATCH /api/landing-pages/[subdomain] — update a landing page
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ subdomain: string }> }
) {
  try {
    const { subdomain } = await params
    const body = await request.json()
    const { headline, description, cta, status } = body

    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ error: 'No client found' }, { status: 404 })
    }

    // Check if this is a legacy page (landing_page_subdomain) or lp_ prefixed
    const legacySetting = await prisma.setting.findFirst({
      where: { clientId: client.id, key: 'landing_page_subdomain', value: subdomain },
    })

    const lpHeadline = await prisma.setting.findFirst({
      where: { clientId: client.id, key: `lp_${subdomain}_headline` },
    })

    if (!legacySetting && !lpHeadline) {
      return NextResponse.json({ error: 'Landing page not found' }, { status: 404 })
    }

    // Update lp_ prefixed settings (create them if they don't exist for legacy pages)
    const updates: { key: string; value: string }[] = []
    if (headline !== undefined) updates.push({ key: `lp_${subdomain}_headline`, value: headline })
    if (description !== undefined) updates.push({ key: `lp_${subdomain}_description`, value: description })
    if (cta !== undefined) updates.push({ key: `lp_${subdomain}_cta`, value: cta })
    if (status !== undefined) updates.push({ key: `lp_${subdomain}_status`, value: status })

    for (const u of updates) {
      await prisma.setting.upsert({
        where: { clientId_key: { clientId: client.id, key: u.key } },
        create: { clientId: client.id, key: u.key, value: u.value },
        update: { value: u.value },
      })
    }

    // Also update legacy headline setting if it exists
    if (headline !== undefined && legacySetting) {
      await prisma.setting.upsert({
        where: { clientId_key: { clientId: client.id, key: 'landing_page_headline' } },
        create: { clientId: client.id, key: 'landing_page_headline', value: headline },
        update: { value: headline },
      })
    }

    return NextResponse.json({ data: { subdomain, ...body } })
  } catch (error) {
    console.error('[landing-pages] PATCH error:', error)
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}

// DELETE /api/landing-pages/[subdomain] — delete a landing page
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ subdomain: string }> }
) {
  try {
    const { subdomain } = await params

    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ error: 'No client found' }, { status: 404 })
    }

    // Delete all lp_ prefixed settings for this subdomain
    await prisma.setting.deleteMany({
      where: {
        clientId: client.id,
        key: { startsWith: `lp_${subdomain}_` },
      },
    })

    // Delete legacy landing_page_subdomain if it matches
    await prisma.setting.deleteMany({
      where: {
        clientId: client.id,
        key: 'landing_page_subdomain',
        value: subdomain,
      },
    })

    // Delete associated headline setting
    await prisma.setting.deleteMany({
      where: {
        clientId: client.id,
        key: `landing_page_headline_${subdomain}`,
      },
    })

    // Also clean up legacy headline if the subdomain matched
    const remainingSubdomains = await prisma.setting.findFirst({
      where: { clientId: client.id, key: 'landing_page_subdomain' },
    })
    if (!remainingSubdomains) {
      await prisma.setting.deleteMany({
        where: { clientId: client.id, key: 'landing_page_headline' },
      })
    }

    return NextResponse.json({ data: { deleted: subdomain } })
  } catch (error) {
    console.error('[landing-pages] DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
