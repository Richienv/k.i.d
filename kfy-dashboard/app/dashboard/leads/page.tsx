import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { StatusBadge } from '@/components/status-badge'
import { ArrowUpRight } from 'lucide-react'
import { LeadsFilter } from './leads-filter'

async function getLeads(status?: string, search?: string) {
  const client = await prisma.client.findFirst()
  if (!client) return []

  const where: any = { clientId: client.id }

  if (status && status !== 'ALL') {
    where.status = status
  }

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
    ]
  }

  return prisma.lead.findMany({
    where,
    orderBy: { lastActivityAt: 'desc' },
    include: {
      meetings: {
        where: { status: 'booked' },
        take: 1,
      },
    },
  })
}

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string }>
}) {
  const params = await searchParams
  const leads = await getLeads(params.status, params.search)

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-bold tracking-tight">Leads.</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage and track all your leads in one place.
        </p>
      </div>

      <LeadsFilter currentStatus={params.status} currentSearch={params.search} />

      <div className="rounded-lg border border-border/60 bg-card">
        {/* Table Header */}
        <div className="grid grid-cols-[1fr_120px_60px_100px_110px_50px] items-center gap-4 border-b border-border/60 px-5 py-2.5">
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Name</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Status</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Score</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Source</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Activity</span>
          <span />
        </div>

        {/* Rows */}
        {leads.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            No leads found.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="grid grid-cols-[1fr_120px_60px_100px_110px_50px] items-center gap-4 px-5 py-3 transition-colors hover:bg-secondary/30"
              >
                {/* Name */}
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-serif text-sm font-bold">
                    {lead.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{lead.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {lead.email || lead.whatsapp || '—'}
                    </p>
                  </div>
                </div>

                {/* Status */}
                <StatusBadge status={lead.status} />

                {/* Score */}
                <span className="font-serif text-sm font-bold tabular-nums">{lead.score}</span>

                {/* Source */}
                <span className="text-xs capitalize text-muted-foreground">
                  {lead.source.replace('_', ' ')}
                </span>

                {/* Last Activity */}
                <span className="text-xs tabular-nums text-muted-foreground">
                  {new Date(lead.lastActivityAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>

                {/* Action */}
                <Link href={`/dashboard/leads/${lead.id}`}>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-colors hover:text-foreground" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
