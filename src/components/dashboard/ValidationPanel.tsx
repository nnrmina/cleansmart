import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { runAllValidationTests, ValidationCaseResult } from '../../simulation/validationSuite';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';

export const ValidationPanel: React.FC = () => {
  const language = useSimulationStore((s) => s.language);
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
    <div className="h-full flex flex-col gap-1.5 px-3 py-2 overflow-hidden bg-[#171C22] text-xs">
      <div className="flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
            {UI_TEXT[language].panels.validationTitle}
          </span>
          <span
            className={`px-2 py-0.5 font-mono text-[10px] font-bold border ${
              allPassed
                ? 'bg-[#1C3026] text-[#66C792] border-[#389E68]'
                : 'bg-[#361E20] text-[#E87A7A] border-[#C94444]'
            }`}
          >
            {passedCount}/{results.length} PASSED
          </span>
          {lastRunAt && (
            <span className="text-[10px] font-mono text-[#9AA7B2]">Last Run: {lastRunAt}</span>
          )}
        </div>

        <button
          onClick={handleRun}
          className="flex items-center gap-1 px-2.5 py-0.5 bg-[#1D2D3D] hover:bg-[#253A4F] border border-[#3E7FB8] text-[#E0E6EB] text-[10px] font-semibold"
        >
          <Play className="w-3 h-3" />
          <span>Run {results.length || 20} Tests</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-1.5 pr-1">
        {results.map((r) => (
          <div
            key={r.id}
            className={`flex items-start justify-between gap-2 px-2.5 py-1.5 border text-[11px] ${
              r.passed
                ? 'bg-[#222A32] border-[#394550]'
                : 'bg-[#361E20] border-[#C94444]'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`px-1 py-0 font-mono text-[8.5px] font-bold border shrink-0 ${
                    r.passed
                      ? 'bg-[#1C3026] text-[#66C792] border-[#389E68]'
                      : 'bg-[#5A1E22] text-white border-[#E05252]'
                  }`}
                >
                  {r.passed ? 'PASS' : 'FAIL'}
                </span>
                <span className="font-semibold text-[#E0E6EB] truncate">
                  #{r.id} {r.name}
                </span>
              </div>
              <div className="text-[10px] text-[#9AA7B2] mt-0.5 leading-snug">{r.details}</div>
            </div>
            <span className="font-mono text-[10px] text-[#9AA7B2] shrink-0 tabular-nums">
              {r.durationMs.toFixed(1)}ms
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
