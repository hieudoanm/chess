import type { FC } from 'react';
import Link from 'next/link';
import { useI18n, type I18nKey } from '@/lib/i18n';
import type { Match, MatchStatus } from '@/types';

const statusBadge: Record<MatchStatus, string> = {
  scheduled: 'badge-neutral',
  'in-progress': 'badge-warning',
  completed: 'badge-success',
  postponed: 'badge-info',
  walkover: 'badge-error',
};

const mStatusKey: Record<MatchStatus, I18nKey> = {
  scheduled: 'status.scheduled',
  'in-progress': 'status.in-progress',
  completed: 'status.completed',
  postponed: 'status.postponed',
  walkover: 'status.completed',
};

interface MatchRowProps {
  match: Match;
  getName: (id: string | null) => string;
  href?: string;
}

export const MatchRow: FC<MatchRowProps> = ({ match: m, getName, href }) => {
  const { t } = useI18n();
  const score = `${m.participant1Score ?? '-'} : ${m.participant2Score ?? '-'}`;

  const content = (
    <div className="border-base-content/10 bg-base-200 hover:bg-base-300 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl border px-4 py-2.5 transition-colors">
      <span
        className={`truncate text-sm ${
          m.winnerId !== null && m.winnerId === m.participant1Id
            ? 'text-primary font-bold'
            : 'font-medium'
        }`}>
        {getName(m.participant1Id)}
      </span>
      <span className="text-base-content/60 w-20 text-center font-mono text-sm whitespace-nowrap">
        {score}
      </span>
      <span
        className={`truncate text-sm ${
          m.winnerId !== null && m.winnerId === m.participant2Id
            ? 'text-primary font-bold'
            : 'font-medium'
        }`}>
        {getName(m.participant2Id)}
      </span>
      <span className={`badge badge-sm ${statusBadge[m.status]}`}>
        {m.status === 'walkover' ? 'W/O' : t(mStatusKey[m.status])}
      </span>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {content}
      </Link>
    );
  }
  return content;
};
