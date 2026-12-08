import type { Tournament, Participant, Match } from '@/types';

export const generateId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const createTournament = (
  data: Omit<Tournament, 'id' | 'createdAt' | 'updatedAt'>
): Tournament => ({
  ...data,
  id: generateId(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

export const createParticipant = (
  data: Omit<Participant, 'id'>
): Participant => ({
  ...data,
  id: generateId(),
});

export const createMatch = (data: Omit<Match, 'id'>): Match => ({
  ...data,
  id: generateId(),
});
