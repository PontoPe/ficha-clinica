import { Severity } from '../../utils/generateSummary';

const styles: Record<Severity, string> = {
  high: 'bg-red-100 text-red-700 border border-red-200',
  medium: 'bg-amber-100 text-amber-700 border border-amber-200',
  low: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
  info: 'bg-sky-100 text-sky-700 border border-sky-200',
};

const labels: Record<Severity, string> = {
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
  info: 'Info',
};

interface Props {
  severity: Severity;
}

export default function Badge({ severity }: Props) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${styles[severity]}`}>
      {labels[severity]}
    </span>
  );
}
