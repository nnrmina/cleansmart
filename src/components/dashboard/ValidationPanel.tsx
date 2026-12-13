import React, { useEffect, useState } from 'react';
import { CheckCircle2, PlayCircle, ShieldCheck, XCircle } from 'lucide-react';
import { runAllValidationTests, ValidationCaseResult } from '../../simulation/validationSuite';

export const ValidationPanel: React.FC = () => {
  const [results, setResults] = useState<ValidationCaseResult[]>([]);
  const [lastRunAt, setLastRunAt] = useState<string>('');

  const handleRun = () => {
    const out = runAllValidationTests();
    setResults(out);
    setLastRunAt(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    handleRun();
  }, []);

  const passedCount = results.filter((r) => r.passed).length;
  const allPassed = results.length > 0 && passedCount === results.length;

  return (
    <div className="h-full flex flex-col gap-2 px-4 py-2 overflow-hidden">
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
            <ShieldCheck className="w-4 h-4" />
            Avtomatik Mühəndislik və Təhlükəsizlik Testləri
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold border ${
              allPassed
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-red-500/20 text-red-300 border-red-500/50'
            }`}
          >
            {passedCount}/{results.length} KEÇDİ
          </span>
          {lastRunAt && (
            <span className="text-[10px] font-mono text-slate-500">Son yoxlama: {lastRunAt}</span>
          )}
        </div>

        <button
          onClick={handleRun}
          className="flex items-center gap-1.5 px-3 py-1 rounded bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-500/50 text-cyan-200 text-xs font-semibold transition-colors"
        >
          <PlayCircle className="w-3.5 h-3.5" />
          10 Testi Yenidən Yoxla
        </button>
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-1.5 pr-1">
        {results.map((r) => (
          <div
            key={r.id}
            className={`flex items-start justify-between gap-2 px-2.5 py-1.5 rounded border text-[11px] ${
              r.passed
                ? 'bg-slate-900/80 border-emerald-500/30'
                : 'bg-red-950/40 border-red-500/50'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {r.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 truncate">
                  #{r.id} {r.name}
                </div>
                <div className="text-[10px] text-slate-400 leading-snug">{r.details}</div>
              </div>
            </div>
            <span className="font-mono text-[10px] text-slate-500 shrink-0">
              {r.durationMs.toFixed(1)}ms
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
