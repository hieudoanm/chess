import type { FC } from 'react';
import type { Match } from '@/types';
import { formatMatchScore } from '@/lib/match-rules';
import { useI18n } from '@/lib/i18n';

interface MatchCardProps {
  match: Match;
  getName: (id: string | null) => string;
}

const playerRow = (name: string, isWinner: boolean): string =>
  `flex items-center justify-between rounded-lg px-3 py-1.5 text-sm ${
    isWinner ? 'bg-primary/15 text-primary font-bold' : ''
  }`;

export const MatchCard: FC<MatchCardProps> = ({ match: m, getName }) => {
  const { t } = useI18n();
  const display = formatMatchScore(m);
  const p1Wins = m.winnerId !== null && m.winnerId === m.participant1Id;
  const p2Wins = m.winnerId !== null && m.winnerId === m.participant2Id;

  return (
    <div className="border-base-content/10 bg-base-200 w-full overflow-hidden rounded-xl border">
      <div className={playerRow(getName(m.participant1Id), p1Wins)}>
        <span className="truncate">{getName(m.participant1Id)}</span>
      </div>
      <div className="border-base-content/10 flex items-center justify-center gap-2 border-y px-3 py-1.5">
        <span className="font-mono text-sm font-semibold whitespace-nowrap">
          {display.main}
        </span>
        {m.isThirdPlaceMatch && (
          <span className="badge badge-xs badge-neutral">
            {t('tournament.thirdPlace')}
          </span>
        )}
      </div>
      <div className={playerRow(getName(m.participant2Id), p2Wins)}>
        <span className="truncate">{getName(m.participant2Id)}</span>
      </div>
      {display.detail && (
        <div className="text-base-content/50 px-3 pb-1.5 text-center font-mono text-xs">
          {display.detail}
        </div>
      )}
    </div>
  );
};
