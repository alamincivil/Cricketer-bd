import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import {
  QUIZ_CATEGORIES,
  QuizCategory,
  QuizQuestionItem,
  getDefaultQuizMeta,
} from '../../data/defaultQuiz';
import { removeQuizQuestion, sanitizeSlugId, saveQuizQuestion } from '../../services/firestoreData';
import { getDefaultQuizBn } from '../../i18n/translations';

const CATEGORY_LABELS: Record<QuizCategory, string> = {
  'world-cups': 'World Cups & ICC',
  'womens-tigers': "Women's Tigers",
  'test-history': 'Test History',
  captains: 'Captains',
};

export default function AdminQuizPage() {
  const { quizQuestions: rawQuizQuestions, refreshCatalog } = useData();
  const quizQuestions = useMemo(
    () => [...rawQuizQuestions].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })),
    [rawQuizQuestions]
  );
  const [editing, setEditing] = useState<QuizQuestionItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openCreate = () => {
    setEditing({
      id: `quiz-${Date.now()}`,
      question: '',
      questionBn: '',
      options: ['', '', '', ''],
      optionsBn: ['', '', '', ''],
      answer: '',
      category: 'world-cups',
      explanationEn: '',
      explanationBn: '',
    });
    setIsNew(true);
    setFeedback(null);
  };

  const openEdit = (q: QuizQuestionItem) => {
    const metaFallback = getDefaultQuizMeta(q.id);
    setEditing({
      ...q,
      questionBn: q.questionBn || '',
      options: [...q.options],
      optionsBn: [0, 1, 2, 3].map((i) => q.optionsBn?.[i] || ''),
      category: q.category || metaFallback?.category || 'world-cups',
      explanationEn: q.explanationEn || metaFallback?.explanationEn || '',
      explanationBn: q.explanationBn || metaFallback?.explanationBn || '',
    });
    setIsNew(false);
    setFeedback(null);
  };

  const builtInBn = editing ? getDefaultQuizBn(editing.id, editing.options) : undefined;
  const builtInMeta = editing ? getDefaultQuizMeta(editing.id) : undefined;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const cleanOptions = editing.options.map((o) => o.trim());
    if (cleanOptions.some((o) => !o) || !editing.answer || !cleanOptions.includes(editing.answer)) {
      setFeedback({
        type: 'err',
        text: 'Please fill all 4 options and select one of them as the correct answer.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await saveQuizQuestion(
        {
          ...editing,
          id: sanitizeSlugId(editing.id),
          options: cleanOptions,
          questionBn: editing.questionBn?.trim() || '',
          optionsBn: (editing.optionsBn || []).map((o) => o.trim()),
          category: editing.category,
          explanationEn: editing.explanationEn?.trim() || '',
          explanationBn: editing.explanationBn?.trim() || '',
        },
        isNew
      );
      await refreshCatalog(true);
      setEditing(null);
      setFeedback({ type: 'ok', text: 'Saved quiz question.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save question.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await removeQuizQuestion(id);
      await refreshCatalog(true);
      setFeedback({ type: 'ok', text: 'Deleted quiz question.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete question.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quiz Manager</h1>
          <p className="text-sm text-slate-500 mt-1">
            {quizQuestions.length} trivia questions active on the public Quiz page
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-flag-500 text-white text-sm font-medium rounded-lg hover:bg-flag-600 self-start"
        >
          <Plus className="w-4 h-4" />
          Add Question
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="space-y-3">
        {quizQuestions.map((q, idx) => {
          const hasCustomBn = Boolean(
            q.questionBn?.trim() || q.optionsBn?.some((opt) => Boolean(opt?.trim()))
          );
          const hasDefaultBn = Boolean(getDefaultQuizBn(q.id, q.options));
          const fallbackMeta = getDefaultQuizMeta(q.id);
          const effectiveCategory = q.category || fallbackMeta?.category;
          const effectiveFact = q.explanationEn?.trim() || fallbackMeta?.explanationEn;
          return (
            <div
              key={q.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-slate-900">
                    {idx + 1}. {q.question}
                  </p>
                  {effectiveCategory && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-blue-50 text-blue-800">
                      {CATEGORY_LABELS[effectiveCategory]}
                    </span>
                  )}
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${
                      hasCustomBn
                        ? 'bg-emerald-100 text-emerald-800'
                        : hasDefaultBn
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {hasCustomBn ? 'Custom BN' : hasDefaultBn ? 'Built-in BN' : 'EN only'}
                  </span>
                </div>
                {q.questionBn && <p className="text-xs text-slate-600">{q.questionBn}</p>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  {q.options.map((opt, optIdx) => {
                    const optBn = q.optionsBn?.[optIdx]?.trim();
                    return (
                      <span
                        key={`${opt}-${optIdx}`}
                        className={opt === q.answer ? 'font-semibold text-emerald-700' : ''}
                      >
                        {opt === q.answer ? `✓ ${opt}` : opt}
                        {optBn ? ` (${optBn})` : ''}
                      </span>
                    );
                  })}
                </div>
                {effectiveFact && (
                  <p className="text-xs text-slate-500 border-l-2 border-slate-200 pl-2.5">
                    {effectiveFact}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => openEdit(q)}
                  className="p-1.5 text-slate-500 hover:text-flag-500"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(q.id)}
                  className="p-1.5 text-slate-500 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {isNew ? 'Add Quiz Question' : 'Edit Quiz Question'}
              </h2>
              <button onClick={() => setEditing(null)} className="text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Topic Category
                </label>
                <select
                  value={editing.category || 'world-cups'}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as QuizCategory })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {QUIZ_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Question (English) *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  maxLength={400}
                  value={editing.question}
                  onChange={(e) => setEditing({ ...editing, question: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Question (Bangla — Optional)
                  </label>
                  {(builtInBn || builtInMeta) &&
                    (!editing.questionBn?.trim() ||
                      !(editing.optionsBn || []).some((o) => o?.trim()) ||
                      !editing.explanationEn?.trim() ||
                      !editing.explanationBn?.trim()) && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            category: editing.category || builtInMeta?.category || 'world-cups',
                            questionBn: editing.questionBn?.trim()
                              ? editing.questionBn
                              : builtInBn?.question || '',
                            optionsBn: [0, 1, 2, 3].map((i) =>
                              editing.optionsBn?.[i]?.trim()
                                ? editing.optionsBn[i]
                                : builtInBn?.options[i] || ''
                            ),
                            explanationEn: editing.explanationEn?.trim()
                              ? editing.explanationEn
                              : builtInMeta?.explanationEn || '',
                            explanationBn: editing.explanationBn?.trim()
                              ? editing.explanationBn
                              : builtInMeta?.explanationBn || '',
                          })
                        }
                        className="text-xs font-medium text-flag-500 hover:underline"
                      >
                        Load built-in Bangla & Fact
                      </button>
                    )}
                </div>
                <textarea
                  rows={2}
                  maxLength={400}
                  placeholder={
                    builtInBn?.question || 'বাংলায় প্রশ্নটি লিখুন (ঐচ্ছিক)...'
                  }
                  value={editing.questionBn || ''}
                  onChange={(e) => setEditing({ ...editing, questionBn: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-700">
                  Options (select the correct answer; Bangla column optional) *
                </label>
                {editing.options.map((opt, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="correctAnswer"
                        checked={Boolean(opt && editing.answer === opt)}
                        onChange={() => setEditing({ ...editing, answer: opt })}
                        className="accent-flag-500 shrink-0"
                      />
                      <input
                        type="text"
                        required
                        maxLength={200}
                        placeholder={`Option ${idx + 1} (English)`}
                        value={opt}
                        onChange={(e) => {
                          const val = e.target.value;
                          const wasAnswer = editing.answer === opt;
                          const next = [...editing.options];
                          next[idx] = val;
                          setEditing({
                            ...editing,
                            options: next,
                            answer: wasAnswer ? val : editing.answer,
                          });
                        }}
                        className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder={
                        builtInBn?.options[idx] || `Option ${idx + 1} (বাংলা, optional)`
                      }
                      value={editing.optionsBn?.[idx] || ''}
                      onChange={(e) => {
                        const nextBn = [0, 1, 2, 3].map((i) => editing.optionsBn?.[i] || '');
                        nextBn[idx] = e.target.value;
                        setEditing({ ...editing, optionsBn: nextBn });
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50/50"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Historical Fact (English — Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    placeholder="Concise fact shown after answering..."
                    value={editing.explanationEn || ''}
                    onChange={(e) => setEditing({ ...editing, explanationEn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Historical Fact (Bangla — Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    placeholder="উত্তর দেওয়ার পর দেখানো সংক্ষিপ্ত ইতিহাস..."
                    value={editing.explanationBn || ''}
                    onChange={(e) => setEditing({ ...editing, explanationBn: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
