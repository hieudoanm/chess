import type { FC } from 'react';
import { useI18n } from '@/lib/i18n';

interface WalkoverSelectorProps {
  participant1Id: string;
  participant2Id: string;
  participant1Name: string;
  participant2Name: string;
  onWalkover: (winnerId: string) => void;
}

export const WalkoverSelector: FC<WalkoverSelectorProps> = ({
  participant1Id,
  participant2Id,
  participant1Name,
  participant2Name,
  onWalkover,
}) => {
  const { t } = useI18n();
  return (
    <div className="border-base-content/10 bg-base-200 rounded-2xl border p-4">
      <h3 className="mb-1 text-sm font-medium">{t('match.walkoverForfeit')}</h3>
      <p className="text-base-content/50 mb-3 text-xs">
        {t('match.walkoverHint')}
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => onWalkover(participant1Id)}
          className="btn btn-sm flex-1">
          {t('common.walkover')}: {participant1Name}
        </button>
        <button
          onClick={() => onWalkover(participant2Id)}
          className="btn btn-sm flex-1">
          {t('common.walkover')}: {participant2Name}
        </button>
      </div>
    </div>
  );
};
