import type { FC } from 'react';
import { useData } from '@/providers/DataProvider';
import { useI18n } from '@/lib/i18n';
import { MatchCard } from './MatchCard';
import { MatchRow } from './MatchRow';

interface BracketViewProps {
  matches: ReturnType<typeof useData>['matches'];
  participants: ReturnType<typeof useData>['participants'];
  format: string;
}

const roundLabel = (
  round: number,
  last: number,
  total: number,
  t: ReturnType<typeof useI18n>['t'],
  elimination = true
): string => {
  if (elimination && total > 1 && round === last) return t('bracket.final');
  if (elimination && total > 2 && round === last - 1)
    return t('bracket.semiFinal');
  return `${t('common.round')} ${round}`;
};

export const BracketView: FC<BracketViewProps> = ({
  matches,
  participants,
  format,
}) => {
  const { t } = useI18n();
  const getName = (id: string | null) =>
    id
      ? (participants.find((p) => p.id === id)?.name ?? t('common.tbd'))
      : t('common.bye');

  if (
    format === 'round-robin' ||
    format === 'swiss' ||
    format === 'double-round-robin'
  ) {
    return <RoundRobinBracket matches={matches} getName={getName} t={t} />;
  }

  if (format === 'double-elimination') {
    return (
      <DoubleEliminationBracket matches={matches} getName={getName} t={t} />
    );
  }

  return <EliminationBracket matches={matches} getName={getName} t={t} />;
};

const RoundHeader: FC<{ children: string }> = ({ children }) => (
  <h3 className="text-base-content/60 mb-2 text-center text-xs font-semibold tracking-wide uppercase">
    {children}
  </h3>
);

const EliminationBracket: FC<{
  matches: ReturnType<typeof useData>['matches'];
  getName: (id: string | null) => string;
  t: ReturnType<typeof useI18n>['t'];
}> = ({ matches, getName, t }) => {
  const rounds = Array.from(new Set(matches.map((m) => m.round))).sort(
    (a, b) => a - b
  );

  return (
    <div className="flex gap-6 overflow-x-auto pb-4">
      {rounds.map((round) => (
        <div key={round} className="flex w-56 flex-shrink-0 flex-col">
          <RoundHeader>
            {roundLabel(round, rounds[rounds.length - 1], rounds.length, t)}
          </RoundHeader>
          <div className="flex flex-1 flex-col justify-around gap-3">
            {matches
              .filter((m) => m.round === round)
              .map((m) => (
                <MatchCard key={m.id} match={m} getName={getName} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
};

const RoundRobinBracket: FC<{
  matches: ReturnType<typeof useData>['matches'];
  getName: (id: string | null) => string;
  t: ReturnType<typeof useI18n>['t'];
}> = ({ matches, getName, t }) => {
  const rounds = Array.from(new Set(matches.map((m) => m.round))).sort(
    (a, b) => a - b
  );

  return (
    <div className="flex flex-col gap-5">
      {rounds.map((round) => (
        <div key={round}>
          <RoundHeader>
            {roundLabel(
              round,
              rounds[rounds.length - 1],
              rounds.length,
              t,
              false
            )}
          </RoundHeader>
          <div className="flex flex-col gap-1.5">
            {matches
              .filter((m) => m.round === round)
              .map((m) => (
                <MatchRow
                  key={m.id}
                  match={m}
                  getName={getName}
                  href={`/match?id=${m.id}`}
                />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
};

const DoubleEliminationBracket: FC<{
  matches: ReturnType<typeof useData>['matches'];
  getName: (id: string | null) => string;
  t: ReturnType<typeof useI18n>['t'];
}> = ({ matches, getName, t }) => {
  const winners = matches.filter((m) => m.bracket === 'winners');
  const losers = matches.filter((m) => m.bracket === 'losers');
  const finals = matches.filter((m) => m.bracket === 'final');

  const renderBracket = (label: string, bracketMatches: typeof matches) => {
    const rounds = Array.from(new Set(bracketMatches.map((m) => m.round))).sort(
      (a, b) => a - b
    );

    return (
      <div className="flex flex-col gap-3">
        <h3 className="text-base-content/70 text-sm font-semibold">{label}</h3>
        <div className="flex gap-6 overflow-x-auto pb-4">
          {rounds.map((round) => (
            <div key={round} className="flex w-56 flex-shrink-0 flex-col">
              <RoundHeader>
                {roundLabel(round, rounds[rounds.length - 1], rounds.length, t)}
              </RoundHeader>
              <div className="flex flex-1 flex-col justify-around gap-3">
                {bracketMatches
                  .filter((m) => m.round === round)
                  .map((m) => (
                    <MatchCard key={m.id} match={m} getName={getName} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      {winners.length > 0 && renderBracket(t('bracket.winners'), winners)}
      {losers.length > 0 && renderBracket(t('bracket.losers'), losers)}
      {finals.length > 0 && renderBracket(t('bracket.grandFinal'), finals)}
    </div>
  );
};
