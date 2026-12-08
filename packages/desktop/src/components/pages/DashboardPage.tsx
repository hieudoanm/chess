'use client';

import { useData } from '@/providers/DataProvider';
import type { TournamentStatus } from '@/types';
import { useState } from 'react';
import { FiGrid, FiList } from 'react-icons/fi';
import { SearchBar } from '@/components/molecules/SearchBar';
import { StatusFilter } from '@/components/molecules/StatusFilter';
import {
  TournamentList,
  type TournamentView,
} from '@/components/molecules/TournamentList';
import type { FC } from 'react';
import { useI18n } from '@/lib/i18n';

export const DashboardPage: FC = () => {
  const { t } = useI18n();
  const { tournaments, participants, loading } = useData();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TournamentStatus | 'all'>('all');
  const [view, setView] = useState<TournamentView>('grid');

  const filtered = tournaments.filter((t) => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || t.status === filter;
    return matchesSearch && matchesFilter;
  });

  const participantCounts = Object.fromEntries(
    tournaments.map((t) => [
      t.id,
      participants.filter((p) => p.tournamentId === t.id).length,
    ])
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex-1">
            <SearchBar value={search} onChange={setSearch} />
          </div>
          <div className="join join-horizontal">
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`btn btn-sm join-item ${
                view === 'grid' ? 'btn-active' : ''
              }`}
              aria-label={t('dashboard.viewGrid')}>
              <FiGrid />
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={`btn btn-sm join-item ${
                view === 'list' ? 'btn-active' : ''
              }`}
              aria-label={t('dashboard.viewList')}>
              <FiList />
            </button>
          </div>
        </div>
        <StatusFilter value={filter} onChange={setFilter} />
        <TournamentList
          loading={loading}
          tournaments={filtered}
          participantCounts={participantCounts}
          view={view}
        />
      </main>
    </div>
  );
};
