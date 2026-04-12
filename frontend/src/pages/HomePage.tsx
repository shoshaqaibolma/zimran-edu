import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AppHeader } from '@/components/AppHeader';
import logo from '@/assets/logo.svg';
import ColorBends from '@/components/ColorBends';
import {
  CheckCircle,
  Mic,
  FileText,
  BarChart3,
  ArrowRight,
  Shield,
  Zap,
  Clock,
  ChevronDown,
} from 'lucide-react';

/* ─── Features ─── */
function Features() {
  const features = [
    {
      icon: <FileText className="w-7 h-7" />,
      title: 'Resume-Aware Questions',
      desc: 'Upload your resume once. Every mock interview generates questions targeting your actual experience and role gaps.',
      tag: 'Personalized',
    },
    {
      icon: <Mic className="w-7 h-7" />,
      title: 'Real-Time Voice Practice',
      desc: 'Full voice-based mock interviews with live AI coaching. Not text prompts — actual spoken practice with timing feedback.',
      tag: 'Voice AI',
    },
    {
      icon: <CheckCircle className="w-7 h-7" />,
      title: 'STAR Scoring Engine',
      desc: 'Every answer scored against STAR methodology. Specific feedback on structure, length, and missing elements.',
      tag: 'Structured',
    },
    {
      icon: <BarChart3 className="w-7 h-7" />,
      title: 'Behavioral Readiness Score',
      desc: 'A live score (0–100) that updates after every session. Track your improvement and see exactly where to focus.',
      tag: 'Tracking',
    },
  ];

  return (
    <section id="features" className="py-24 px-6 bg-[#050b16]">
      <div className="max-w-5xl mx-auto text-center mb-16">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-400 mb-3 block">
          What You Get
        </span>
        <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
          Everything you need to ace behavioral interviews
        </h2>
      </div>
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-5">
        {features.map((f, i) => (
          <div
            key={i}
            className="relative rounded-xl p-7 overflow-hidden bg-white/[0.03] border border-white/[0.06]"
          >
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-teal-500/50 to-transparent" />
            <div className="flex items-start gap-4">
              <div className="p-2.5 rounded-lg shrink-0 bg-teal-500/10 text-teal-400">{f.icon}</div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-white font-semibold text-base">{f.title}</h3>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400">
                    {f.tag}
                  </span>
                </div>
                <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── How It Works ─── */
function HowItWorks() {
  const steps = [
    {
      num: '01',
      title: 'Upload Your Resume',
      desc: 'Zhebe parses your experience and target roles to generate relevant behavioral questions.',
      time: '30 sec',
    },
    {
      num: '02',
      title: 'Voice Mock Interview',
      desc: 'Practice answering out loud with real-time AI coaching on structure, timing, and specificity.',
      time: '15–20 min',
    },
    {
      num: '03',
      title: 'See Your Score',
      desc: 'Your Behavioral Readiness Score updates after each session. Track weak areas and improvement over time.',
      time: 'Instant',
    },
    {
      num: '04',
      title: 'Keep Improving',
      desc: 'Unlimited practice, company-specific question banks, and advanced analytics to land the role.',
      time: 'Your pace',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 px-6 bg-[#01030a]">
      <div className="max-w-5xl mx-auto text-center mb-16">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-400 mb-3 block">
          How It Works
        </span>
        <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
          From resume upload to interview-ready
        </h2>
      </div>
      <div className="max-w-xl mx-auto">
        {steps.map((s, i) => (
          <div key={i} className="flex gap-6">
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 bg-teal-500/10 border border-teal-500/25 text-teal-300">
                {s.num}
              </div>
              {i < steps.length - 1 && (
                <div className="w-px flex-1 my-2 bg-teal-500/15" />
              )}
            </div>
            <div className="pb-10">
              <div className="flex items-center gap-3 mb-1.5">
                <h3 className="text-white font-semibold">{s.title}</h3>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400">
                  {s.time}
                </span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── Pricing ─── */
function Pricing() {
  const navigate = useNavigate();
  const plans = [
    {
      name: 'Core',
      price: '$19.99',
      desc: 'Everything you need to ace behavioral interviews',
      features: [
        'Unlimited voice mock interviews',
        'Resume-aware question generation',
        'STAR scoring on every answer',
        'Behavioral Readiness Score tracking',
        '8 sessions/month with AI coaching',
        'Progress dashboard',
      ],
      popular: true,
    },
    {
      name: 'Premium',
      price: '$39.99',
      desc: 'For serious candidates targeting top-tier roles',
      features: [
        'Everything in Core, plus:',
        '12 sessions per month',
        'Advanced analytics & weak-area drills',
        'Company-specific question banks',
        'Priority AI coaching feedback',
        'Export interview reports',
      ],
      popular: false,
    },
  ];

  return (
    <section id="pricing" className="py-24 px-6 bg-[#050b16]">
      <div className="max-w-5xl mx-auto text-center mb-16">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-400 mb-3 block">
          Pricing
        </span>
        <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
          Start with 2 free sessions — then decide
        </h2>
        <p className="text-slate-400 max-w-xl mx-auto text-sm">
          Everyone gets the same full experience during the trial. No feature gating, no credit card required to start.
        </p>
      </div>
      <div className="max-w-3xl mx-auto grid md:grid-cols-2 gap-5">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`rounded-2xl p-8 relative ${
              p.popular
                ? 'bg-white/[0.05] border-2 border-teal-500/50'
                : 'bg-white/[0.02] border border-white/[0.06]'
            }`}
          >
            {p.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-semibold text-teal-950 bg-teal-400">
                Most Popular
              </div>
            )}
            <h3 className="text-white font-bold text-xl mb-1">{p.name}</h3>
            <p className="text-slate-400 text-xs mb-5">{p.desc}</p>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-5xl font-bold text-teal-400">{p.price}</span>
              <span className="text-slate-400 text-sm">/mo</span>
            </div>
            <ul className="space-y-3 mb-8">
              {p.features.map((f, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <CheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-teal-500" />
                  {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => navigate('/dashboard')}
              className={`w-full py-3 rounded-lg font-semibold text-sm transition-opacity hover:opacity-90 ${
                p.popular ? 'bg-teal-500 text-white' : 'bg-white/10 text-white'
              }`}
            >
              Start Free Trial
            </button>
          </div>
        ))}
      </div>
      <p className="text-center text-slate-600 text-xs mt-8">
        2 full mock interviews free. No credit card required. Cancel anytime.
      </p>
    </section>
  );
}

/* ─── FAQ ─── */
function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const faqs = [
    {
      q: 'What happens after my 2 free sessions?',
      a: "You'll see your Behavioral Readiness Score and detailed feedback. You can then choose a plan to continue — no feature gating during the trial.",
    },
    {
      q: 'How is Zhebe different from ChatGPT or generic AI tools?',
      a: 'Generic tools give text-based, unstructured answers. Zhebe provides real-time voice practice, scores every answer against STAR methodology, generates questions from your actual resume, and tracks your improvement longitudinally.',
    },
    {
      q: 'How does the Behavioral Readiness Score work?',
      a: 'After each session, your answers are scored on structure (STAR), specificity, conciseness, and impact. These combine into a 0–100 score that updates session over session.',
    },
    {
      q: 'Can I cancel anytime?',
      a: 'Yes. No contracts, no cancellation fees. Your subscription renews monthly and you can cancel from your account settings at any time.',
    },
  ];

  return (
    <section className="py-24 px-6 bg-[#01030a]">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-14">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-400 mb-3 block">
            FAQ
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
            Common questions
          </h2>
        </div>
        <div className="space-y-2">
          {faqs.map((f, i) => (
            <div
              key={i}
              className="rounded-xl overflow-hidden bg-white/[0.03] border border-white/[0.06]"
            >
              <button
                className="w-full flex items-center justify-between px-6 py-4 text-left"
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
              >
                <span className="text-slate-200 font-medium text-sm pr-4">{f.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${
                    openIdx === i ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openIdx === i && (
                <div className="px-6 pb-5">
                  <p className="text-slate-400 text-sm leading-relaxed">{f.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── CTA ─── */
function CTA() {
  const navigate = useNavigate();
  return (
    <section className="py-24 px-6 text-center bg-[radial-gradient(ellipse_at_center,rgba(20,184,166,0.07),transparent_60%),linear-gradient(180deg,#050b16,#01030a)]">
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
          Your next behavioral interview is coming.
        </h2>
        <p className="text-slate-400 mb-8 text-base">
          Two free sessions. See your score. Decide if it's worth $19.99/mo.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 px-9 py-3.5 rounded-lg bg-teal-500 text-white font-semibold hover:opacity-90 transition-opacity"
        >
          Start Practicing Now <ArrowRight className="w-5 h-5" />
        </button>
        <div className="flex items-center justify-center gap-6 mt-8 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> Secure checkout
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> 2 free sessions
          </span>
          <span className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" /> Cancel anytime
          </span>
        </div>
      </div>
    </section>
  );
}

/* ─── Page ─── */
function HomePage() {
  const navigate = useNavigate();
  return (
    <main className="text-slate-50">
      {/* Hero */}
      <section className="relative h-screen overflow-hidden bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.12),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(14,165,233,0.1),transparent_18%),linear-gradient(180deg,#01030a_0%,#050b16_46%,#0a1120_100%)]">
        <AppHeader theme="dark" />
        <div className="h-screen w-full opacity-95">
          <ColorBends
            colors={['#ff5c7a', '#8a5cff', '#00ffd1']}
            rotation={0}
            speed={0.2}
            scale={1}
            frequency={1}
            warpStrength={1}
            mouseInfluence={0.01}
            parallax={0.5}
            noise={0.1}
            transparent
            autoRotate={0}
          />
        </div>
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6">
          <div className="mx-auto flex max-w-3xl relative flex-col items-center text-center">
            <div className="w-[100%] h-[120%] bg-black/50 blur-[150px] rounded-full -top-[10%] absolute z-0" />
            <img
              src={logo}
              alt="Zhebe logo"
              className="mb-6 h-16 w-auto drop-shadow-[0_18px_40px_rgba(2,6,23,0.95)] sm:h-20"
            />
            <h1 className="max-w-2xl text-5xl z-10 font-semibold tracking-tight text-white [text-shadow:0_16px_48px_rgba(2,6,23,0.98),0_4px_14px_rgba(2,6,23,0.94)] sm:text-6xl md:text-7xl">
              Prepare Smarter. Land Faster
            </h1>
            <p className="mt-6 max-w-2xl z-10 text-base leading-7 text-slate-200/90 [text-shadow:0_8px_28px_rgba(2,6,23,0.94),0_2px_8px_rgba(2,6,23,0.9)] sm:text-lg">
              AI behavioral interview preparation assistant
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 z-10 pointer-events-auto">
              <button
                onClick={() => navigate('/dashboard')}
                className="px-8 py-3.5 rounded-lg bg-teal-500 text-white font-semibold text-center hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                Try 2 Free Sessions <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#how-it-works"
                className="px-8 py-3.5 rounded-lg text-white font-semibold text-center border border-white/20 hover:border-white/40 transition-colors"
              >
                See How It Works
              </a>
            </div>
          </div>
        </div>
      </section>

      <Features />
      <HowItWorks />
      <Pricing />
      <FAQ />
      <CTA />
    </main>
  );
}

export { HomePage };
