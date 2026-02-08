"use client"

import { motion } from "framer-motion"
import { Bot, MessageSquare, Users, Zap, BarChart3, Globe } from "lucide-react"

const features = [
  {
    title: "AI Conversations",
    description: "Automate qualification and booking with human-like AI agents.",
    icon: Bot,
    className: "md:col-span-2 md:row-span-2",
  },
  {
    title: "Lead Capture",
    description: "High-converting landing pages generated in seconds.",
    icon: Users,
    className: "md:col-span-1 md:row-span-1",
  },
  {
    title: "Instant Deploy",
    description: "Launch your entire infrastructure with one click.",
    icon: Zap,
    className: "md:col-span-1 md:row-span-1",
  },
  {
    title: "Deep Analytics",
    description: "Track every conversation, lead, and conversion.",
    icon: BarChart3,
    className: "md:col-span-1 md:row-span-1",
  },
  {
    title: "Global Reach",
    description: "Connect via WhatsApp, Email, and more.",
    icon: Globe,
    className: "md:col-span-2 md:row-span-1",
  },
]

export function Features() {
  return (
    <section className="bg-[#0A0A0A] py-24 text-[#F5F5F0]">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mb-16 max-w-2xl">
          <h2 className="font-serif text-4xl font-medium md:text-5xl">
            Everything you need to <br />
            <span className="text-white/40">scale your empire.</span>
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3 md:grid-rows-2">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              viewport={{ once: true }}
              className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 transition-colors hover:bg-white/10 ${feature.className}`}
            >
              <div className="relative z-10 flex h-full flex-col justify-between">
                <div className="mb-8 h-12 w-12 rounded-full bg-white/10 p-3 text-amber-500">
                  <feature.icon className="h-full w-full" />
                </div>
                <div>
                  <h3 className="mb-2 font-serif text-2xl font-medium">{feature.title}</h3>
                  <p className="text-white/60">{feature.description}</p>
                </div>
              </div>

              {/* Decorative Gradient */}
              <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/5 blur-3xl transition-opacity group-hover:opacity-100" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
