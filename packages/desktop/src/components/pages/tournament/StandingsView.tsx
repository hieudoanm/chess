import type { FC } from 'react';
import { useData } from '@/providers/DataProvider';
import { useI18n } from '@/lib/i18n';
import type { Standing } from '@/types';

interface StandingsViewProps {
  standings: Standing[];
  participants: ReturnType<typeof useData>['participants'];
}

const positionIcon = (pos: number): string => {
  if (pos === 1) return '🥇';
  if (pos === 2) return '🥈';
  if (pos === 3) return '🥉';
  return `#${pos}`;
};

const rowClass = (pos: number): string => {
  if (pos === 1) return 'bg-warning/10';
  if (pos === 2) return 'bg-base-content/5';
  if (pos === 3) return 'bg-orange-500/10';
  return '';
};

const fmt = (v: number | undefined): string =>
  v === undefined ? '—' : v.toFixed(1);

export const StandingsView: FC<StandingsViewProps> = ({
  standings,
  participants,
}) => {
  const { t } = useI18n();
  const getParticipant = (id: string) => participants.find((p) => p.id === id);
  const showTiebreaks = standings.some((s) => s.buchholz !== undefined);

  if (standings.length === 0) {
    return (
      <div className="text-base-content/50 py-12 text-center text-sm">
        {t('standings.empty')}
      </div>
    );
  }

  return (
    <div className="border-base-content/10 bg-base-200 overflow-x-auto rounded-2xl border">
      <table className="table-sm table w-full">
        <thead>
          <tr>
            <th className="w-14 text-center">#</th>
            <th>{t('common.participant')}</th>
            <th className="w-10 text-center">{t('common.played')}</th>
            <th className="w-10 text-center">{t('common.won')}</th>
            <th className="w-10 text-center">{t('common.drawn')}</th>
            <th className="w-10 text-center">{t('common.lost')}</th>
            <th className="w-14 text-center">{t('common.points')}</th>
            {showTiebreaks && (
              <>
                <th className="w-16 text-center">{t('standings.buchholz')}</th>
                <th className="w-14 text-center">{t('standings.sb')}</th>
                <th className="w-14 text-center">{t('standings.avg')}</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {standings.map((s) => {
            const p = getParticipant(s.participantId);
            return (
              <tr key={s.participantId} className={rowClass(s.position)}>
                <td className="text-center">{positionIcon(s.position)}</td>
                <td>
                  <span className="font-medium">
                    {p?.name ?? t('common.tbd')}
                  </span>
                  {p?.title && (
                    <span className="badge badge-xs badge-ghost ml-2">
                      {p.title}
                    </span>
                  )}
                </td>
                <td className="text-center font-mono">{s.played}</td>
                <td className="text-center font-mono">{s.won}</td>
                <td className="text-center font-mono">{s.drawn}</td>
                <td className="text-center font-mono">{s.lost}</td>
                <td className="text-center font-mono font-bold">{s.points}</td>
                {showTiebreaks && (
                  <>
                    <td className="text-base-content/60 text-center font-mono text-xs">
                      {fmt(s.buchholz)}
                    </td>
                    <td className="text-base-content/60 text-center font-mono text-xs">
                      {fmt(s.sonnebornBerger)}
                    </td>
                    <td className="text-base-content/60 text-center font-mono text-xs">
                      {fmt(s.averageScore)}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
