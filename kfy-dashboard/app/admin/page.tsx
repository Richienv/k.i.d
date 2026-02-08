import { supabaseAdmin } from '@/lib/supabase'
import { AdminDashboard } from './admin-dashboard'

export default async function AdminPage() {
  const { data: clients } = await supabaseAdmin
    .from('clients')
    .select(`
      *,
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
    .order('created_at', { ascending: false })

  return <AdminDashboard initialClients={clients || []} />
}
