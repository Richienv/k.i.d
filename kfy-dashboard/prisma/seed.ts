import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  const client = await prisma.client.create({
    data: {
      brandName: 'Coach Sarah',
      businessEmail: 'sarah@coaching.com',
      bookingLink: 'https://calendly.com/sarah/consultation',
      botTone: 'friendly',
      offerDescription: 'Business coaching for entrepreneurs',
      openclawWorkspaceId: 'openclaw_demo_workspace_123',
    },
  })

  console.log('✅ Created client:', client.brandName)

  await prisma.integration.createMany({
    data: [
      {
        clientId: client.id,
        provider: 'openclaw',
        status: 'active',
      },
      {
        clientId: client.id,
        provider: 'whatsapp',
        status: 'active',
      },
      {
        clientId: client.id,
        provider: 'gmail',
        status: 'active',
      },
    ],
  })

  console.log('✅ Created integrations')

  await prisma.setting.createMany({
    data: [
      { clientId: client.id, key: 'bot_mode', value: 'autopilot' },
      { clientId: client.id, key: 'landing_page_headline', value: 'Scale Your Business to 6 Figures' },
      { clientId: client.id, key: 'landing_page_subdomain', value: 'sarah' },
      { clientId: client.id, key: 'qualification_threshold', value: '70' },
    ],
  })

  console.log('✅ Created settings')

  const leads = await Promise.all([
    prisma.lead.create({
      data: {
        clientId: client.id,
        name: 'Budi Santoso',
        email: 'budi@startup.id',
        whatsapp: '+628123456789',
        source: 'landing_page',
        status: 'NEW',
        score: 0,
        need: 'Interested in business coaching',
      },
    }),
    prisma.lead.create({
      data: {
        clientId: client.id,
        name: 'Siti Rahmawati',
        email: 'siti@business.co.id',
        whatsapp: '+628987654321',
        source: 'whatsapp',
        status: 'QUALIFYING',
        score: 60,
        budget: '5-10 juta',
        timeline: 'within_30_days',
        need: 'Need help scaling my online store',
      },
    }),
    prisma.lead.create({
      data: {
        clientId: client.id,
        name: 'Ahmad Wijaya',
        email: 'ahmad@consulting.id',
        whatsapp: '+628555123456',
        source: 'email',
        status: 'QUALIFIED',
        score: 80,
        budget: '10-20 juta',
        timeline: 'within_30_days',
        need: 'Want to launch new product line',
        location: 'Jakarta',
      },
    }),
    prisma.lead.create({
      data: {
        clientId: client.id,
        name: 'Dewi Lestari',
        email: 'dewi@fashion.id',
        whatsapp: '+628777888999',
        source: 'landing_page',
        status: 'MEETING_BOOKED',
        score: 90,
        budget: '15-25 juta',
        timeline: 'within_30_days',
        need: 'Urgent: need strategy for Q2 launch',
        location: 'Bandung',
      },
    }),
  ])

  console.log('✅ Created', leads.length, 'leads')

  const waConversation = await prisma.conversation.create({
    data: {
      leadId: leads[1].id,
      channel: 'whatsapp',
    },
  })

  await prisma.message.createMany({
    data: [
      {
        conversationId: waConversation.id,
        content: 'Hi Siti, thanks for reaching out to Coach Sarah. I can help you with business coaching. Quick question: what are you looking to achieve?',
        senderType: 'bot',
        channel: 'whatsapp',
        createdAt: new Date('2025-02-07T09:00:00Z'),
      },
      {
        conversationId: waConversation.id,
        content: 'Need help scaling my online store',
        senderType: 'lead',
        channel: 'whatsapp',
        createdAt: new Date('2025-02-07T09:05:00Z'),
      },
      {
        conversationId: waConversation.id,
        content: 'Got it. Two quick questions so I can recommend the best option: 1) When do you want to start? 2) What\'s your budget range?',
        senderType: 'bot',
        channel: 'whatsapp',
        createdAt: new Date('2025-02-07T09:05:30Z'),
      },
      {
        conversationId: waConversation.id,
        content: 'I want to start within this month. Budget around 5-10 juta',
        senderType: 'lead',
        channel: 'whatsapp',
        createdAt: new Date('2025-02-07T09:10:00Z'),
      },
    ],
  })

  console.log('✅ Created WhatsApp conversation')

  const emailConversation = await prisma.conversation.create({
    data: {
      leadId: leads[2].id,
      channel: 'email',
    },
  })

  await prisma.message.createMany({
    data: [
      {
        conversationId: emailConversation.id,
        content: 'Hi Ahmad, thanks for your interest in Coach Sarah\'s program. I understand you want to launch a new product line. Let me ask a few quick questions to help you...',
        senderType: 'bot',
        channel: 'email',
        createdAt: new Date('2025-02-06T14:00:00Z'),
      },
      {
        conversationId: emailConversation.id,
        content: 'Yes, I have a 10-20 juta budget and want to start within 3 weeks. I\'m in Jakarta.',
        senderType: 'lead',
        channel: 'email',
        createdAt: new Date('2025-02-06T15:30:00Z'),
      },
      {
        conversationId: emailConversation.id,
        content: 'Perfect - sounds like a good fit. Here\'s the link to book a quick call: https://calendly.com/sarah/consultation',
        senderType: 'bot',
        channel: 'email',
        createdAt: new Date('2025-02-06T15:31:00Z'),
      },
    ],
  })

  console.log('✅ Created email conversation')

  await prisma.botAction.createMany({
    data: [
      {
        leadId: leads[0].id,
        actionType: 'welcome_sent',
        description: 'Sent welcome message via WhatsApp',
        createdAt: new Date('2025-02-07T10:00:00Z'),
      },
      {
        leadId: leads[1].id,
        actionType: 'qualification_started',
        description: 'Asked qualification questions',
        createdAt: new Date('2025-02-07T09:05:30Z'),
      },
      {
        leadId: leads[2].id,
        actionType: 'booking_link_sent',
        description: 'Sent booking link via email',
        createdAt: new Date('2025-02-06T15:31:00Z'),
      },
      {
        leadId: leads[3].id,
        actionType: 'meeting_confirmed',
        description: 'Meeting booked successfully',
        createdAt: new Date('2025-02-05T16:00:00Z'),
      },
    ],
  })

  console.log('✅ Created bot actions')

  await prisma.meeting.create({
    data: {
      leadId: leads[3].id,
      scheduledAt: new Date('2025-02-10T14:00:00Z'),
      status: 'booked',
      calendarEventId: 'cal_event_123',
      notes: 'Q2 product launch strategy session',
    },
  })

  console.log('✅ Created meeting')

  await prisma.webhookLog.createMany({
    data: [
      {
        source: 'openclaw',
        payload: JSON.stringify({
          event: 'message.received',
          lead_id: leads[1].id,
          message: 'Test message',
        }),
        processedAt: new Date(),
      },
      {
        source: 'landing_page',
        payload: JSON.stringify({
          event: 'form.submitted',
          name: 'Test Lead',
          email: 'test@example.com',
        }),
        processedAt: new Date(),
      },
    ],
  })

  console.log('✅ Created webhook logs')

  console.log('🎉 Seeding completed!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
