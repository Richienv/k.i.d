"use client"

import { ArrowRight, Sparkles } from "lucide-react"
import Link from "next/link"
import { motion } from "framer-motion"

export function Hero() {
  return (
    <section className="relative min-h-[90vh] w-full overflow-hidden bg-[#0A0A0A] text-[#F5F5F0]">
      {/* Background Gradients */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-[20%] left-1/2 h-[800px] w-[800px] -translate-x-1/2 rounded-full bg-amber-500/10 blur-[120px]" />
        <div className="absolute top-[20%] left-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-amber-900/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-center px-6 py-32 md:py-48">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl"
        >
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 backdrop-blur-sm">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-medium uppercase tracking-widest text-white/80">
              Audience Monetization Autopilot
            </span>
          </div>

          <h1 className="font-serif text-6xl font-medium leading-[1.1] tracking-tight md:text-8xl lg:text-9xl">
            Own your <br />
            <span className="text-white/40">audience.</span>
          </h1>

          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-white/60 md:text-xl">
            The all-in-one platform to capture leads, automate conversations, and 
            monetize your following. No manual work required.
          </p>

          <div className="mt-12 flex flex-col gap-4 sm:flex-row items-center">
            <Link
              href="/dashboard"
              className="group flex h-14 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#F5F5F0] px-8 text-sm font-medium text-[#0A0A0A] transition-transform hover:scale-105"
            >
              Get Started
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/onboarding"
              className="group flex h-14 w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-8 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              View Demo
            </Link>
          </div>
        </motion.div>

        {/* Floating UI Elements (Decorative) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, duration: 1 }}
          className="absolute right-0 top-1/2 hidden -translate-y-1/2 lg:block"
        >
          <div className="relative h-[600px] w-[500px] rounded-l-2xl border-y border-l border-white/10 bg-[#0A0A0A]/50 p-6 backdrop-blur-xl">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500/20" />
                <div className="h-3 w-3 rounded-full bg-amber-500/20" />
                <div className="h-3 w-3 rounded-full bg-emerald-500/20" />
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-white/40">Live Activity</div>
            </div>
            
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-start gap-4 rounded-lg border border-white/5 bg-white/5 p-4">
                  <div className="h-8 w-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-500 text-xs">AI</div>
                  <div className="flex-1 space-y-2">
                    <div className="h-2 w-24 rounded-full bg-white/20" />
                    <div className="h-2 w-full rounded-full bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
