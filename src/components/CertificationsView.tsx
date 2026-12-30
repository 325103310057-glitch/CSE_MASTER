import React, { useMemo, useState } from 'react';
import { ExternalLink, Search, CheckCircle2, ShieldAlert, RefreshCw } from 'lucide-react';
import { CERT_SUBJECT_FILTERS, type ExternalCertification } from '../data/certifications';
import { useLearning } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';

interface CertificationsViewProps {
  onOpenAuth: () => void;
}

export const CertificationsView: React.FC<CertificationsViewProps> = ({ onOpenAuth }) => {
  const { user } = useAuth();
  const { certCatalog, certificateRecords, trackCertificate } = useLearning();
  const [tab, setTab] = useState<'free_certificate' | 'free_learning_paid_exam'>('free_certificate');
  const [subject, setSubject] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyMessage, setVerifyMessage] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certCatalog.filter((c) => {
      if (c.category !== tab) return false;
      if (subject !== 'All' && c.subject !== subject) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.provider.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q)
      );
    });
  }, [certCatalog, tab, subject, search]);

  const handleTrack = async (cert: ExternalCertification, status: 'Saved' | 'In Progress' | 'Completed') => {
    setError(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await trackCertificate(cert, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save certificate tracking.');
    }
  };

  const handleVerifyLink = async (cert: ExternalCertification) => {
    setVerifyingId(cert.id);
    try {
      const res = await fetch('/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cert.officialUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyMessage((prev) => ({ ...prev, [cert.id]: data.error || 'Verification unavailable.' }));
      } else {
        const statusText =
          data.availability === 'reachable'
            ? `Reachable (HTTP ${data.httpStatus}) · Checked ${new Date(data.checkedAt).toLocaleDateString()}`
            : `Check in browser · Host responded ${data.httpStatus ?? 'restricted'}`;
        setVerifyMessage((prev) => ({ ...prev, [cert.id]: statusText }));
      }
    } catch {
      setVerifyMessage((prev) => ({ ...prev, [cert.id]: 'Network check failed.' }));
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-12">
      <div className="border-b border-slate-800 pb-8 mb-8">
        <p className="text-xs font-medium text-emerald-400 mb-2">Verified Free Credentials</p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-white">
          Free Learning & Certification Centre
        </h1>
        <p className="mt-3 text-sm text-slate-400 max-w-3xl leading-relaxed">
          Strict policy: a course appears under <strong className="text-slate-200">Free Certificate</strong> only when both the learning material and the final certificate can be obtained without mandatory payment. Courses with paid proctored exams (such as NPTEL/SWAYAM) are kept strictly separate.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D111A] border border-slate-800 self-start">
            <button
              onClick={() => setTab('free_certificate')}
              className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'free_certificate' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Free Certificates ({certCatalog.filter((c) => c.category === 'free_certificate').length})
            </button>
            <button
              onClick={() => setTab('free_learning_paid_exam')}
              className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'free_learning_paid_exam' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Free Learning Only ({certCatalog.filter((c) => c.category === 'free_learning_paid_exam').length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search provider or course..."
              className="w-full rounded-lg border border-slate-800 bg-[#0D111A] pl-9 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Subject Filters */}
        <div className="mt-5 flex flex-wrap gap-2">
          {CERT_SUBJECT_FILTERS.map((subj) => (
            <button
              key={subj}
              onClick={() => setSubject(subj)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                subject === subj
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#0D111A] text-slate-400 hover:text-white border border-slate-800/80'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {tab === 'free_learning_paid_exam' && (
        <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
          <ShieldAlert className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-100 leading-relaxed">
            These courses are genuinely free to audit and learn from, but their official certificates require registering for a separate paid proctored examination.
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-12 text-center text-sm text-slate-400">
          No certifications match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((cert) => {
            const tracked = certificateRecords[cert.id];
            return (
              <div
                key={cert.id}
                className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6 flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                  <span>{cert.provider} · {cert.subject}</span>
                  <span className={cert.isCertificateFree ? 'text-emerald-400' : 'text-amber-300'}>
                    {cert.isCertificateFree ? 'Free cert' : 'Audit only'}
                  </span>
                </div>
                <h2 className="font-display text-lg font-semibold text-white">{cert.title}</h2>
                <p className="mt-1.5 text-xs text-slate-500">
                  {cert.difficulty} · {cert.duration} · Last verified {cert.lastVerifiedDate}
                </p>

                <div className="mt-4 space-y-2 text-xs text-slate-300 leading-relaxed flex-1">
                  <p><strong className="text-slate-100">Eligibility:</strong> {cert.eligibilityConditions}</p>
                  <p><strong className="text-slate-100">Assessment:</strong> {cert.assessmentRequirements}</p>
                  <p className="text-slate-400">Outcomes: {cert.learningOutcomes.join(' · ')}</p>
                </div>

                {verifyMessage[cert.id] && (
                  <p className="mt-3 text-xs font-mono text-cyan-300">{verifyMessage[cert.id]}</p>
                )}

                <div className="mt-5 pt-4 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={cert.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors whitespace-nowrap"
                    >
                      Official Course <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => void handleVerifyLink(cert)}
                      disabled={verifyingId === cert.id}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs text-slate-300 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${verifyingId === cert.id ? 'animate-spin' : ''}`} />
                      Check Link
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {tracked?.status === 'Completed' ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => void handleTrack(cert, tracked ? 'Completed' : 'Saved')}
                          className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer whitespace-nowrap"
                        >
                          {tracked ? 'Mark Completed' : 'Save to Wallet'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
