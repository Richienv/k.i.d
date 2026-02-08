import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const sampleNames = [
  'Andi Pratama', 'Rina Sari', 'Dimas Putra', 'Fitri Handayani',
  'Reza Firmansyah', 'Nadia Kusuma', 'Bayu Setiawan', 'Lina Marlina',
  'Fajar Nugroho', 'Putri Rahayu', 'Hendra Wijaya', 'Maya Anggraini',
]

const sampleNeeds = [
  'Interested in coaching program',
  'Want to scale my business',
  'Looking for mentorship',
  'Need help with marketing strategy',
  'Want to launch new product',
  'Need business consultation',
]

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomPhone(): string {
  const prefix = ['+6281', '+6282', '+6285', '+6287', '+6288']
  return randomItem(prefix) + Math.floor(100000000 + Math.random() * 900000000).toString().slice(0, 8)
}

export async function POST() {
  try {
    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ error: 'No client found' }, { status: 404 })
    }

    const name = randomItem(sampleNames)
    const emailName = name.toLowerCase().replace(/\s+/g, '.')

    const lead = await prisma.lead.create({
      data: {
        clientId: client.id,
        name,
        email: `${emailName}@gmail.com`,
        whatsapp: randomPhone(),
        source: randomItem(['landing_page', 'whatsapp', 'email']),
        status: 'NEW',
        need: randomItem(sampleNeeds),
      },
    })

    const conversation = await prisma.conversation.create({
      data: {
        leadId: lead.id,
        channel: 'whatsapp',
      },
    })

    const welcomeMsg = `Hi ${name.split(' ')[0]}, thanks for reaching out to ${client.brandName}. I can help you with ${client.offerDescription || 'our services'}. Quick question: what are you looking to achieve?`

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: welcomeMsg,
        senderType: 'bot',
        channel: 'whatsapp',
      },
    })

    await prisma.botAction.create({
      data: {
        leadId: lead.id,
        actionType: 'welcome_sent',
        description: `Sent welcome message to ${name} via WhatsApp`,
      },
    })

    await prisma.lead.update({
      where: { id: lead.id },
      data: { status: 'CONTACTED' },
    })

    return NextResponse.json({
      success: true,
      data: { lead_id: lead.id, name, status: 'CONTACTED' },
    })
  } catch (error) {
    console.error('Simulate lead error:', error)
    return NextResponse.json({ error: 'Failed to simulate lead' }, { status: 500 })
  }
}
