import React, { useState } from 'react';
import { ExternalLink, ArrowRight } from 'lucide-react';
import { COMPANY_PROFILES, PLACEMENT_TRACKS, type CompanyProfile } from '../data/placement';
import { useLearning } from '../contexts/LearningContext';
import type { AppSection } from './Navbar';

interface PlacementViewProps {
  onNavigate: (section: AppSection) => void;
}

export const PlacementView: React.FC<PlacementViewProps> = ({ onNavigate }) => {
  const { metrics } = useLearning();
  const [selectedCompany, setSelectedCompany] = useState<CompanyProfile>(COMPANY_PROFILES[0]);

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 space-y-14">
      {/* Header & Honest Readiness Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-slate-800 pb-10">
        <div className="lg:col-span-8">
          <p className="text-xs font-medium text-violet-400 mb-2">Career Launch Programme</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-white tracking-tight">
            CAREER LAUNCH — ₹16+ LPA Preparation
          </h1>
          <p className="mt-3 text-sm text-slate-400 max-w-2xl leading-relaxed">
            A disciplined six-track engineering roadmap aligned with publicly documented technical hiring loops. This readiness breakdown reflects only your recorded activity on CSE MASTER — it is a study guide, not a hiring assessment or salary guarantee.
          </p>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-slate-400">Your Readiness Index</span>
            <span className="font-display text-3xl font-semibold text-white tabular-nums">
              {metrics.overallScore}%
            </span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 transition-all"
              style={{ width: `${Math.min(100, Math.max(0, metrics.overallScore))}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-y-2 text-xs text-slate-400 tabular-nums">
            <span>DSA: <strong className="text-white">{metrics.dsaScore}%</strong></span>
            <span>Core CS: <strong className="text-white">{metrics.coreCsScore}%</strong></span>
            <span>Projects: <strong className="text-white">{metrics.projectScore}%</strong></span>
            <span>Quizzes: <strong className="text-white">{metrics.quizScore}%</strong></span>
          </div>
        </div>
      </div>

      {/* 6 Structured Tracks */}
      <section>
        <h2 className="font-display text-2xl font-semibold text-white mb-6">Six Required Tracks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PLACEMENT_TRACKS.map((track) => (
            <div
              key={track.id}
              className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6 flex flex-col"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span className="font-mono tabular-nums">Track {track.number}</span>
                <span className="tabular-nums">{track.targetHours}</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-white">{track.title}</h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed flex-1">{track.subtitle}</p>
              <p className="mt-4 text-xs text-slate-500">{track.keyTopics.join(' · ')}</p>
              <button
                onClick={() => onNavigate(track.linkedSection)}
                className="mt-5 self-start inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Start Track <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Company Preparation Profiles */}
      <section>
        <div className="mb-6">
          <h2 className="font-display text-2xl font-semibold text-white">Company Preparation Profiles</h2>
          <p className="mt-1 text-xs text-slate-400">
            Based on publicly documented hiring guides and historical community reports. Always verify active roles directly on official careers portals.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-2xl border border-slate-800/80 bg-[#0D111A] divide-y divide-slate-800/70 overflow-hidden">
            {COMPANY_PROFILES.map((c) => {
              const active = c.id === selectedCompany.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCompany(c)}
                  className={`w-full text-left px-5 py-3.5 flex items-center justify-between transition-colors cursor-pointer ${
                    active ? 'bg-violet-600/20 text-white' : 'text-slate-300 hover:bg-slate-800/40'
                  }`}
                >
                  <span className="text-sm font-medium">{c.name}</span>
                  <span className="text-xs text-slate-500">{c.category}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-slate-800/80 bg-[#0D111A] p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <p className="text-xs text-cyan-400">{selectedCompany.category} · Historical Overview</p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-white">{selectedCompany.name}</h3>
                <p className="mt-1 text-sm text-slate-400">{selectedCompany.roleFocus}</p>
              </div>
              <a
                href={selectedCompany.officialCareersUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-white whitespace-nowrap shrink-0"
              >
                Official Careers <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-white mb-3">Documented Selection Stages</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedCompany.documentedStages.map((stage, i) => (
                  <div key={i} className="rounded-xl border border-slate-800 bg-[#07090F] p-3.5 text-xs text-slate-200">
                    <span className="font-mono text-violet-400 mr-2 tabular-nums">0{i + 1}.</span>
                    {stage}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
              <div>
                <h4 className="font-semibold text-white mb-2">Coding Emphasis</h4>
                <ul className="space-y-1.5 text-slate-300">
                  {selectedCompany.codingEmphasis.map((item, i) => (
                    <li key={i}>· {item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold text-white mb-1">System Design Focus</h4>
                  <p className="text-slate-400 leading-relaxed">{selectedCompany.systemDesignFocus}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-white mb-1">Resume Expectations</h4>
                  <p className="text-slate-400 leading-relaxed">{selectedCompany.resumeExpectations}</p>
                </div>
              </div>
            </div>

            <p className="pt-4 border-t border-slate-800/70 text-[11px] text-slate-500">
              Transparency note: {selectedCompany.transparencyNote}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
