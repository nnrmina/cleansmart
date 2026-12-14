import React, { useState } from 'react';
import { Check, Copy, Plus, Save, Trash2 } from 'lucide-react';
import { isActiveProcessState } from '../../simulation/StateMachine';
import { useSimulationStore } from '../../store/simulationStore';
import { UI_TEXT } from '../../utils/i18n';
import { ProcessRecipe } from '../../types/simulation';

export const RecipePanel: React.FC = () => {
  const { recipes, config, state } = useSimulationStore((s) => s.snapshot);
  const saveRecipe = useSimulationStore((s) => s.saveRecipe);
  const selectRecipe = useSimulationStore((s) => s.selectRecipe);
  const duplicateRecipe = useSimulationStore((s) => s.duplicateRecipe);
  const deleteRecipe = useSimulationStore((s) => s.deleteRecipe);
  const language = useSimulationStore((s) => s.language);
  const p = UI_TEXT[language].panels;

  const isRunning = isActiveProcessState(state);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('Custom Recipe');
  const [washDuration, setWashDuration] = useState(config.washDuration);
  const [washTargetTemp, setWashTargetTemp] = useState(config.washTargetTemp);
  const [rinseDuration, setRinseDuration] = useState(config.rinseDuration);
  const [rinseTargetTemp, setRinseTargetTemp] = useState(config.rinseTargetTemp);
  const [dryDuration, setDryDuration] = useState(config.dryDuration);
  const [dryTargetTemp, setDryTargetTemp] = useState(config.dryTargetTemp);
  const [conveyorSpeed, setConveyorSpeed] = useState(config.conveyorSpeed);
  const [errors, setErrors] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadIntoForm = (r: ProcessRecipe) => {
    setEditingId(r.isBuiltIn ? undefined : r.id);
    setName(r.isBuiltIn ? `${r.name} (Edit)` : r.name);
    setWashDuration(r.washDuration);
    setWashTargetTemp(r.washTargetTemp);
    setRinseDuration(r.rinseDuration);
    setRinseTargetTemp(r.rinseTargetTemp);
    setDryDuration(r.dryDuration);
    setDryTargetTemp(r.dryTargetTemp);
    setConveyorSpeed(r.conveyorSpeed);
    setErrors([]);
    setFeedback(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const { result, recipe } = saveRecipe({
      id: editingId,
      name,
      washDuration,
      washTargetTemp,
      rinseDuration,
      rinseTargetTemp,
      dryDuration,
      dryTargetTemp,
      conveyorSpeed,
    });
    if (!result.valid) {
      setErrors(result.errors);
      setFeedback(null);
      return;
    }
    setErrors([]);
    setFeedback(`Saved recipe: ${recipe?.name}`);
    if (recipe && !isRunning) {
      selectRecipe(recipe.id);
    }
  };

  return (
    <div className="h-full grid grid-cols-12 gap-2.5 px-3 py-2 overflow-hidden bg-[#171C22] text-xs">
      {/* Left: Recipes List */}
      <div className="col-span-6 flex flex-col gap-1.5 min-h-0">
        <div className="flex items-center justify-between shrink-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E0E6EB]">
            {p.recipesTitle} ({recipes.length}) — {p.activeLabel}: {config.activeRecipeName}
          </span>
          <button
            onClick={() => {
              setEditingId(undefined);
              setName('New Recipe');
              setErrors([]);
              setFeedback(null);
            }}
            className="flex items-center gap-1 px-2 py-0.5 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#E0E6EB] text-[10px] font-semibold"
          >
            <Plus className="w-3 h-3" /> New
          </button>
        </div>

        <div className="flex-1 overflow-y-auto border border-[#394550] bg-[#1C232A] divide-y divide-[#394550]">
          {recipes.map((r) => {
            const isSelected = config.activeRecipeId === r.id;
            return (
              <div
                key={r.id}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${
                  isSelected ? 'bg-[#1D2D3D]' : 'hover:bg-[#222A32]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#E0E6EB] truncate text-[11px]">{r.name}</span>
                    {r.isBuiltIn && (
                      <span className="px-1 py-0 text-[9px] font-mono bg-[#262F38] text-[#9AA7B2] border border-[#394550]">
                        STD
                      </span>
                    )}
                    {isSelected && (
                      <span className="px-1 py-0 text-[9px] font-mono bg-[#1C3026] text-[#66C792] border border-[#389E68]">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-[#9AA7B2] mt-0.5 tabular-nums">
                    Yuma {r.washDuration}s/{r.washTargetTemp}°C | Durulama {r.rinseDuration}s/
                    {r.rinseTargetTemp}°C | Qurutma {r.dryDuration}s/{r.dryTargetTemp}°C |{' '}
                    {r.conveyorSpeed} m/s
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    disabled={isRunning}
                    onClick={() => {
                      selectRecipe(r.id);
                      loadIntoForm(r);
                    }}
                    className="px-2 py-0.5 bg-[#245A3E] hover:bg-[#2C6D4B] border border-[#389E68] disabled:opacity-40 text-[#E0E6EB] text-[10px] font-semibold flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> Load
                  </button>
                  <button
                    onClick={() => duplicateRecipe(r.id)}
                    title="Duplicate recipe"
                    className="p-1 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#E0E6EB]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {!r.isBuiltIn && (
                    <button
                      onClick={() => deleteRecipe(r.id)}
                      title="Delete recipe"
                      className="p-1 bg-[#361E20] hover:bg-[#452427] border border-[#C94444] text-[#E87A7A]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Editor & Validation */}
      <form
        onSubmit={handleSave}
        className="col-span-6 bg-[#222A32] border border-[#394550] p-2.5 flex flex-col justify-between gap-2 overflow-y-auto"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Recipe name..."
            className="flex-1 bg-[#171C22] border border-[#394550] px-2 py-1 text-xs text-[#E0E6EB] focus:outline-none focus:border-[#3E7FB8]"
          />
          <button
            type="submit"
            className="flex items-center gap-1 px-3 py-1 bg-[#1D2D3D] hover:bg-[#253A4F] border border-[#3E7FB8] text-[#E0E6EB] text-[11px] font-semibold shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Recipe</span>
          </button>
        </div>

        <div className="grid grid-cols-4 border border-[#394550] bg-[#171C22] text-[10px]">
          <label className="p-1.5 border-b border-r border-[#394550]">
            <span className="text-[#9AA7B2] block">Yuma (2–60 s)</span>
            <input
              type="number"
              value={washDuration}
              onChange={(e) => setWashDuration(Number(e.target.value))}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
          <label className="p-1.5 border-b border-r border-[#394550]">
            <span className="text-[#9AA7B2] block">Yuma (25–70 °C)</span>
            <input
              type="number"
              value={washTargetTemp}
              onChange={(e) => setWashTargetTemp(Number(e.target.value))}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
          <label className="p-1.5 border-b border-r border-[#394550]">
            <span className="text-[#9AA7B2] block">Durulama (2–60 s)</span>
            <input
              type="number"
              value={rinseDuration}
              onChange={(e) => setRinseDuration(Number(e.target.value))}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
          <label className="p-1.5 border-b border-[#394550]">
            <span className="text-[#9AA7B2] block">Durulama (15–45 °C)</span>
            <input
              type="number"
              value={rinseTargetTemp}
              onChange={(e) => setRinseTargetTemp(Number(e.target.value))}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
          <label className="p-1.5 border-r border-[#394550]">
            <span className="text-[#9AA7B2] block">Qurutma (2–60 s)</span>
            <input
              type="number"
              value={dryDuration}
              onChange={(e) => setDryDuration(Number(e.target.value))}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
          <label className="p-1.5 border-r border-[#394550]">
            <span className="text-[#9AA7B2] block">Qurutma (35–85 °C)</span>
            <input
              type="number"
              value={dryTargetTemp}
              onChange={(e) => setDryTargetTemp(Number(e.target.value))}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
          <label className="col-span-2 p-1.5">
            <span className="text-[#9AA7B2] block">Conveyor M-001 (0.4–4.0 m/s)</span>
            <input
              type="number"
              step="0.1"
              value={conveyorSpeed}
              onChange={(e) => setConveyorSpeed(Number(e.target.value))}
              className="w-full mt-0.5 bg-transparent font-mono text-xs text-[#E0E6EB] focus:outline-none"
            />
          </label>
        </div>

        {errors.length > 0 && (
          <div className="bg-[#361E20] border border-[#C94444] px-2 py-1 text-[10px] text-[#F5D5D5]">
            VALIDATION ERROR: {errors.join(' ')}
          </div>
        )}
        {feedback && errors.length === 0 && (
          <div className="bg-[#1C3026] border border-[#389E68] px-2 py-1 text-[10px] text-[#66C792]">
            {feedback}
          </div>
        )}
      </form>
    </div>
  );
};
