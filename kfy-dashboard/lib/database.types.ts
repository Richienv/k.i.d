export type Database = {
  public: {
    Tables: {
      clients: {
        Row: {
          id: string
          brand_name: string
          email: string
          whatsapp_number: string | null
          subdomain: string | null
          openclaw_workspace_id: string | null
          status: 'active' | 'suspended' | 'cancelled'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          brand_name: string
          email: string
          whatsapp_number?: string | null
          subdomain?: string | null
          openclaw_workspace_id?: string | null
          status?: 'active' | 'suspended' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          brand_name?: string
          email?: string
          whatsapp_number?: string | null
          subdomain?: string | null
          openclaw_workspace_id?: string | null
          status?: 'active' | 'suspended' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
      }
      subscriptions: {
        Row: {
          id: string
          client_id: string
          plan: 'starter' | 'growth' | 'enterprise'
          billing_cycle: 'monthly' | 'yearly'
          status: 'active' | 'cancelled' | 'expired' | 'trial'
          start_date: string
          end_date: string | null
          price: number
          currency: string
          next_billing_date: string
          payment_method: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          client_id: string
          plan: 'starter' | 'growth' | 'enterprise'
          billing_cycle?: 'monthly' | 'yearly'
          status?: 'active' | 'cancelled' | 'expired' | 'trial'
          start_date?: string
          end_date?: string | null
          price: number
          currency?: string
          next_billing_date: string
          payment_method?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          plan?: 'starter' | 'growth' | 'enterprise'
          billing_cycle?: 'monthly' | 'yearly'
          status?: 'active' | 'cancelled' | 'expired' | 'trial'
          start_date?: string
          end_date?: string | null
          price?: number
          currency?: string
          next_billing_date?: string
          payment_method?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      bot_health: {
        Row: {
          id: string
          client_id: string
          workspace_id: string
          status: 'healthy' | 'degraded' | 'offline' | 'error'
          uptime_percent: number
          messages_processed_24h: number
          last_response_time_ms: number | null
          errors_24h: number
          last_check_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          client_id: string
          workspace_id: string
          status: 'healthy' | 'degraded' | 'offline' | 'error'
          uptime_percent?: number
          messages_processed_24h?: number
          last_response_time_ms?: number | null
          errors_24h?: number
          last_check_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          workspace_id?: string
          status?: 'healthy' | 'degraded' | 'offline' | 'error'
          uptime_percent?: number
          messages_processed_24h?: number
          last_response_time_ms?: number | null
          errors_24h?: number
          last_check_at?: string
          created_at?: string
          updated_at?: string
        }
      }
      bot_activity_logs: {
        Row: {
          id: string
          client_id: string
          event_type: 'message_received' | 'message_sent' | 'lead_qualified' | 'meeting_booked' | 'error' | 'channel_connected' | 'channel_disconnected'
          description: string
          metadata: Record<string, any> | null
          created_at: string
        }
        Insert: {
          id?: string
          client_id: string
          event_type: 'message_received' | 'message_sent' | 'lead_qualified' | 'meeting_booked' | 'error' | 'channel_connected' | 'channel_disconnected'
          description: string
          metadata?: Record<string, any> | null
          created_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          event_type?: 'message_received' | 'message_sent' | 'lead_qualified' | 'meeting_booked' | 'error' | 'channel_connected' | 'channel_disconnected'
          description?: string
          metadata?: Record<string, any> | null
          created_at?: string
        }
      }
      admin_users: {
        Row: {
          id: string
          email: string
          role: 'super_admin' | 'admin' | 'support'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          role: 'super_admin' | 'admin' | 'support'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          role?: 'super_admin' | 'admin' | 'support'
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      client_subscriptions: {
        Row: {
          client_id: string
          brand_name: string
          email: string
          subscription_id: string | null
          plan: string | null
          billing_cycle: string | null
          subscription_status: string | null
          days_until_renewal: number | null
        }
      }
      bot_health_summary: {
        Row: {
          client_id: string
          workspace_id: string
          brand_name: string
          status: string
          uptime_percent: number
          messages_processed_24h: number
          errors_24h: number
          last_check_at: string
        }
      }
    }
    Functions: {
      sync_client_to_supabase: {
        Args: { local_client_id: string }
        Returns: boolean
      }
    }
  }
}
