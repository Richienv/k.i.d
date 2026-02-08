import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { openclawAPI, generateSoulMd, generateConfigYaml } from '@/lib/openclaw-api'

const DEPLOYMENT_STEPS = [
  'create_openclaw_workspace',
  'configure_bot_personality',
  'setup_whatsapp_business',
  'connect_gmail',
  'generate_landing_page',
  'deploy_landing_page',
  'connect_webhooks',
  'verify_all_systems',
]

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { brandName, email, whatsappNumber, offerDescription, botTone, bookingLink } = body

    if (!brandName || !email) {
      return NextResponse.json(
        { error: 'Brand name and email are required' },
        { status: 400 }
      )
    }

    // Create or get client
    let client = await prisma.client.findFirst({
      where: { businessEmail: email },
    })

    if (!client) {
      const subdomain = brandName
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')

      client = await prisma.client.create({
        data: {
          brandName,
          businessEmail: email,
          whatsappNumber,
          offerDescription,
          botTone: botTone || 'friendly',
          bookingLink,
          subdomain,
        },
      })
    }

    // Create deployment job
    const job = await prisma.deploymentJob.create({
      data: {
        clientId: client.id,
        status: 'provisioning',
        currentStep: DEPLOYMENT_STEPS[0],
        currentStepStatus: 'pending',
        completedSteps: '[]',
        estimatedTime: 90,
      },
    })

    // Start background deployment worker (non-blocking)
    deployWorker(job.id, client).catch((error) => {
      console.error('[Deploy] Worker error:', error)
    })

    return NextResponse.json({
      data: {
        jobId: job.id,
        status: 'provisioning',
        estimatedTime: 90,
        dashboardUrl: `/onboarding/${job.id}`,
      },
    })
  } catch (error) {
    console.error('[Deploy] POST error:', error)
    return NextResponse.json({ error: 'Failed to start deployment' }, { status: 500 })
  }
}

// Background deployment worker
async function deployWorker(jobId: string, client: any) {
  const updateStep = async (step: string, status: 'running' | 'completed' | 'failed') => {
    const job = await prisma.deploymentJob.findUnique({ where: { id: jobId } })
    if (!job) return

    const completed = JSON.parse(job.completedSteps)
    if (status === 'completed' && !completed.includes(step)) {
      completed.push(step)
    }

    await prisma.deploymentJob.update({
      where: { id: jobId },
      data: {
        currentStep: step,
        currentStepStatus: status,
        completedSteps: JSON.stringify(completed),
      },
    })
  }

  try {
    // STEP 1: Create OpenClaw Workspace
    await updateStep('create_openclaw_workspace', 'running')
    const workspace = await openclawAPI.createWorkspace({
      name: `${client.brandName} - KFY`,
      plan: 'standard',
      region: 'asia-southeast1',
    })
    await prisma.client.update({
      where: { id: client.id },
      data: { openclawWorkspaceId: workspace.id },
    })
    await updateStep('create_openclaw_workspace', 'completed')

    // STEP 2: Configure Bot Personality
    await updateStep('configure_bot_personality', 'running')
    await openclawAPI.uploadConfig(workspace.id, {
      'soul.md': generateSoulMd(client.brandName, client.offerDescription || ''),
      'config.yaml': generateConfigYaml(client),
    })
    await updateStep('configure_bot_personality', 'completed')

    // STEP 3: Setup WhatsApp Business
    await updateStep('setup_whatsapp_business', 'running')
    if (client.whatsappNumber) {
      await openclawAPI.connectChannel(workspace.id, 'whatsapp', {
        provider: 'whatsapp',
        credentials: { phoneNumber: client.whatsappNumber },
      })
      await prisma.integration.create({
        data: {
          clientId: client.id,
          provider: 'whatsapp',
          status: 'connected',
          credentialsJson: JSON.stringify({ phoneNumber: client.whatsappNumber }),
        },
      })
    }
    await updateStep('setup_whatsapp_business', 'completed')

    // STEP 4: Connect Gmail
    await updateStep('connect_gmail', 'running')
    if (client.businessEmail) {
      await openclawAPI.connectChannel(workspace.id, 'gmail', {
        provider: 'gmail',
        credentials: { email: client.businessEmail },
      })
      await prisma.integration.upsert({
        where: { clientId_provider: { clientId: client.id, provider: 'gmail' } },
        create: {
          clientId: client.id,
          provider: 'gmail',
          status: 'connected',
          credentialsJson: JSON.stringify({ email: client.businessEmail }),
        },
        update: { status: 'connected' },
      })
    }
    await updateStep('connect_gmail', 'completed')

    // STEP 5: Generate Landing Page
    await updateStep('generate_landing_page', 'running')
    await prisma.setting.createMany({
      data: [
        { clientId: client.id, key: `lp_${client.subdomain}_headline`, value: client.brandName },
        {
          clientId: client.id,
          key: `lp_${client.subdomain}_description`,
          value: client.offerDescription || 'Transform your business',
        },
        { clientId: client.id, key: `lp_${client.subdomain}_cta`, value: 'Get Started' },
        { clientId: client.id, key: `lp_${client.subdomain}_status`, value: 'live' },
      ],
    })
    await updateStep('generate_landing_page', 'completed')

    // STEP 6: Deploy Landing Page
    await updateStep('deploy_landing_page', 'running')
    const landingPageUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3456'}/lp/${client.subdomain}`
    await updateStep('deploy_landing_page', 'completed')

    // STEP 7: Connect Webhooks
    await updateStep('connect_webhooks', 'running')
    await openclawAPI.setWebhook(workspace.id, {
      url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3456'}/api/webhooks/openclaw`,
      events: ['message.received', 'status.changed', 'meeting.booked'],
    })
    await updateStep('connect_webhooks', 'completed')

    // STEP 8: Verify All Systems
    await updateStep('verify_all_systems', 'running')
    const health = await openclawAPI.checkHealth(workspace.id)
    if (health.isRunning) {
      await updateStep('verify_all_systems', 'completed')

      // Mark deployment as completed
      await prisma.deploymentJob.update({
        where: { id: jobId },
        data: {
          status: 'completed',
          dashboardUrl: `/dashboard?client=${client.id}`,
          landingPageUrl,
          completedAt: new Date(),
        },
      })
    } else {
      throw new Error('Health check failed')
    }
  } catch (error: any) {
    await prisma.deploymentJob.update({
      where: { id: jobId },
      data: {
        status: 'failed',
        errorMessage: error.message || 'Deployment failed',
      },
    })
    console.error('[DeployWorker] Error:', error)
  }
}

// GET endpoint to check deployment status
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const jobId = searchParams.get('jobId')

  if (!jobId) {
    return NextResponse.json({ error: 'Job ID required' }, { status: 400 })
  }

  const job = await prisma.deploymentJob.findUnique({
    where: { id: jobId },
    include: { client: true },
  })

  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  return NextResponse.json({
    data: {
      jobId: job.id,
      status: job.status,
      currentStep: job.currentStep,
      currentStepStatus: job.currentStepStatus,
      completedSteps: JSON.parse(job.completedSteps || '[]'),
      allSteps: DEPLOYMENT_STEPS,
      errorMessage: job.errorMessage,
      dashboardUrl: job.dashboardUrl,
      landingPageUrl: job.landingPageUrl,
      client: {
        brandName: job.client.brandName,
        subdomain: job.client.subdomain,
      },
    },
  })
}
