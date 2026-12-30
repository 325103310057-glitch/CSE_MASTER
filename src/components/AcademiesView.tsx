import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Circle,
  MessageSquareCode,
  Search,
} from 'lucide-react';
import { ACADEMIES, type Academy, type Course, type Lesson } from '../data/academies';
import { useLearning } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';

interface AcademiesViewProps {
  initialAcademyId?: string | null;
  onAskAI: (context: { academy: string; course: string; lesson: string; prompt?: string }) => void;
  onOpenAuth: () => void;
}

export const AcademiesView: React.FC<AcademiesViewProps> = ({
  initialAcademyId,
  onAskAI,
  onOpenAuth,
}) => {
  const { user } = useAuth();
  const { enrollments, lessonProgress, customCourses, enrollCourse, saveLessonState } = useLearning();
  const [search, setSearch] = useState('');
  const [selectedAcademyId, setSelectedAcademyId] = useState<string | null>(initialAcademyId || null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [depth, setDepth] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteStatus, setNoteStatus] = useState<string | null>(null);
  const [quizChoice, setQuizChoice] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedAcademy: Academy | undefined = useMemo(
    () => ACADEMIES.find((a) => a.id === selectedAcademyId),
    [selectedAcademyId]
  );

  const selectedCourse: Course | undefined = useMemo(
    () => selectedAcademy?.courses.find((c) => c.id === selectedCourseId),
    [selectedAcademy, selectedCourseId]
  );

  const selectedLesson: Lesson | undefined = useMemo(
    () => selectedCourse?.lessons.find((l) => l.id === selectedLessonId) || selectedCourse?.lessons[0],
    [selectedCourse, selectedLessonId]
  );

  const filteredAcademies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ACADEMIES;
    return ACADEMIES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.tagline.toLowerCase().includes(q) ||
        a.topics.some((t) => t.toLowerCase().includes(q))
    );
  }, [search]);

  const openLesson = (course: Course, lesson: Lesson) => {
    setSelectedCourseId(course.id);
    setSelectedLessonId(lesson.id);
    setNoteDraft(lessonProgress[lesson.id]?.note || '');
    setNoteStatus(null);
    setQuizFeedback(null);
    setActionError(null);
  };

  const handleEnroll = async (academy: Academy, course: Course) => {
    setActionError(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await enrollCourse(academy.id, course.id, course.title, course.lessons.length);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to enroll right now.');
    }
  };

  const handleToggleComplete = async () => {
    if (!selectedAcademy || !selectedCourse || !selectedLesson) return;
    setActionError(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      const current = Boolean(lessonProgress[selectedLesson.id]?.completed);
      await saveLessonState({
        academyId: selectedAcademy.id,
        courseId: selectedCourse.id,
        lessonId: selectedLesson.id,
        completed: !current,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update lesson completion.');
    }
  };

  const handleToggleBookmark = async () => {
    if (!selectedAcademy || !selectedCourse || !selectedLesson) return;
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      const current = Boolean(lessonProgress[selectedLesson.id]?.bookmarked);
      await saveLessonState({
        academyId: selectedAcademy.id,
        courseId: selectedCourse.id,
        lessonId: selectedLesson.id,
        bookmarked: !current,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save bookmark.');
    }
  };

  const handleSaveNote = async () => {
    if (!selectedAcademy || !selectedCourse || !selectedLesson) return;
    if (!user) {
      onOpenAuth();
      return;
    }
    setNoteStatus('Saving...');
    try {
      await saveLessonState({
        academyId: selectedAcademy.id,
        courseId: selectedCourse.id,
        lessonId: selectedLesson.id,
        note: noteDraft,
      });
      setNoteStatus('Saved to cloud');
    } catch (err) {
      setNoteStatus(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const handleGradeQuiz = async () => {
    if (!selectedAcademy || !selectedCourse || !selectedLesson) return;
    const total = selectedLesson.quiz.length;
    const correct = selectedLesson.quiz.filter((q) => quizChoice[q.id] === q.correctIndex).length;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    setQuizFeedback(`Score: ${correct}/${total} (${pct}%)`);
    if (user && user.emailVerified) {
      await saveLessonState({
        academyId: selectedAcademy.id,
        courseId: selectedCourse.id,
        lessonId: selectedLesson.id,
        quizScore: pct,
      }).catch(() => {});
    }
  };

  // Level 3: Full 12-Part Professional Teaching Engine Lesson View
  if (selectedAcademy && selectedCourse && selectedLesson) {
    const progress = lessonProgress[selectedLesson.id];
    const isCompleted = Boolean(progress?.completed);
    const isBookmarked = Boolean(progress?.bookmarked);

    return (
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-10">
        <button
          onClick={() => {
            setSelectedCourseId(null);
            setSelectedLessonId(null);
          }}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {selectedAcademy.title}
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Lesson Column */}
          <article className="lg:col-span-8 space-y-8">
            <div className="border-b border-slate-800 pb-6">
              <p className="text-xs text-slate-400">
                {selectedAcademy.title} · {selectedCourse.title} · {selectedLesson.durationMinutes} min · {selectedLesson.level}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-white">
                {selectedLesson.title}
              </h1>
              <p className="mt-3 text-sm text-cyan-300/90">
                Objective: {selectedLesson.learningObjective}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => void handleToggleComplete()}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    isCompleted
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-200'
                      : 'bg-violet-600 hover:bg-violet-500 text-white'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                  {isCompleted ? 'Completed' : 'Mark Complete'}
                </button>
                <button
                  onClick={() => void handleToggleBookmark()}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    isBookmarked
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>
                <button
                  onClick={() =>
                    onAskAI({
                      academy: selectedAcademy.title,
                      course: selectedCourse.title,
                      lesson: selectedLesson.title,
                      prompt: `Explain "${selectedLesson.title}" step by step with one fresh example and an interview follow-up question.`,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 px-4 py-2 text-xs font-medium text-violet-200 transition-colors cursor-pointer"
                >
                  <MessageSquareCode className="w-3.5 h-3.5" />
                  Ask AI Tutor
                </button>
              </div>
              {actionError && <p className="mt-3 text-xs text-rose-300">{actionError}</p>}
            </div>

            {/* Adaptive Depth Concept Explanation */}
            <section className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="font-display text-lg font-semibold text-white">Concept Explanation</h2>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#07090F] border border-slate-800">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setDepth(lvl)}
                      className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                        depth === lvl ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {selectedLesson.conceptExplanation[depth]}
              </p>
              <div className="mt-5 pt-4 border-t border-slate-800/80">
                <p className="text-xs font-semibold text-cyan-300 mb-1">Why it matters</p>
                <p className="text-sm text-slate-400 leading-relaxed">{selectedLesson.whyItMatters}</p>
              </div>
            </section>

            {/* Visual Flow Diagram */}
            <section className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
              <h2 className="font-display text-lg font-semibold text-white mb-4">
                Visual Flow: {selectedLesson.visualDiagram.title}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {selectedLesson.visualDiagram.steps.map((step, i) => (
                  <div key={i} className="rounded-xl border border-slate-800 bg-[#07090F] p-4">
                    <p className="font-mono text-xs text-cyan-400 tabular-nums">0{i + 1}</p>
                    <p className="mt-1 font-semibold text-sm text-white">{step.label}</p>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{step.detail}</p>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs text-slate-300">
                <strong className="text-white">Real-world example:</strong> {selectedLesson.realWorldExample}
              </p>
            </section>

            {/* Code Example & Walkthrough */}
            <section className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
              <h2 className="font-display text-lg font-semibold text-white mb-3">Step-by-Step Demonstration</h2>
              <ol className="space-y-2 text-sm text-slate-300 list-decimal list-inside mb-5">
                {selectedLesson.stepByStepDemo.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <div className="rounded-xl border border-slate-800 bg-[#06080E] overflow-hidden">
                <div className="px-4 py-2 border-b border-slate-800/80 text-xs font-mono text-slate-400">
                  {selectedLesson.codeExample.language}
                </div>
                <pre className="p-4 overflow-x-auto text-xs font-mono text-cyan-100 leading-relaxed">
                  <code>{selectedLesson.codeExample.code}</code>
                </pre>
              </div>
              <p className="mt-4 text-xs text-emerald-300">
                <strong className="text-white">Practical exercise:</strong> {selectedLesson.practicalExercise}
              </p>
            </section>

            {/* Interactive Quiz */}
            <section className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
              <h2 className="font-display text-lg font-semibold text-white mb-4">Knowledge Assessment</h2>
              <div className="space-y-5">
                {selectedLesson.quiz.map((q) => (
                  <div key={q.id}>
                    <p className="text-sm font-medium text-white mb-3">{q.question}</p>
                    <div className="space-y-2">
                      {q.options.map((opt, idx) => {
                        const selected = quizChoice[q.id] === idx;
                        return (
                          <button
                            key={idx}
                            onClick={() => setQuizChoice((prev) => ({ ...prev, [q.id]: idx }))}
                            className={`w-full text-left px-4 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                              selected
                                ? 'border-violet-500 bg-violet-500/15 text-white'
                                : 'border-slate-800 bg-[#07090F] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizFeedback && (
                      <p className="mt-2.5 text-xs text-cyan-300">
                        {quizChoice[q.id] === q.correctIndex ? 'Correct — ' : 'Review — '}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center gap-4">
                <button
                  onClick={() => void handleGradeQuiz()}
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  Check Answer
                </button>
                {quizFeedback && (
                  <span className="text-xs font-mono text-emerald-300 tabular-nums">{quizFeedback}</span>
                )}
              </div>
            </section>
          </article>

          {/* Right Sidebar: Revision, Interview Qs & Cloud Notes */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Course Lessons</h3>
              <div className="space-y-1.5">
                {selectedCourse.lessons.map((l) => {
                  const active = l.id === selectedLesson.id;
                  const done = Boolean(lessonProgress[l.id]?.completed);
                  return (
                    <button
                      key={l.id}
                      onClick={() => openLesson(selectedCourse, l)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active ? 'bg-violet-600/20 text-white' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                      }`}
                    >
                      <span className="truncate">{l.title}</span>
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Revision Notes</h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {selectedLesson.revisionNotes.map((n, i) => (
                  <li key={i} className="leading-relaxed">· {n}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
              <h3 className="text-sm font-semibold text-white mb-3">Interview Questions</h3>
              <div className="space-y-3">
                {selectedLesson.interviewQuestions.map((iq, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-medium text-white">{iq.question}</p>
                    <p className="mt-1 text-slate-400 leading-relaxed">{iq.keyAnswer}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-5">
              <h3 className="text-sm font-semibold text-white mb-2">Personal Study Notes</h3>
              <textarea
                rows={4}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                maxLength={4000}
                placeholder="Write key formulas, mistakes, or revision triggers..."
                className="w-full rounded-lg border border-slate-700 bg-[#07090F] p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
              />
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  onClick={() => void handleSaveNote()}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  Save Note
                </button>
                {noteStatus && <span className="text-xs text-slate-400">{noteStatus}</span>}
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Level 2: Selected Academy Courses
  if (selectedAcademy) {
    const extraCourses = customCourses.filter((c) => c.academyId === selectedAcademy.id);
    return (
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-12">
        <button
          onClick={() => setSelectedAcademyId(null)}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          All 12 Academies
        </button>

        <div className="border-b border-slate-800 pb-8 mb-8">
          <p className="text-xs font-mono text-violet-400">Academy {selectedAcademy.number}</p>
          <h1 className="mt-2 font-display text-3xl md:text-4xl font-semibold text-white">
            {selectedAcademy.title}
          </h1>
          <p className="mt-3 text-base text-slate-400 max-w-2xl leading-relaxed">
            {selectedAcademy.tagline}
          </p>
          <div className="mt-5 text-xs text-slate-400 leading-relaxed">
            Coverage: {selectedAcademy.topics.join(' · ')}
          </div>
        </div>

        {actionError && (
          <div className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {actionError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {selectedAcademy.courses.map((course) => {
            const enr = enrollments.find((e) => e.courseId === course.id);
            return (
              <div
                key={course.id}
                className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6 flex flex-col"
              >
                <div className="text-xs text-slate-400 mb-2">
                  {course.trackType || 'Core'} · {course.difficulty} · {course.duration}
                </div>
                <h2 className="font-display text-xl font-semibold text-white">{course.title}</h2>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{course.subtitle}</p>
                <div className="mt-4 text-xs text-slate-500">
                  {course.topics.join(' · ')}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800/70 space-y-2 flex-1">
                  {course.lessons.map((lesson) => {
                    const done = Boolean(lessonProgress[lesson.id]?.completed);
                    return (
                      <button
                        key={lesson.id}
                        onClick={() => openLesson(course, lesson)}
                        className="w-full text-left flex items-center justify-between gap-3 py-2 px-3 rounded-lg hover:bg-slate-800/60 transition-colors cursor-pointer"
                      >
                        <span className="text-xs text-slate-200 font-medium truncate">
                          {lesson.title}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 shrink-0 tabular-nums">
                          {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                          {lesson.durationMinutes}m
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  {enr ? (
                    <span className="text-xs text-emerald-400 tabular-nums">
                      Enrolled · {enr.progressPercent}% complete
                    </span>
                  ) : (
                    <button
                      onClick={() => void handleEnroll(selectedAcademy, course)}
                      className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors cursor-pointer"
                    >
                      Enroll & Track
                    </button>
                  )}
                  <button
                    onClick={() => openLesson(course, course.lessons[0])}
                    className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    Open Lesson →
                  </button>
                </div>
              </div>
            );
          })}

          {extraCourses.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-800/80 bg-[#0D111A] p-6">
              <p className="text-xs text-cyan-400 mb-2">
                Added by Faculty · {c.difficulty} · {c.duration}
              </p>
              <h2 className="font-display text-xl font-semibold text-white">{c.title}</h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{c.description}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Level 1: All 12 Academies Directory
  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-violet-400 mb-2">CSE MASTER Curriculum</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-white">
            12 Learning Academies
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Browse every domain from the 23 programming languages to System Design, AI/ML, Cloud, Cybersecurity, and Placement Preparation.
          </p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search academies, Rust, DBMS, RAG..."
            className="w-full rounded-lg border border-slate-800 bg-[#0D111A] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {filteredAcademies.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0D111A] p-12 text-center">
          <p className="text-sm text-slate-400">No academies match “{search}”.</p>
          <button
            onClick={() => setSearch('')}
            className="mt-3 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAcademies.map((academy) => (
            <button
              key={academy.id}
              onClick={() => setSelectedAcademyId(academy.id)}
              className="group text-left rounded-2xl border border-slate-800/80 bg-[#0D111A] hover:border-violet-500/40 p-6 flex flex-col transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                <span className="font-mono tabular-nums">{academy.number}.</span>
                <span>{academy.courseCountLabel}</span>
              </div>
              <h2 className="font-display text-xl font-semibold text-white group-hover:text-violet-200 transition-colors">
                {academy.title}
              </h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed flex-1">
                {academy.tagline}
              </p>
              <p className="mt-4 pt-3 border-t border-slate-800/70 text-xs text-slate-500 truncate">
                {academy.topics.slice(0, 5).join(' · ')}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
