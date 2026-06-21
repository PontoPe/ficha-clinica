interface Props {
  value: boolean | null;
  onChange: (value: boolean) => void;
  label?: string;
}

export default function YesNoToggle({ value, onChange, label }: Props) {
  return (
    <div>
      {label && (
        <p className="text-sm font-medium text-slate-700 mb-2">{label}</p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`px-5 py-2 rounded-lg text-sm font-medium border transition-colors ${
            value === true
              ? 'bg-blue-700 text-white border-blue-700'
              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Sim
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`px-5 py-2 rounded-lg text-sm font-medium border transition-colors ${
            value === false
              ? 'bg-slate-700 text-white border-slate-700'
              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
          }`}
        >
          Não
        </button>
      </div>
    </div>
  );
}
