import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { LandingPageForm } from './landing-page-form'

async function getClientBySubdomain(subdomain: string) {
  // Try legacy landing_page_subdomain setting first
  let setting = await prisma.setting.findFirst({
    where: {
      key: 'landing_page_subdomain',
      value: subdomain,
    },
  })

  // If not found, try lp_ prefixed settings (from automator)
  if (!setting) {
    setting = await prisma.setting.findFirst({
      where: {
        key: `lp_${subdomain}_headline`,
      },
    })
  }

  if (!setting) return null

  const client = await prisma.client.findUnique({
    where: { id: setting.clientId },
    include: {
      settings: true,
    },
  })

  if (!client) return null

  const settingsMap = client.settings.reduce((acc: Record<string, string>, s: { key: string; value: string }) => {
    acc[s.key] = s.value
    return acc
  }, {} as Record<string, string>)

  return { client, settingsMap }
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ subdomain: string }>
}) {
  const { subdomain } = await params
  const data = await getClientBySubdomain(subdomain)

  if (!data) return notFound()

  const { client, settingsMap } = data
  const headline =
    settingsMap[`lp_${subdomain}_headline`] ||
    settingsMap.landing_page_headline ||
    client.brandName
  const tagline =
    settingsMap[`lp_${subdomain}_description`] ||
    client.offerDescription ||
    'Your journey starts here.'

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A0A0A] text-[#F5F5F0]">
      {/* ── Ambient Glow ────────────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 h-[600px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-[120px]"
          style={{ background: 'radial-gradient(ellipse, rgba(217,119,6,0.35) 0%, rgba(217,119,6,0.08) 50%, transparent 70%)' }}
        />
        <div className="absolute left-1/2 top-[40%] h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2"
          style={{
            background: 'conic-gradient(from 180deg at 50% 100%, transparent 0deg, rgba(217,119,6,0.15) 120deg, rgba(251,191,36,0.1) 180deg, rgba(217,119,6,0.15) 240deg, transparent 360deg)',
            borderRadius: '50% 50% 0 0',
          }}
        />
      </div>

      {/* ── Grid Overlay ────────────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 grid-bg-dark opacity-40" />

      {/* ── Floating Nav ────────────────────────────────────────────────── */}
      <header className="relative z-10">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-center px-6">
          <nav className="inline-flex items-center gap-6 rounded-full border border-white/10 bg-white/5 px-6 py-2 backdrop-blur-md">
            <span className="font-serif text-sm font-semibold tracking-tight">{client.brandName}</span>
            <span className="h-3 w-px bg-white/20" />
            <span className="text-xs text-white/50">About</span>
            <span className="text-xs text-white/50">Contact</span>
          </nav>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <main className="relative z-10 flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6">
        <div className="mx-auto w-full max-w-2xl text-center">
          <h1 className="font-serif text-5xl font-bold leading-[1.1] tracking-tight text-glow sm:text-6xl lg:text-7xl">
            {headline}
          </h1>

          {/* ── Capture Form ──────────────────────────────────────────── */}
          <div className="mt-10">
            <LandingPageForm clientId={client.id} brandName={client.brandName} />
          </div>

          <p className="mt-6 text-xs font-medium uppercase tracking-[0.2em] text-white/30">
            {tagline}
          </p>
        </div>
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-white/5 py-6">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <p className="text-[11px] text-white/25">
            © {new Date().getFullYear()} {client.brandName}. Powered by KidForYou.
          </p>
        </div>
      </footer>
    </div>
  )
}
