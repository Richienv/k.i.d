import { prisma } from '@/lib/prisma'
import { SettingsForm } from './settings-form'
import { Wifi, WifiOff, Circle } from 'lucide-react'

async function getClientData() {
  const client = await prisma.client.findFirst({
    include: {
      settings: true,
      integrations: true,
    },
  })
  if (!client) return null

  const settingsMap = client.settings.reduce((acc: Record<string, string>, s: { key: string; value: string }) => {
    acc[s.key] = s.value
    return acc
  }, {} as Record<string, string>)

  return { client, settingsMap }
}

export default async function SettingsPage() {
  const data = await getClientData()

  if (!data) {
    return <div className="p-8 text-muted-foreground">No client data found.</div>
  }

  const { client, settingsMap } = data

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-bold tracking-tight">Settings.</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure your bot, brand, and integrations.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SettingsForm
          clientId={client.id}
          brandName={client.brandName}
          businessEmail={client.businessEmail || ''}
          bookingLink={client.bookingLink || ''}
          botTone={client.botTone}
          offerDescription={client.offerDescription || ''}
          botMode={settingsMap.bot_mode || 'autopilot'}
          qualificationThreshold={settingsMap.qualification_threshold || '70'}
        />

        <div className="space-y-5">
          {/* Integrations */}
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Integrations</h3>
            <div className="mt-4 space-y-2">
              {client.integrations.map((integration) => (
                <div
                  key={integration.id}
                  className="flex items-center justify-between rounded-md bg-secondary p-3"
                >
                  <div className="flex items-center gap-3">
                    {integration.status === 'active' ? (
                      <Wifi className="h-3.5 w-3.5 text-emerald-500" strokeWidth={1.5} />
                    ) : (
                      <WifiOff className="h-3.5 w-3.5 text-muted-foreground/40" strokeWidth={1.5} />
                    )}
                    <span className="text-sm font-medium capitalize">{integration.provider}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Circle
                      className={`h-1.5 w-1.5 ${
                        integration.status === 'active' ? 'fill-emerald-500 text-emerald-500' : 'fill-muted-foreground/30 text-muted-foreground/30'
                      }`}
                    />
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {integration.status === 'active' ? 'Connected' : integration.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bot Templates */}
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Bot Templates</h3>
            <div className="mt-4 space-y-1.5">
              {[
                { label: '#1 Welcome', desc: 'Sent when a new lead arrives' },
                { label: '#2 Qualify', desc: 'Asks budget & timeline questions' },
                { label: '#3 Booking', desc: 'Sends booking link to qualified leads' },
                { label: '#4 Reminder', desc: 'Follow-up after no response' },
                { label: '#5 Escalate', desc: 'Hands off to human' },
                { label: '#6 Confirm', desc: 'Confirms booked meeting' },
              ].map((template) => (
                <div
                  key={template.label}
                  className="flex items-center justify-between rounded-md px-3 py-2.5 transition-colors hover:bg-secondary"
                >
                  <div>
                    <p className="text-sm font-medium">{template.label}</p>
                    <p className="text-xs text-muted-foreground">{template.desc}</p>
                  </div>
                  <span className="rounded-full border border-border/60 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Active
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
