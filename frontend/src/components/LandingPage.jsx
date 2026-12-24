import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Globe,
  Lock,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Zap,
} from "lucide-react";

const SLOT_ONE_ICONS = [
  { Icon: Building2, bg: "bg-orange-500 text-white" },
  { Icon: Users, bg: "bg-rose-500 text-white" },
  { Icon: ShieldCheck, bg: "bg-emerald-500 text-white" },
];

const SLOT_TWO_ICONS = [
  { Icon: Sparkles, bg: "bg-gray-100 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 border border-gray-200/80 dark:border-zinc-700" },
  { Icon: Zap, bg: "bg-amber-400 text-gray-900" },
  { Icon: Cpu, bg: "bg-sky-500 text-white" },
];

const SLOT_THREE_ICONS = [
  { Icon: FileText, bg: "bg-indigo-600 text-white" },
  { Icon: Search, bg: "bg-violet-600 text-white" },
  { Icon: CheckCircle2, bg: "bg-teal-600 text-white" },
];

const PREVIEW_SAMPLES = [
  {
    id: "policy",
    label: "Company Policy",
    question: "What is our company policy on mobile devices and remote access?",
    cached: true,
    similarity: "96% match",
    latency: "42 ms",
    answer:
      "Employees must enable full-disk encryption and biometric lock on any mobile device accessing company email [1]. Remote access to internal dashboards requires SSO with hardware MFA [2].",
    sources: [
      { ref: 1, file: "IT_Security_Handbook.pdf", score: "92%" },
      { ref: 2, file: "Remote_Access_SOP.pdf", score: "89%" },
    ],
  },
  {
    id: "arch",
    label: "Architecture",
    question: "How does NexusAI isolate data between different companies?",
    cached: false,
    latency: "610 ms",
    answer:
      "Every document, chunk, semantic cache entry, and audit log is scoped by company_id at query time [1]. Non-admin members are additionally restricted to documents marked with visibility = 'all' [2].",
    sources: [
      { ref: 1, file: "Multi_Tenant_Design.pdf", score: "94%" },
      { ref: 2, file: "RBAC_Specification.pdf", score: "88%" },
    ],
  },
];

const MARQUEE_CARDS = [
  { title: "IT_Security_Handbook.pdf", tag: "All Members", meta: "14 chunks · pgvector", accent: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60" },
  { title: "Executive_Compensation.pdf", tag: "Admin Only", meta: "Role-gated · Private", accent: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50" },
  { title: "Semantic Cache Hit · 96%", tag: "42 ms", meta: "Zero LLM cost", accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50" },
  { title: "Multi_Tenant_Design.pdf", tag: "Cited [1][2]", meta: "Company isolated", accent: "text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50" },
  { title: "Audit Log · ask_cached", tag: "Verified", meta: "Admin governance", accent: "text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50" },
];

const AGENT_STEPS = [
  "Embedding query locally...",
  "Checking pgvector semantic cache...",
  "Retrieving role-scoped passages...",
  "Grounded answer ready with citations.",
];

function Reveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={visible && delay ? { animationDelay: `${delay}ms` } : undefined}
      className={`${visible ? "animate-fade-up" : "opacity-0 translate-y-4"} ${className}`}
    >
      {children}
    </div>
  );
}

export default function LandingPage({ onOpenAuth, dark, onToggleTheme }) {
  const [sampleId, setSampleId] = useState("policy");
  const [iconTick, setIconTick] = useState(0);
  const [agentStep, setAgentStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIconTick((t) => t + 1);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setAgentStep((s) => (s + 1) % AGENT_STEPS.length);
    }, 1800);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  function scrollToSection(id) {
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const slot1 = SLOT_ONE_ICONS[iconTick % SLOT_ONE_ICONS.length];
  const slot2 = SLOT_TWO_ICONS[iconTick % SLOT_TWO_ICONS.length];
  const slot3 = SLOT_THREE_ICONS[iconTick % SLOT_THREE_ICONS.length];
  const Slot1Icon = slot1.Icon;
  const Slot2Icon = slot2.Icon;
  const Slot3Icon = slot3.Icon;

  const sample = PREVIEW_SAMPLES.find((s) => s.id === sampleId) || PREVIEW_SAMPLES[0];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0D12] text-gray-900 dark:text-zinc-100 overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#0B0D12]/85 backdrop-blur-md border-b border-gray-100 dark:border-zinc-800/70">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => scrollToSection("top")}
              className="text-lg font-bold tracking-tight text-gray-900 dark:text-zinc-100 cursor-pointer"
            >
              NexusAI
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm text-gray-500 dark:text-zinc-400">
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="hover:text-gray-900 dark:hover:text-zinc-100 transition cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("security")}
                className="hover:text-gray-900 dark:hover:text-zinc-100 transition cursor-pointer"
              >
                Security
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("workflow")}
                className="hover:text-gray-900 dark:hover:text-zinc-100 transition cursor-pointer"
              >
                How it works
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-xl text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 hover:bg-gray-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-3.5 py-1.5 text-sm font-medium text-gray-700 dark:text-zinc-200 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="px-4 py-1.5 text-sm font-medium bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-zinc-200 rounded-full transition active:scale-[0.98] cursor-pointer"
            >
              Get started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section (Mobbin-style cycling inline icon badges) */}
      <section id="top" className="max-w-5xl mx-auto px-6 pt-20 pb-14 text-center">
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.12] text-gray-900 dark:text-zinc-100 animate-fade-up">
          <span className="inline-flex items-center gap-2.5 flex-wrap justify-center">
            <span>Where</span>
            <span
              key={`s1-${iconTick % SLOT_ONE_ICONS.length}`}
              className={`animate-icon-pop inline-flex items-center justify-center h-11 w-11 sm:h-13 sm:w-13 rounded-2xl shadow-sm align-middle ${slot1.bg}`}
            >
              <Slot1Icon className="h-6 w-6" />
            </span>
            <span>teams</span>
          </span>
          <br />
          <span className="inline-flex items-center gap-2.5 flex-wrap justify-center">
            <span>and agents</span>
            <span
              key={`s2-${iconTick % SLOT_TWO_ICONS.length}`}
              style={{ animationDelay: "90ms" }}
              className={`animate-icon-pop inline-flex items-center justify-center h-11 w-11 sm:h-13 sm:w-13 rounded-2xl shadow-sm align-middle ${slot2.bg}`}
            >
              <Slot2Icon className="h-6 w-6" />
            </span>
            <span>find</span>
          </span>
          <br />
          <span className="inline-flex items-center gap-2.5 flex-wrap justify-center">
            <span>answers</span>
            <span
              key={`s3-${iconTick % SLOT_THREE_ICONS.length}`}
              style={{ animationDelay: "180ms" }}
              className={`animate-icon-pop inline-flex items-center justify-center h-11 w-11 sm:h-13 sm:w-13 rounded-2xl shadow-sm align-middle ${slot3.bg}`}
            >
              <Slot3Icon className="h-6 w-6" />
            </span>
            <span>that cite.</span>
          </span>
        </h1>

        <p
          style={{ animationDelay: "120ms" }}
          className="animate-fade-up max-w-xl mx-auto text-base sm:text-lg text-gray-500 dark:text-zinc-400 mt-6 leading-relaxed"
        >
          The multi-tenant enterprise knowledge platform.
          <br />
          Cited RAG answers, role-based access, and pgvector semantic caching.
        </p>

        <div
          style={{ animationDelay: "200ms" }}
          className="animate-fade-up flex flex-wrap items-center justify-center gap-3 mt-8"
        >
          <button
            type="button"
            onClick={() => onOpenAuth("register")}
            className="px-6 py-3 text-sm font-medium rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-zinc-200 hover:-translate-y-0.5 active:scale-[0.98] transition shadow-xs cursor-pointer"
          >
            Create workspace
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth("login")}
            className="inline-flex items-center gap-1.5 px-6 py-3 text-sm font-medium rounded-full bg-gray-100 dark:bg-[#181C25] text-gray-800 dark:text-zinc-200 hover:bg-gray-200/80 dark:hover:bg-[#212633] hover:-translate-y-0.5 active:scale-[0.98] transition cursor-pointer"
          >
            <span>Sign in</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Interactive Product Preview Frame */}
      <Reveal className="max-w-5xl mx-auto px-6 pb-16" delay={100}>
        <div className="bg-gray-100/80 dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-3xl p-3 sm:p-5 shadow-[0_20px_60px_rgba(0,0,0,0.06)] dark:shadow-none">
          <div className="bg-white dark:bg-[#0B0D12] border border-gray-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-tight text-gray-900 dark:text-zinc-100">NexusAI</span>
                <span className="text-gray-300 dark:text-zinc-700">/</span>
                <span className="text-xs font-medium text-gray-500 dark:text-zinc-400">Acme Workspace</span>
              </div>

              <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-[#161922] p-1 rounded-full">
                {PREVIEW_SAMPLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSampleId(item.id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                      sampleId === item.id
                        ? "bg-white dark:bg-[#232834] text-gray-900 dark:text-zinc-100 shadow-xs"
                        : "text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 dark:text-zinc-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span key={agentStep} className="animate-fade-up">{AGENT_STEPS[agentStep]}</span>
              </div>
            </div>

            <div className="p-5 sm:p-7 space-y-5 bg-[#FAFAFB] dark:bg-[#0E1117]">
              <div className="bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-xl px-4 py-3 flex items-center gap-3">
                <Search className="h-4 w-4 text-gray-400 dark:text-zinc-500 shrink-0" />
                <span className="text-sm text-gray-800 dark:text-zinc-200 truncate">{sample.question}</span>
              </div>

              <div
                key={sample.id}
                className="animate-fade-up bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
                      Answer
                    </span>
                    {sample.cached ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                        <Zap className="h-3 w-3" />
                        Cached · {sample.similarity}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                        <Sparkles className="h-3 w-3" />
                        Live LLM
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 dark:text-zinc-500">{sample.latency}</span>
                </div>

                <p className="text-sm leading-relaxed text-gray-700 dark:text-zinc-300">{sample.answer}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  {sample.sources.map((src) => (
                    <div
                      key={src.ref}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#191D26] border border-gray-200/70 dark:border-zinc-800 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-5 w-5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold flex items-center justify-center shrink-0">
                          {src.ref}
                        </span>
                        <span className="font-medium text-gray-800 dark:text-zinc-200 truncate">{src.file}</span>
                      </div>
                      <span className="text-gray-400 dark:text-zinc-500 shrink-0">{src.score}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Mobbin-style Continuous Horizontal Marquee Strip */}
      <section className="py-6 overflow-hidden border-y border-gray-100 dark:border-zinc-800/70 bg-[#FAFAFB] dark:bg-[#0E1117]">
        <div className="animate-marquee gap-4">
          {[...MARQUEE_CARDS, ...MARQUEE_CARDS].map((card, i) => (
            <div
              key={i}
              className="w-72 shrink-0 bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-gray-300 dark:hover:border-zinc-700 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100 truncate">{card.title}</span>
                <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${card.accent}`}>
                  {card.tag}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 dark:text-zinc-500">
                <Globe className="h-3 w-3" />
                <span>{card.meta}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Bento */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-16">
        <Reveal className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Built for accurate, enterprise-safe knowledge retrieval
          </h2>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2">
            Every query is grounded in your company&apos;s documents, verified with citations, and protected by tenant isolation.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Reveal delay={0}>
            <div className="h-full bg-[#FAFAFB] dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 hover:-translate-y-1 transition rounded-2xl p-6">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">Grounded RAG with Citations</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2 leading-relaxed">
                PDFs are chunked, embedded locally with <code className="text-xs">bge-small-en-v1.5</code>, and answered by Gemini with clickable inline source references.
              </p>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div
              id="security"
              className="h-full bg-[#FAFAFB] dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 hover:-translate-y-1 transition rounded-2xl p-6"
            >
              <div className="h-10 w-10 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 flex items-center justify-center mb-4">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">Multi-Tenant &amp; Role Isolation</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2 leading-relaxed">
                Strict <code className="text-xs">company_id</code> filtering and <code className="text-xs">all</code> vs <code className="text-xs">admin</code> visibility rules prevent cross-company and privilege leaks.
              </p>
            </div>
          </Reveal>

          <Reveal delay={200}>
            <div className="h-full bg-[#FAFAFB] dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 hover:-translate-y-1 transition rounded-2xl p-6">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">Semantic Cache &amp; Audit Log</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2 leading-relaxed">
                Similar questions hit pgvector cache instantaneously, invalidate automatically on new uploads, and log every action for admins.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section id="workflow" className="max-w-5xl mx-auto px-6 pb-16">
        <Reveal>
          <div className="bg-[#FAFAFB] dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-3xl p-8 sm:p-10">
            <h2 className="text-xl font-semibold text-center mb-8">How NexusAI works</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  icon: Lock,
                  title: "Create your company",
                  desc: "Register an isolated workspace and invite team members with role-based permissions.",
                },
                {
                  step: "02",
                  icon: Database,
                  title: "Index company PDFs",
                  desc: "Upload PDFs marked for everyone or admins only. Chunks and vectors are stored in pgvector.",
                },
                {
                  step: "03",
                  icon: CheckCircle2,
                  title: "Ask & verify instantly",
                  desc: "Get cited answers, sub-second semantic cache hits, and a complete admin audit trail.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      <Icon className="h-4 w-4" />
                      <span>STEP {item.step}</span>
                    </div>
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 dark:border-zinc-800/70 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-400 dark:text-zinc-500">
          <div>
            <span className="font-semibold text-gray-700 dark:text-zinc-300">NexusAI</span>
            <span> · Enterprise Knowledge Intelligence Platform</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="hover:text-gray-700 dark:hover:text-zinc-300 transition cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="hover:text-gray-700 dark:hover:text-zinc-300 transition cursor-pointer"
            >
              Create workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
