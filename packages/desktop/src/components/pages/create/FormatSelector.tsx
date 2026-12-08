import type { FC } from 'react';
import type { TournamentFormat } from '@/types';
import { useI18n, type I18nKey } from '@/lib/i18n';

interface FormatSelectorProps {
  value: TournamentFormat;
  onChange: (value: TournamentFormat) => void;
}

const formats: {
  value: TournamentFormat;
  label: I18nKey;
  description: I18nKey;
}[] = [
  {
    value: 'single-elimination',
    label: 'format.single-elimination',
    description: 'fmtdesc.single-elimination',
  },
  {
    value: 'double-elimination',
    label: 'format.double-elimination',
    description: 'fmtdesc.double-elimination',
  },
  {
    value: 'round-robin',
    label: 'format.round-robin',
    description: 'fmtdesc.round-robin',
  },
  {
    value: 'swiss',
    label: 'format.swiss',
    description: 'fmtdesc.swiss',
  },
  {
    value: 'group-stage',
    label: 'format.group-stage',
    description: 'fmtdesc.group-stage',
  },
  {
    value: 'double-round-robin',
    label: 'format.double-round-robin',
    description: 'fmtdesc.double-round-robin',
  },
];

export const FormatSelector: FC<FormatSelectorProps> = ({
  value,
  onChange,
}) => {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
      {formats.map((f) => (
        <label
          key={f.value}
          className={`border-base-content/20 flex cursor-pointer flex-col rounded-lg border p-3 transition-colors ${
            value === f.value
              ? 'bg-primary/10 border-primary'
              : 'hover:bg-base-200'
          }`}>
          <input
            type="radio"
            name="format"
            value={f.value}
            checked={value === f.value}
            onChange={() => onChange(f.value)}
            className="hidden"
          />
          <span className="text-sm font-medium">{t(f.label)}</span>
          <span className="text-base-content/50 text-xs">
            {t(f.description)}
          </span>
        </label>
      ))}
    </div>
  );
};
