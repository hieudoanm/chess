import type { FC } from 'react';
import { useI18n } from '@/lib/i18n';

interface AddParticipantFormProps {
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  disabled?: boolean;
}

export const AddParticipantForm: FC<AddParticipantFormProps> = ({
  value,
  onChange,
  onAdd,
  disabled,
}) => {
  const { t } = useI18n();
  return (
    <div className="border-base-content/10 bg-base-200 flex gap-2 rounded-xl border p-3">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('players.name')}
        className="input input-bordered input-sm flex-1"
        onKeyDown={(e) => e.key === 'Enter' && onAdd()}
      />
      <button
        onClick={onAdd}
        className="btn btn-primary btn-sm"
        disabled={disabled}>
        {t('common.add')}
      </button>
    </div>
  );
};
