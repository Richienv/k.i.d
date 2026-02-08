import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "KFY - AI-Powered WhatsApp Sales Automation",
  description:
    "Deploy an AI-powered WhatsApp bot that qualifies leads, answers questions, and books meetings—24/7. Turn conversations into customers automatically.",
  openGraph: {
    title: "KFY - Turn Conversations Into Customers",
    description:
      "AI-powered WhatsApp automation for modern sales teams. Qualify leads, answer FAQs, and book meetings automatically.",
    type: "website",
  },
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
