import React from 'react';
import { ArrowRight, ExternalLink, Terminal, ShieldCheck, Layers, Cpu } from 'lucide-react';
import { ACADEMIES, HERO_IMAGE, PROJECT_IMAGE } from '../data/academies';
import { EXTERNAL_CERTIFICATIONS } from '../data/certifications';
import { CODING_PROBLEMS } from '../data/problems';
import { PLACEMENT_TRACKS } from '../data/placement';
import type { AppSection } from './Navbar';
import { PWAInstallButton } from './Navbar';

interface HomeViewProps {
  onNavigate: (section: AppSection) => void;
  onSelectAcademy: (academyId: string) => void;
  onOpenAuth: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onSelectAcademy, onOpenAuth }) => {
  const freeCertCount = EXTERNAL_CERTIFICATIONS.filter((c) => c.category === 'free_certificate').length;

  return (
    <div className="bg-[#07090F]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/70">
        <div className="absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt="Futuristic obsidian distributed computing architecture"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-right opacity-65"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07090F] via-[#07090F]/88 to-[#07090F]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-transparent to-[#07090F]/30" />
        </div>

        <div className="relative max-w-[1280px] mx-auto px-5 md:px-8 pt-20 pb-20 md:pt-28 md:pb-28">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-cyan-300/90 mb-5">
              Learn · Code · Build · Innovate · Get Hired
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold tracking-tight text-white leading-[1.08]">
              Complete Computer Science & Engineering Ecosystem
            </h1>
            <p className="mt-6 text-base md:text-lg text-slate-300 leading-relaxed max-w-xl">
              Master 12 structured CSE academies, earn genuinely free external certifications, practice DSA inside an isolated coding lab, build portfolio-grade projects, and prepare honestly for high-bar engineering interviews.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                onClick={() => onNavigate('academies')}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-6 py-3 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Academies
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0D111A]/80 hover:border-slate-500 px-5 py-3 text-sm font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Learning
              </button>
              <PWAInstallButton />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <button
                onClick={() => onNavigate('youtube')}
                className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                YouTube Learning Centre
              </button>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <button
                onClick={() => onNavigate('certificates')}
                className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                Browse Free Certificates
              </button>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <button
                onClick={() => onNavigate('project-lab')}
                className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Projects
              </button>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <button
                onClick={() => onNavigate('placement')}
                className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                Placement Preparation
              </button>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <button
                onClick={() => onNavigate('dsa-practice')}
                className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                DSA &amp; LeetCode Practice
              </button>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <button
                onClick={() => onNavigate('assessments')}
                className="hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                Coding Assessments
              </button>
            </div>
          </div>

          {/* Full-width quiet KPI band below hero */}
          <div className="mt-16 pt-8 border-t border-slate-800/80 grid grid-cols-2 md:grid-cols-5 gap-6">
            <div>
              <p className="font-display text-2xl md:text-3xl font-semibold text-white tabular-nums">12</p>
              <p className="mt-1 text-xs text-slate-400">CSE learning academies</p>
            </div>
            <div>
              <p className="font-display text-2xl md:text-3xl font-semibold text-white tabular-nums">23</p>
              <p className="mt-1 text-xs text-slate-400">Programming language tracks</p>
            </div>
            <div>
              <p className="font-display text-2xl md:text-3xl font-semibold text-white tabular-nums">{freeCertCount}</p>
              <p className="mt-1 text-xs text-slate-400">Verified zero-cost certificates</p>
            </div>
            <div>
              <p className="font-display text-2xl md:text-3xl font-semibold text-white tabular-nums">12</p>
              <p className="mt-1 text-xs text-slate-400">Rubric-backed project blueprints</p>
            </div>
            <div>
              <p className="font-display text-2xl md:text-3xl font-semibold text-white tabular-nums">{CODING_PROBLEMS.length}</p>
              <p className="mt-1 text-xs text-slate-400">Canonical DSA &amp; LeetCode problems</p>
            </div>
          </div>
        </div>
      </section>

      {/* 12 Learning Academies Overview */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-20 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-violet-400 mb-2">Structured Curriculum</p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-white tracking-tight">
              Twelve Core Academies
            </h2>
          </div>
          <button
            onClick={() => onNavigate('academies')}
            className="text-sm font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
          >
            View full catalog <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ACADEMIES.map((academy) => (
            <button
              key={academy.id}
              onClick={() => onSelectAcademy(academy.id)}
              className="group text-left rounded-2xl border border-slate-800/80 bg-[#0D111A] hover:border-violet-500/40 transition-colors overflow-hidden flex flex-col cursor-pointer"
            >
              {academy.image ? (
                <div className="relative h-36 w-full overflow-hidden border-b border-slate-800/70 bg-[#090D16]">
                  <img
                    src={academy.image}
                    alt={academy.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A] via-[#0D111A]/20 to-transparent" />
                </div>
              ) : null}
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2.5">
                  <span className="font-mono tabular-nums">{academy.number}.</span>
                  <span>{academy.courseCountLabel}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-white group-hover:text-violet-200 transition-colors">
                  {academy.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed flex-1">
                  {academy.tagline}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-800/70 text-xs text-slate-500 truncate">
                  {academy.topics.slice(0, 4).join(' · ')}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Free Learning & Certification Centre Highlight */}
      <section className="border-y border-slate-800/70 bg-[#0A0D15]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald-400 mb-2">Strict Zero-Cost Policy</p>
              <h2 className="font-display text-3xl font-semibold text-white tracking-tight">
                Free Learning & Certification Centre
              </h2>
              <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                Every listing in our free-certificate catalog grants a genuine credential without mandatory fees. Paid-exam audit platforms such as NPTEL/SWAYAM are cleanly separated so you never hit a surprise paywall.
              </p>
            </div>
            <button
              onClick={() => onNavigate('certificates')}
              className="px-5 py-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-sm font-medium text-emerald-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Certificate Centre
            </button>
          </div>

          <div className="divide-y divide-slate-800/80 border border-slate-800/80 rounded-2xl bg-[#0D111A]">
            {EXTERNAL_CERTIFICATIONS.filter((c) => c.category === 'free_certificate')
              .slice(0, 5)
              .map((cert) => (
                <div
                  key={cert.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/25 transition-colors"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-white">{cert.title}</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {cert.provider} · {cert.subject} · {cert.difficulty} · {cert.duration}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs text-emerald-400">Free certificate verified</span>
                    <a
                      href={cert.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                    >
                      Official site <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Practical Labs Split (Project Lab + Coding Lab + AI Tutor) */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-20 md:py-24 space-y-20">
        {/* Project Lab Spotlight */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
          <div className="rounded-2xl overflow-hidden border border-slate-800/80 bg-[#0D111A] min-h-[280px]">
            <img
              src={PROJECT_IMAGE}
              alt="Hardware circuit board and modern software engineering workstation"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs font-medium text-cyan-400 mb-2">Hands-On Engineering</p>
            <h2 className="font-display text-3xl font-semibold text-white tracking-tight">
              Build Portfolio Projects With Real Rubrics
            </h2>
            <p className="mt-4 text-sm md:text-base text-slate-400 leading-relaxed">
              Every Project Lab blueprint includes a problem statement, architecture diagram, database schema, testing and security checklists, deployment steps, and transparent grading rubrics. Submit your real GitHub repository URL for evaluation.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 text-xs text-slate-300 border-t border-slate-800/80 pt-5">
              <div>
                <p className="font-semibold text-white">Beginner</p>
                <p className="text-slate-400 mt-1">CRUD, Parsers & Trackers</p>
              </div>
              <div>
                <p className="font-semibold text-white">Intermediate</p>
                <p className="text-slate-400 mt-1">E-Commerce, Exams & Chat</p>
              </div>
              <div>
                <p className="font-semibold text-white">Advanced</p>
                <p className="text-slate-400 mt-1">URL Shortener, RAG & Sagas</p>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('project-lab')}
                className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white transition-colors cursor-pointer"
              >
                Explore Project Lab
              </button>
              <button
                onClick={() => onNavigate('coding-lab')}
                className="px-5 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-sm font-medium text-slate-200 transition-colors cursor-pointer"
              >
                Open Coding Lab
              </button>
            </div>
          </div>
        </div>

        {/* Coding Challenge & AI Tutor Duo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-7">
            <Terminal className="w-5 h-5 text-cyan-400 mb-4" />
            <h3 className="font-display text-2xl font-semibold text-white">Online Coding Lab &amp; DSA Practice</h3>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              Code in Monaco Editor with 12 separate language workspaces: JavaScript (Web Worker), SQL (isolated WASM SQLite), HTML/CSS live sandbox preview, and Judge0 CE proxy for C, C++, Java, Python, Go, Rust, Kotlin, and PHP.
            </p>
            <div className="mt-5 divide-y divide-slate-800/70">
              {CODING_PROBLEMS.slice(0, 3).map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">{p.title}</span>
                  <span className="text-slate-400">
                    {p.difficulty} · {p.pattern}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <button
                onClick={() => onNavigate('dsa-practice')}
                className="text-sm font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                Browse DSA Library <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('coding-lab')}
                className="text-sm font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                Launch Coding Lab
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-7 flex flex-col justify-between">
            <div>
              <Cpu className="w-5 h-5 text-violet-400 mb-4" />
              <h3 className="font-display text-2xl font-semibold text-white">CSE AI Mentor</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                A 10-stage hint-first coding coach that builds intuition, reviews your code, analyzes Big-O complexity, and runs mock technical interviews before revealing full solution code.
              </p>
              <div className="mt-5 space-y-2 text-xs text-slate-300">
                <p>· Teaching-first progressive hints with explicit Reveal Solution confirmation</p>
                <p>· Central Google Gemini AI engine shared across every learning module</p>
                <p>· Saves mentoring conversations directly to your account</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('ai-tutor')}
              className="mt-6 self-start text-sm font-medium text-violet-300 hover:text-violet-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              Open CSE AI Mentor <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Career Launch Placement Preview */}
      <section className="border-t border-slate-800/70 bg-[#0A0D15]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-violet-400 mb-2">Career Launch</p>
              <h2 className="font-display text-3xl font-semibold text-white tracking-tight">
                Structured ₹16+ LPA Preparation Tracks
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Six disciplined engineering tracks paired with publicly documented interview guides for top product companies. No fabricated placement guarantees.
              </p>
            </div>
            <button
              onClick={() => onNavigate('placement')}
              className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Placement Prep
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PLACEMENT_TRACKS.map((track) => (
              <div
                key={track.id}
                className="rounded-xl border border-slate-800/80 bg-[#0D111A] p-5"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-mono tabular-nums">{track.number}.</span>
                  <span className="tabular-nums">{track.targetHours}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-white">{track.title}</h3>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{track.subtitle}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/70 bg-[#06080E]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <p className="font-display text-lg font-bold text-white">CSE MASTER</p>
            <p className="mt-2 text-sm text-slate-400 max-w-sm leading-relaxed">
              Learn. Code. Build. Innovate. Get Hired. Genuine computer science education, verified free certifications, and practical engineering readiness.
            </p>
            <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Verified free-cert policy</span>
              <span className="inline-flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-cyan-400" /> Cloud-synced progress</span>
            </div>
          </div>
          <div className="space-y-2 text-xs text-slate-400">
            <p className="font-semibold text-white text-sm mb-3">Learning</p>
            <button onClick={() => onNavigate('academies')} className="block hover:text-white cursor-pointer">12 Academies</button>
            <button onClick={() => onNavigate('youtube')} className="block hover:text-white cursor-pointer">YouTube Learning Centre</button>
            <button onClick={() => onNavigate('certificates')} className="block hover:text-white cursor-pointer">Free Certificates</button>
            <button onClick={() => onNavigate('coding-lab')} className="block hover:text-white cursor-pointer">Coding Lab</button>
            <button onClick={() => onNavigate('project-lab')} className="block hover:text-white cursor-pointer">Project Lab</button>
          </div>
          <div className="space-y-2 text-xs text-slate-400">
            <p className="font-semibold text-white text-sm mb-3">Career & Tools</p>
            <button onClick={() => onNavigate('ai-tutor')} className="block hover:text-white cursor-pointer">AI Learning Assistant</button>
            <button onClick={() => onNavigate('placement')} className="block hover:text-white cursor-pointer">Placement Preparation</button>
            <button onClick={() => onNavigate('dashboard')} className="block hover:text-white cursor-pointer">Student Dashboard</button>
          </div>
        </div>
        <div className="border-t border-slate-800/60 py-5 px-5 md:px-8 max-w-[1280px] mx-auto flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 CSE MASTER. All rights reserved.</span>
          <span>Installable PWA · Single account across web & mobile</span>
        </div>
      </footer>
    </div>
  );
};
