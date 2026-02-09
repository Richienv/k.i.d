"use client"

import { useState, useEffect, useRef } from "react"
import { motion, useScroll, useTransform, AnimatePresence, type Variants } from "framer-motion"
import {
  ArrowRight,
  MessageSquare,
  Calendar,
  BarChart3,
  Zap,
  Users,
  Shield,
  ChevronDown,
  Menu,
  X,
  Play,
  CheckCircle2,
  Bot,
  Sparkles,
  Clock,
  TrendingUp,
  Send,
  Star,
} from "lucide-react"
import Link from "next/link"

// Animation variants
const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
}

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
}

const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
}

// Navbar
function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#0B1120]/90 backdrop-blur-xl border-b border-white/5"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-semibold text-white">KFY</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-sm font-medium text-white/70 transition-colors hover:text-white"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm font-medium text-white/70 transition-colors hover:text-white"
            >
              How It Works
            </a>
            <a
              href="#pricing"
              className="text-sm font-medium text-white/70 transition-colors hover:text-white"
            >
              Pricing
            </a>
          </div>

          {/* CTA */}
          <div className="hidden items-center gap-4 md:flex">
            <Link
              href="/dashboard"
              className="text-sm font-medium text-white/70 transition-colors hover:text-white"
            >
              Login
            </Link>
            <Link href="/onboarding" className="kfy-btn-primary text-sm">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Mobile Menu */}
          <button
            className="text-white md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-white/5 bg-[#0B1120]/95 backdrop-blur-xl md:hidden"
          >
            <div className="space-y-4 px-4 py-6">
              <a href="#features" className="block text-white/80 hover:text-white">
                Features
              </a>
              <a href="#how-it-works" className="block text-white/80 hover:text-white">
                How It Works
              </a>
              <a href="#pricing" className="block text-white/80 hover:text-white">
                Pricing
              </a>
              <Link href="/dashboard" className="block text-white/80 hover:text-white">
                Login
              </Link>
              <Link href="/onboarding" className="kfy-btn-primary mt-4 inline-flex">
                Get Started
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}

// Typing Animation Demo
function TypingDemo() {
  const [text, setText] = useState("")
  const fullText = "Hi! I'm interested in your coaching program..."
  const [showResponse, setShowResponse] = useState(false)

  useEffect(() => {
    let index = 0
    const timer = setInterval(() => {
      if (index <= fullText.length) {
        setText(fullText.slice(0, index))
        index++
      } else {
        setTimeout(() => {
          setShowResponse(true)
          setTimeout(() => {
            setShowResponse(false)
            index = 0
            setText("")
          }, 3000)
        }, 500)
        clearInterval(timer)
      }
    }, 50)
    return () => clearInterval(timer)
  }, [showResponse])

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8, duration: 0.6 }}
      className="mx-auto mt-12 w-full max-w-lg"
    >
      <div className="kfy-glass-strong overflow-hidden rounded-2xl">
        {/* Chat Header */}
        <div className="flex items-center gap-3 border-b border-white/5 px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500">
            <MessageSquare className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-medium text-white">WhatsApp Bot</p>
            <p className="text-xs text-green-400">Online</p>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="space-y-3 p-4">
          {/* User Message */}
          <div className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-cyan-500/20 px-4 py-2 text-sm text-white">
              {text}
              <span className="ml-1 inline-block h-4 w-0.5 animate-typing-cursor bg-cyan-400" />
            </div>
          </div>

          {/* Bot Response */}
          <AnimatePresence>
            {showResponse && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex justify-start"
              >
                <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-white/10 px-4 py-2 text-sm text-white">
                  <p>Great to hear from you! 🎉</p>
                  <p className="mt-1 text-white/70">
                    I can help you learn more and book a free consultation. What's your main goal?
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

// Hero Section
function HeroSection() {
  const { scrollY } = useScroll()
  const backgroundY = useTransform(scrollY, [0, 500], [0, 150])

  return (
    <section className="relative min-h-screen overflow-hidden bg-[#0B1120]">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          style={{ y: backgroundY }}
          className="absolute -left-1/4 -top-1/4 h-[800px] w-[800px] rounded-full bg-cyan-500/10 blur-[120px]"
        />
        <motion.div
          style={{ y: backgroundY }}
          className="absolute -bottom-1/4 -right-1/4 h-[600px] w-[600px] rounded-full bg-blue-500/10 blur-[100px]"
        />
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-20" />
      </div>

      {/* Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6 lg:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-4xl text-center"
        >
          {/* Badge */}
          <motion.div variants={fadeInUp}>
            <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-4 py-2 text-xs font-medium tracking-wider text-cyan-400">
              <Sparkles className="h-3.5 w-3.5" />
              AI-POWERED SALES AUTOMATION
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            variants={fadeInUp}
            className="mt-8 text-5xl font-bold leading-tight tracking-tight text-white sm:text-6xl md:text-7xl"
          >
            Turn conversations into{" "}
            <span className="kfy-gradient-text">customers</span>
          </motion.h1>

          {/* Subtext */}
          <motion.p
            variants={fadeInUp}
            className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/60 md:text-xl"
          >
            Deploy an AI-powered WhatsApp bot that qualifies leads, answers questions,
            and books meetings—24/7. Watch your pipeline grow while you focus on
            closing deals.
          </motion.p>

          {/* CTAs */}
          <motion.div
            variants={fadeInUp}
            className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Link
              href="/onboarding"
              className="kfy-btn-primary px-8 py-4 text-base"
            >
              Start Free Trial
              <ArrowRight className="h-5 w-5" />
            </Link>
            <button className="kfy-btn-secondary px-8 py-4 text-base">
              <Play className="h-5 w-5" />
              Watch Demo
            </button>
          </motion.div>

          {/* Typing Demo */}
          <TypingDemo />

          {/* Stats */}
          <motion.div
            variants={fadeInUp}
            className="mt-16 grid grid-cols-2 gap-8 sm:grid-cols-4"
          >
            {[
              { value: "500+", label: "Active Bots" },
              { value: "2M+", label: "Messages Sent" },
              { value: "85%", label: "Lead Conversion" },
              { value: "24/7", label: "Availability" },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-3xl font-bold text-white md:text-4xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm text-white/50">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <ChevronDown className="h-6 w-6 animate-bounce text-white/40" />
      </motion.div>
    </section>
  )
}

// Feature Card
function FeatureCard({
  icon: Icon,
  title,
  description,
  delay,
}: {
  icon: React.ElementType
  title: string
  description: string
  delay: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ delay, duration: 0.5, ease: "easeOut" }}
      className="kfy-glass group rounded-2xl p-6 transition-all duration-300 hover:bg-white/[0.06]"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/20 transition-colors group-hover:bg-cyan-500/30">
        <Icon className="h-6 w-6 text-cyan-400" />
      </div>
      <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm leading-relaxed text-white/60">{description}</p>
    </motion.div>
  )
}

// Features Section
function FeaturesSection() {
  const features = [
    {
      icon: Bot,
      title: "AI-Powered Conversations",
      description:
        "Our bot understands context and intent, providing human-like responses that qualify leads naturally.",
    },
    {
      icon: Calendar,
      title: "Automatic Booking",
      description:
        "Seamlessly integrate with your calendar. The bot books meetings at the perfect moment.",
    },
    {
      icon: BarChart3,
      title: "Real-Time Analytics",
      description:
        "Track every conversation, see conversion rates, and optimize your sales funnel in real-time.",
    },
    {
      icon: MessageSquare,
      title: "WhatsApp Native",
      description:
        "Meet your customers where they are. Full WhatsApp Business API integration out of the box.",
    },
    {
      icon: Shield,
      title: "Enterprise Security",
      description:
        "End-to-end encryption, GDPR compliant, and SOC 2 certified infrastructure.",
    },
    {
      icon: Zap,
      title: "One-Click Deploy",
      description:
        "Go live in minutes, not weeks. Our setup wizard handles everything automatically.",
    },
  ]

  return (
    <section id="features" className="bg-[#0B1120] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <span className="text-sm font-medium uppercase tracking-wider text-cyan-400">
            Features
          </span>
          <h2 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Everything you need to{" "}
            <span className="kfy-gradient-text">automate sales</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/60">
            A complete platform for capturing, qualifying, and converting leads
            through intelligent conversations.
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => (
            <FeatureCard key={i} {...feature} delay={i * 0.1} />
          ))}
        </div>
      </div>
    </section>
  )
}

// How It Works Section
function HowItWorksSection() {
  const steps = [
    {
      number: "01",
      title: "Configure Your Bot",
      description:
        "Tell us about your business, your offer, and your ideal customer. Our AI learns your brand voice.",
      icon: Sparkles,
    },
    {
      number: "02",
      title: "Connect WhatsApp",
      description:
        "Scan a QR code to connect your WhatsApp Business account. Takes less than 2 minutes.",
      icon: MessageSquare,
    },
    {
      number: "03",
      title: "Watch Leads Flow",
      description:
        "Your bot qualifies leads, answers FAQs, and books meetings automatically. You just close deals.",
      icon: TrendingUp,
    },
  ]

  return (
    <section
      id="how-it-works"
      className="bg-gradient-to-b from-[#0B1120] to-[#111827] py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <span className="text-sm font-medium uppercase tracking-wider text-cyan-400">
            How It Works
          </span>
          <h2 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Go live in <span className="kfy-gradient-text">3 simple steps</span>
          </h2>
        </motion.div>

        <div className="relative">
          {/* Connection Line */}
          <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-cyan-500/50 via-cyan-500/20 to-transparent lg:block" />

          <div className="space-y-12 lg:space-y-24">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.2 }}
                className={`flex flex-col items-center gap-8 lg:flex-row ${
                  i % 2 === 1 ? "lg:flex-row-reverse" : ""
                }`}
              >
                {/* Content */}
                <div className="flex-1 text-center lg:text-left">
                  <div className="inline-flex items-center gap-3">
                    <span className="text-5xl font-bold text-white/10">
                      {step.number}
                    </span>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/20">
                      <step.icon className="h-6 w-6 text-cyan-400" />
                    </div>
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-md text-white/60">{step.description}</p>
                </div>

                {/* Center Dot */}
                <div className="relative hidden lg:block">
                  <div className="h-4 w-4 rounded-full bg-cyan-500 shadow-lg shadow-cyan-500/50" />
                </div>

                {/* Placeholder for visual balance */}
                <div className="hidden flex-1 lg:block" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// Dashboard Preview Section
function DashboardPreviewSection() {
  return (
    <section className="bg-[#111827] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <span className="text-sm font-medium uppercase tracking-wider text-cyan-400">
            Dashboard
          </span>
          <h2 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Your command center for{" "}
            <span className="kfy-gradient-text">lead generation</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/60">
            See every lead, track conversations, and monitor your bot's performance
            in real-time.
          </p>
        </motion.div>

        {/* Dashboard Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="kfy-gradient-border overflow-hidden rounded-2xl"
        >
          <div className="kfy-glass-strong p-1">
            <div className="overflow-hidden rounded-xl bg-[#0B1120]">
              {/* Mock Dashboard Header */}
              <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
                <div className="flex items-center gap-4">
                  <div className="flex gap-2">
                    <div className="h-3 w-3 rounded-full bg-red-500/60" />
                    <div className="h-3 w-3 rounded-full bg-yellow-500/60" />
                    <div className="h-3 w-3 rounded-full bg-green-500/60" />
                  </div>
                  <span className="text-sm text-white/40">KFY Dashboard</span>
                </div>
              </div>

              {/* Mock Dashboard Content */}
              <div className="grid gap-6 p-6 md:grid-cols-3">
                {/* Stats Cards */}
                {[
                  { label: "Total Leads", value: "1,284", change: "+12.5%", icon: Users },
                  { label: "Conversations", value: "3,891", change: "+8.2%", icon: MessageSquare },
                  { label: "Meetings Booked", value: "156", change: "+23.1%", icon: Calendar },
                ].map((stat, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/5 bg-white/[0.02] p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-white/50">{stat.label}</p>
                        <p className="mt-1 text-2xl font-bold text-white">
                          {stat.value}
                        </p>
                      </div>
                      <div className="rounded-lg bg-cyan-500/10 p-2">
                        <stat.icon className="h-5 w-5 text-cyan-400" />
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-green-400">{stat.change} this week</p>
                  </div>
                ))}
              </div>

              {/* Activity Feed */}
              <div className="border-t border-white/5 p-6">
                <p className="mb-4 text-sm font-medium text-white/70">
                  Recent Activity
                </p>
                <div className="space-y-3">
                  {[
                    { name: "Sarah Johnson", action: "booked a meeting", time: "2 min ago" },
                    { name: "Mike Chen", action: "qualified as hot lead", time: "5 min ago" },
                    { name: "Emma Davis", action: "started conversation", time: "12 min ago" },
                  ].map((activity, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] p-3"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-500/20 text-xs font-medium text-cyan-400">
                        {activity.name.split(" ").map((n) => n[0]).join("")}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-white">
                          <span className="font-medium">{activity.name}</span>{" "}
                          <span className="text-white/60">{activity.action}</span>
                        </p>
                      </div>
                      <span className="text-xs text-white/40">{activity.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// Testimonials Section
function TestimonialsSection() {
  const testimonials = [
    {
      quote:
        "KFY transformed our lead generation. We went from manually responding to inquiries to having qualified meetings booked automatically.",
      author: "Jessica Wong",
      role: "Founder, Growth Academy",
      rating: 5,
    },
    {
      quote:
        "The AI is incredibly smart. It handles objections, qualifies budget, and only sends us the leads that are ready to buy.",
      author: "David Park",
      role: "Sales Director, TechCorp",
      rating: 5,
    },
    {
      quote:
        "Setup took 15 minutes and we had our first qualified lead within the hour. The ROI has been insane.",
      author: "Maria Santos",
      role: "CEO, Digital Agency",
      rating: 5,
    },
  ]

  return (
    <section className="bg-gradient-to-b from-[#111827] to-[#0B1120] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <span className="text-sm font-medium uppercase tracking-wider text-cyan-400">
            Testimonials
          </span>
          <h2 className="mt-4 text-4xl font-bold text-white md:text-5xl">
            Loved by <span className="kfy-gradient-text">sales teams</span>
          </h2>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((testimonial, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="kfy-glass rounded-2xl p-6"
            >
              <div className="mb-4 flex gap-1">
                {Array.from({ length: testimonial.rating }).map((_, j) => (
                  <Star
                    key={j}
                    className="h-4 w-4 fill-yellow-400 text-yellow-400"
                  />
                ))}
              </div>
              <p className="mb-6 text-white/80 italic">"{testimonial.quote}"</p>
              <div>
                <p className="font-medium text-white">{testimonial.author}</p>
                <p className="text-sm text-white/50">{testimonial.role}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// CTA Section
function CTASection() {
  return (
    <section className="bg-[#0B1120] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="kfy-gradient-border overflow-hidden rounded-3xl"
        >
          <div className="relative bg-gradient-to-br from-cyan-500/10 via-[#0B1120] to-blue-500/10 px-8 py-16 text-center md:px-16 md:py-24">
            {/* Glow Effects */}
            <div className="absolute -left-20 -top-20 h-40 w-40 rounded-full bg-cyan-500/20 blur-[80px]" />
            <div className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-blue-500/20 blur-[80px]" />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-4 py-2 text-xs font-medium text-cyan-400">
                <Clock className="h-3.5 w-3.5" />
                LIMITED TIME OFFER
              </span>

              <h2 className="mt-6 text-4xl font-bold text-white md:text-5xl">
                Ready to automate your sales?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-white/60">
                Join hundreds of businesses already using KFY to generate more leads
                and book more meetings—automatically.
              </p>

              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  href="/onboarding"
                  className="kfy-btn-primary px-8 py-4 text-base"
                >
                  Start Free Trial
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link href="/pricing" className="kfy-btn-secondary px-8 py-4 text-base">
                  View Pricing
                </Link>
              </div>

              <p className="mt-6 text-sm text-white/40">
                No credit card required • Setup in 5 minutes
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// Footer
function Footer() {
  return (
    <footer className="border-t border-white/5 bg-[#0B1120]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-semibold text-white">KFY</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm text-white/50">
              AI-powered WhatsApp automation for modern sales teams. Turn
              conversations into customers, automatically.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="mb-4 text-sm font-medium uppercase tracking-wider text-white/40">
              Product
            </h4>
            <ul className="space-y-3">
              {["Features", "Pricing", "Integrations", "API"].map((item) => (
                <li key={item}>
                  <a
                    href={`#${item.toLowerCase()}`}
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-medium uppercase tracking-wider text-white/40">
              Company
            </h4>
            <ul className="space-y-3">
              {["About", "Blog", "Careers", "Contact"].map((item) => (
                <li key={item}>
                  <a
                    href={`#${item.toLowerCase()}`}
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 md:flex-row">
          <p className="text-sm text-white/40">
            © {new Date().getFullYear()} KFY. All rights reserved.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-sm text-white/40 hover:text-white">
              Privacy Policy
            </a>
            <a href="#" className="text-sm text-white/40 hover:text-white">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

// Main Page
export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <DashboardPreviewSection />
      <TestimonialsSection />
      <CTASection />
      <Footer />
    </div>
  )
}
