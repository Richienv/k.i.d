-- Supabase SQL Migration for KFY Client Management & Subscriptions
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Clients table (synced from local SQLite)
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  brand_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  whatsapp_number TEXT,
  subdomain TEXT UNIQUE,
  openclaw_workspace_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on clients
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Subscriptions table for yearly billing model
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  plan TEXT NOT NULL CHECK (plan IN ('starter', 'growth', 'enterprise')),
  billing_cycle TEXT NOT NULL DEFAULT 'yearly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'trial')),
  start_date TIMESTAMPTZ DEFAULT NOW(),
  end_date TIMESTAMPTZ,
  price DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  next_billing_date TIMESTAMPTZ,
  payment_method TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on subscriptions
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Bot health monitoring table
CREATE TABLE IF NOT EXISTS bot_health (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('healthy', 'degraded', 'offline', 'error')),
  uptime_percent DECIMAL(5, 2) DEFAULT 99.9,
  messages_processed_24h INTEGER DEFAULT 0,
  leads_generated_24h INTEGER DEFAULT 0,
  last_response_time_ms INTEGER,
  errors_24h INTEGER DEFAULT 0,
  last_health_check_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on bot_health
ALTER TABLE bot_health ENABLE ROW LEVEL SECURITY;

-- Bot activity logs
CREATE TABLE IF NOT EXISTS bot_activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'message_received', 'message_sent', 'lead_qualified', 
    'meeting_booked', 'error', 'channel_connected', 'channel_disconnected'
  )),
  description TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on bot_activity_logs
ALTER TABLE bot_activity_logs ENABLE ROW LEVEL SECURITY;

-- Admin users table
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'support')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_clients_status ON clients(status);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_subscriptions_client_id ON subscriptions(client_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_next_billing ON subscriptions(next_billing_date);
CREATE INDEX idx_bot_health_client_id ON bot_health(client_id);
CREATE INDEX idx_bot_health_status ON bot_health(status);
CREATE INDEX idx_bot_activity_client_id ON bot_activity_logs(client_id);
CREATE INDEX idx_bot_activity_event_type ON bot_activity_logs(event_type);
CREATE INDEX idx_bot_activity_created_at ON bot_activity_logs(created_at);

-- View: Client subscriptions summary
CREATE OR REPLACE VIEW client_subscriptions AS
SELECT 
  c.id as client_id,
  c.brand_name,
  c.email,
  c.status as client_status,
  s.id as subscription_id,
  s.plan,
  s.billing_cycle,
  s.status as subscription_status,
  s.price,
  s.end_date,
  s.next_billing_date,
  CASE 
    WHEN s.end_date IS NOT NULL THEN 
      EXTRACT(DAY FROM (s.end_date - NOW()))::INTEGER
    ELSE NULL
  END as days_until_renewal
FROM clients c
LEFT JOIN subscriptions s ON c.id = s.client_id AND s.status = 'active'
ORDER BY c.brand_name;

-- View: Bot health summary
CREATE OR REPLACE VIEW bot_health_summary AS
SELECT 
  c.id as client_id,
  c.brand_name,
  bh.workspace_id,
  bh.status,
  bh.uptime_percent,
  bh.messages_processed_24h,
  bh.leads_generated_24h,
  bh.errors_24h,
  bh.last_response_time_ms,
  bh.last_health_check_at
FROM clients c
LEFT JOIN bot_health bh ON c.id = bh.client_id
ORDER BY bh.last_health_check_at DESC;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_clients_updated_at ON clients;
CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;
CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_bot_health_updated_at ON bot_health;
CREATE TRIGGER update_bot_health_updated_at
  BEFORE UPDATE ON bot_health
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS Policies (allow all for now, adjust for production)
CREATE POLICY "Allow all" ON clients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON subscriptions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON bot_health FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON bot_activity_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON admin_users FOR ALL USING (true) WITH CHECK (true);
