import { prisma } from "@/lib/prisma"
import { supabaseAdmin } from "@/lib/supabase"
import { AdminClientsClient } from "./admin-clients-client"

export default async function AdminClientsPage() {
  // Get clients from local database
  const clients = await prisma.client.findMany({
    include: {
      integrations: true,
      settings: true,
      deploymentJobs: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  })

  // Get Supabase subscription and bot health data
  const { data: supabaseData } = await supabaseAdmin
    .from('clients')
    .select(`
      id,
      openclaw_workspace_id,
      subscriptions (
        id,
        status,
        plan_name,
        amount_usd,
        start_date,
        end_date,
        next_billing_date,
        auto_renew
      ),
      bot_health (
        id,
        status,
        uptime_seconds,
        messages_processed,
        leads_generated,
        error_count,
        last_health_check_at
      )
    `)

  // Merge data from both sources
  const clientsWithStats = await Promise.all(
    clients.map(async (client) => {
      const leadsCount = await prisma.lead.count({
        where: { clientId: client.id },
      })
      const meetingsCount = await prisma.meeting.count({
        where: {
          lead: { clientId: client.id },
          scheduledAt: { gte: new Date() },
        },
      })

      // Find matching Supabase data
      const supabaseClient = supabaseData?.find(
        (sc) => sc.openclaw_workspace_id === client.openclawWorkspaceId
      )

      return {
        ...client,
        leadsCount,
        meetingsCount,
        landingPageUrl: client.subdomain
          ? `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/lp/${client.subdomain}`
          : null,
        subscription: supabaseClient?.subscriptions?.[0] || null,
        botHealth: supabaseClient?.bot_health?.[0] || null,
      }
    })
  )

  return <AdminClientsClient initialClients={clientsWithStats} />
}
