"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  Calendar,
  Settings,
  Circle,
  FileText,
  BarChart3,
  Shield,
  Bot,
  MessageSquare,
  Kanban,
} from "lucide-react"

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/leads", label: "Leads", icon: Users },
  { href: "/dashboard/leads/pipeline", label: "Pipeline", icon: Kanban },
  { href: "/dashboard/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/dashboard/meetings", label: "Meetings", icon: Calendar },
  { href: "/dashboard/bot", label: "Bot Control", icon: Bot },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/landing-pages", label: "Landing Pages", icon: FileText },
  { href: "/dashboard/admin/clients", label: "Admin", icon: Shield },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-56 flex-col border-r border-border/60 bg-background">
      <div className="flex h-14 items-center px-5">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-foreground/20">
            <span className="font-serif text-sm font-bold leading-none">K</span>
          </div>
          <span className="font-serif text-base font-semibold tracking-tight">KidForYou</span>
        </Link>
      </div>

      <nav className="flex-1 px-3 pt-4">
        <Link
          href="/onboarding"
          className="mb-4 flex items-center justify-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
        >
          <Circle className="h-3 w-3 fill-background" />
          Deploy New Client
        </Link>
        
        <div className="mb-3 px-2">
          <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">
            Menu
          </span>
        </div>
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>

      <div className="border-t border-border/60 px-5 py-3">
        <div className="flex items-center gap-2">
          <Circle className="h-2 w-2 fill-success text-success" />
          <span className="text-[11px] font-medium text-muted-foreground">ClawdBot Online</span>
        </div>
      </div>
    </aside>
  )
}
