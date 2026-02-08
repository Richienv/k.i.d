"use client"

import { ArrowRight, Check } from "lucide-react"
import Link from "next/link"
import { motion } from "framer-motion"

export function CTA() {
  return (
    <section className="bg-[#0A0A0A] py-32 text-[#F5F5F0]">
      <div className="mx-auto max-w-7xl px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-white/5 px-6 py-24 text-center md:px-20">
          {/* Background Glow */}
          <div className="absolute left-1/2 top-1/2 -z-10 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500/10 blur-[120px]" />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="mx-auto max-w-3xl"
          >
            <h2 className="mb-6 font-serif text-4xl font-medium md:text-6xl">
              Ready to automate your <br />
              <span className="text-white/40">growth?</span>
            </h2>
            
            <p className="mb-10 text-lg text-white/60">
              Join creators and businesses using KFY to monetize their audience on autopilot.
              One click to deploy, zero manual work.
            </p>

            <div className="mb-12 flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm text-white/80">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-amber-500" />
                <span>One-click Deployment</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-amber-500" />
                <span>AI Qualification</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-amber-500" />
                <span>24/7 Availability</span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/onboarding"
                className="group flex h-14 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#F5F5F0] px-8 text-sm font-medium text-[#0A0A0A] transition-transform hover:scale-105"
              >
                Start Now
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="mailto:contact@kidforyou.id"
                className="group flex h-14 w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-8 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                Contact Sales
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
