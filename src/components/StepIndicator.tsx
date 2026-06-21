interface Props {
  currentStep: number;
  totalSteps: number;
  stepNames: string[];
}

export default function StepIndicator({ currentStep, totalSteps, stepNames }: Props) {
  const progress = Math.round(((currentStep + 1) / totalSteps) * 100);

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-3">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-slate-700">{stepNames[currentStep]}</span>
          <span className="text-xs text-slate-400 tabular-nums">{currentStep + 1} / {totalSteps}</span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
