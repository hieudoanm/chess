import type { TournamentStatus } from '@/types';
import { useI18n, type I18nKey } from '@/lib/i18n';

type FilterValue = TournamentStatus | 'all';

interface StatusFilterProps {
  value: FilterValue;
  onChange: (value: FilterValue) => void;
}

const FILTERS: { i18nKey: I18nKey; value: FilterValue }[] = [
  { i18nKey: 'common.all', value: 'all' },
  { i18nKey: 'status.draft', value: 'draft' },
  { i18nKey: 'status.upcoming', value: 'upcoming' },
  { i18nKey: 'status.in-progress', value: 'in-progress' },
  { i18nKey: 'status.completed', value: 'completed' },
];

export const StatusFilter = ({ value, onChange }: StatusFilterProps) => {
  const { t } = useI18n();
  return (
    <div className="mb-6 flex gap-2 overflow-x-auto">
      {FILTERS.map((f) => (
        <button
          key={f.value}
          onClick={() => onChange(f.value)}
          className={`btn btn-sm rounded-full ${
            value === f.value ? 'btn-primary' : 'btn-ghost'
          }`}>
          {t(f.i18nKey)}
        </button>
      ))}
    </div>
  );
};
