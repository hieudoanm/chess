'use client';

import type { FC } from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useData } from '@/providers/DataProvider';
import { FormatSelector } from './FormatSelector';
import { TiebreakerList } from './TiebreakerList';
import { getTemplates, saveTemplate, deleteTemplate } from '@/lib/templates';
import { DEFAULT_TIEBREAKERS } from '@/lib/match-rules';
import { useI18n, type I18nKey } from '@/lib/i18n';
import type {
  BestOf,
  MatchScoringRule,
  Tiebreaker,
  TournamentFormat,
  TournamentTemplate,
} from '@/types';

const maxParticipantOptions = [4, 8, 16, 32, 64];
const bestOfOptions: BestOf[] = [1, 3, 5];
const scoringRuleKeys: Record<MatchScoringRule, I18nKey> = {
  standard: 'score.standard',
  sets: 'score.sets',
};

const scoringRuleOptions: MatchScoringRule[] = ['standard', 'sets'];

export const CreatePage: FC = () => {
  const { t } = useI18n();
  const router = useRouter();
  const { createTournament } = useData();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [format, setFormat] = useState<TournamentFormat>('single-elimination');
  const [maxParticipants, setMaxParticipants] = useState(16);
  const [startDate, setStartDate] = useState('');
  const [bestOf, setBestOf] = useState<BestOf>(1);
  const [scoringRule, setScoringRule] = useState<MatchScoringRule>('standard');
  const [thirdPlacePlayoff, setThirdPlacePlayoff] = useState(false);
  const [tiebreakers, setTiebreakers] =
    useState<Tiebreaker[]>(DEFAULT_TIEBREAKERS);
  const [submitting, setSubmitting] = useState(false);
  const [templates, setTemplates] = useState<TournamentTemplate[]>([]);

  const reloadTemplates = useCallback(() => {
    setTemplates(getTemplates());
  }, []);

  useEffect(() => {
    reloadTemplates();
  }, [reloadTemplates]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    await createTournament({
      name: name.trim(),
      description: description.trim(),
      format,
      status: 'draft',
      maxParticipants,
      startDate: startDate ? new Date(startDate).getTime() : undefined,
      bestOf,
      scoringRule,
      thirdPlacePlayoff,
      tiebreakers,
    });
    router.push('/');
  };

  const handleSaveTemplate = () => {
    if (!name.trim()) return;
    saveTemplate({
      name: name.trim(),
      description: description.trim(),
      format,
      maxParticipants,
      bestOf,
      scoringRule,
      thirdPlacePlayoff,
      tiebreakers,
    });
    reloadTemplates();
  };

  const handleUseTemplate = (template: TournamentTemplate) => {
    setName(template.name);
    setDescription(template.description);
    setFormat(template.format);
    setMaxParticipants(template.maxParticipants);
    setBestOf(template.bestOf ?? 1);
    setScoringRule(template.scoringRule ?? 'standard');
    setThirdPlacePlayoff(template.thirdPlacePlayoff ?? false);
    setTiebreakers(template.tiebreakers ?? DEFAULT_TIEBREAKERS);
  };

  const handleDeleteTemplate = (id: string) => {
    deleteTemplate(id);
    reloadTemplates();
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <fieldset className="border-base-content/20 rounded-xl border p-4">
            <legend className="px-2 text-sm font-medium">
              {t('create.basicInfo')}
            </legend>
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium">
                  {t('common.name')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('create.name')}
                  className="input input-bordered w-full"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">
                  {t('tournament.description')}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('create.optionalDesc')}
                  className="textarea textarea-bordered w-full"
                  rows={3}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="border-base-content/20 rounded-xl border p-4">
            <legend className="px-2 text-sm font-medium">
              {t('create.format')}
            </legend>
            <FormatSelector value={format} onChange={setFormat} />
          </fieldset>

          <fieldset className="border-base-content/20 rounded-xl border p-4">
            <legend className="px-2 text-sm font-medium">
              {t('create.participants')}
            </legend>
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium">
                  {t('create.maxParticipants')}
                </label>
                <div className="mt-2 flex gap-2">
                  {maxParticipantOptions.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMaxParticipants(n)}
                      className={`btn btn-sm rounded-full ${
                        maxParticipants === n ? 'btn-primary' : 'btn-ghost'
                      }`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">
                  {t('create.startDate')}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input input-bordered w-full"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="border-base-content/20 rounded-xl border p-4">
            <legend className="px-2 text-sm font-medium">
              {t('create.matchRules')}
            </legend>
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-medium">
                  {t('create.bestOf')}
                </label>
                <div className="mt-2 flex gap-2">
                  {bestOfOptions.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setBestOf(n)}
                      className={`btn btn-sm rounded-full ${
                        bestOf === n ? 'btn-primary' : 'btn-ghost'
                      }`}>
                      {n === 1
                        ? t('create.singleMatch')
                        : `${t('create.bestOf')} ${n}`}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">
                  {t('tournament.scoring')}
                </label>
                <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                  {scoringRuleOptions.map((rule) => (
                    <label
                      key={rule}
                      className={`border-base-content/20 flex cursor-pointer flex-col rounded-lg border p-2 transition-colors ${
                        scoringRule === rule
                          ? 'bg-primary/10 border-primary'
                          : 'hover:bg-base-200'
                      }`}>
                      <input
                        type="radio"
                        name="scoringRule"
                        value={rule}
                        checked={scoringRule === rule}
                        onChange={() => setScoringRule(rule)}
                        className="hidden"
                      />
                      <span className="text-sm">
                        {t(scoringRuleKeys[rule])}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              {format === 'single-elimination' && (
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={thirdPlacePlayoff}
                    onChange={(e) => setThirdPlacePlayoff(e.target.checked)}
                    className="checkbox checkbox-sm"
                  />
                  <span className="text-sm">{t('create.thirdPlaceDesc')}</span>
                </label>
              )}
              <div>
                <label className="text-sm font-medium">
                  {t('create.tiebreakersPriority')}
                </label>
                <div className="mt-2">
                  <TiebreakerList
                    value={tiebreakers}
                    onChange={setTiebreakers}
                  />
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset className="border-base-content/20 rounded-xl border p-4">
            <legend className="px-2 text-sm font-medium">
              {t('create.templates')}
            </legend>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="btn btn-neutral btn-sm w-fit"
                disabled={!name.trim()}>
                {t('create.saveTemplate')}
              </button>

              {templates.length > 0 && (
                <div className="flex flex-col gap-2">
                  {templates.map((template) => (
                    <div
                      key={template.id}
                      className="border-base-content/10 flex items-center justify-between gap-2 rounded-xl border px-3 py-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {template.name}
                        </div>
                        <div className="text-base-content/50 truncate text-xs">
                          {template.format} · max {template.maxParticipants}
                        </div>
                      </div>
                      <div className="flex flex-shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => handleUseTemplate(template)}
                          className="btn btn-neutral btn-xs">
                          {t('create.use')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(template.id)}
                          className="btn btn-error btn-soft btn-xs">
                          {t('common.delete')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </fieldset>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="btn btn-neutral flex-1"
              disabled={submitting}>
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={submitting || !name.trim()}>
              {submitting ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                t('create.submit')
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
