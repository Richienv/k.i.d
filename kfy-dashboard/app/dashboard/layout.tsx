import { Sidebar } from '@/components/sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="ml-56 flex flex-1 flex-col overflow-hidden">
        <div className="grid-bg flex-1 overflow-auto px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  )
}
