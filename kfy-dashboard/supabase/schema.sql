-- KFY Admin Dashboard - Supabase Schema
-- Run this in Supabase SQL Editor to create tables

-- Clients/Customers table
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name TEXT NOT NULL,
  business_email TEXT UNIQUE NOT NULL,
  subdomain TEXT UNIQUE,
  whatsapp_number TEXT,
  openclaw_workspace_id TEXT UNIQUE,
  booking_link TEXT,
  bot_tone TEXT DEFAULT 'friendly',
  offer_description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  plan_name TEXT NOT NULL DEFAULT 'yearly',
  status TEXT NOT NULL DEFAULT 'active', -- active, paused, cancelled, expired
  amount_usd DECIMAL(10, 2) NOT NULL,
  billing_cycle TEXT NOT NULL DEFAULT 'yearly', -- monthly, yearly
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  auto_renew BOOLEAN DEFAULT TRUE,
  payment_method TEXT,
  last_payment_date TIMESTAMP WITH TIME ZONE,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bot Health Monitoring table
CREATE TABLE IF NOT EXISTS bot_health (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running', -- running, stopped, error, degraded
  uptime_seconds INTEGER DEFAULT 0,
  messages_processed INTEGER DEFAULT 0,
  leads_generated INTEGER DEFAULT 0,
  error_count INTEGER DEFAULT 0,
  last_activity_at TIMESTAMP WITH TIME ZONE,
  last_health_check_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  cpu_usage DECIMAL(5, 2),
  memory_usage DECIMAL(5, 2),
  response_time_ms INTEGER,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bot Activity Log table (for detailed tracking)
CREATE TABLE IF NOT EXISTS bot_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL,
  event_type TEXT NOT NULL, -- message_sent, lead_qualified, meeting_booked, error, restart
  event_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Deployment Jobs table (track one-click deployments)
CREATE TABLE IF NOT EXISTS deployment_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'provisioning', -- provisioning, in_progress, completed, failed
  current_step TEXT,
  current_step_status TEXT,
  completed_steps JSONB DEFAULT '[]',
  error_message TEXT,
  dashboard_url TEXT,
  landing_page_url TEXT,
  estimated_time INTEGER DEFAULT 90,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_subscriptions_client_id ON subscriptions(client_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON subscriptions(end_date);
CREATE INDEX IF NOT EXISTS idx_bot_health_client_id ON bot_health(client_id);
CREATE INDEX IF NOT EXISTS idx_bot_health_status ON bot_health(status);
CREATE INDEX IF NOT EXISTS idx_bot_health_workspace_id ON bot_health(workspace_id);
CREATE INDEX IF NOT EXISTS idx_bot_activity_log_client_id ON bot_activity_log(client_id);
CREATE INDEX IF NOT EXISTS idx_bot_activity_log_created_at ON bot_activity_log(created_at);
CREATE INDEX IF NOT EXISTS idx_deployment_jobs_client_id ON deployment_jobs(client_id);
CREATE INDEX IF NOT EXISTS idx_deployment_jobs_status ON deployment_jobs(status);

-- Enable Row Level Security (RLS)
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE deployment_jobs ENABLE ROW LEVEL SECURITY;

-- Create policies (admin access only for now)
CREATE POLICY "Admin full access on clients" ON clients FOR ALL USING (true);
CREATE POLICY "Admin full access on subscriptions" ON subscriptions FOR ALL USING (true);
CREATE POLICY "Admin full access on bot_health" ON bot_health FOR ALL USING (true);
CREATE POLICY "Admin full access on bot_activity_log" ON bot_activity_log FOR ALL USING (true);
CREATE POLICY "Admin full access on deployment_jobs" ON deployment_jobs FOR ALL USING (true);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for auto-updating updated_at
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bot_health_updated_at BEFORE UPDATE ON bot_health
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_deployment_jobs_updated_at BEFORE UPDATE ON deployment_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
