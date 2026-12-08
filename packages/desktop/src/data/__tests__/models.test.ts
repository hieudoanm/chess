import {
  generateId,
  createTournament,
  createParticipant,
  createMatch,
} from '@/data/models';
import type { Match } from '@/types';

describe('generateId', () => {
  it('returns a timestamp-prefixed id', () => {
    expect(generateId()).toMatch(/^\d+-[a-z0-9]+$/);
  });
});

describe('createTournament', () => {
  it('adds id, createdAt, and updatedAt', () => {
    const tournament = createTournament({
      name: 'Cup',
      description: '',
      format: 'round-robin',
      status: 'draft',
      maxParticipants: 8,
    });
    expect(tournament).toMatchObject({
      name: 'Cup',
      format: 'round-robin',
      status: 'draft',
      maxParticipants: 8,
    });
    expect(tournament.id).toMatch(/^\d+-[a-z0-9]+$/);
    expect(tournament.createdAt).toEqual(expect.any(Number));
    expect(tournament.updatedAt).toEqual(expect.any(Number));
  });
});

describe('createParticipant', () => {
  it('adds an id', () => {
    const participant = createParticipant({
      tournamentId: 't1',
      name: 'Alice',
      seed: 1,
    });
    expect(participant).toMatchObject({
      tournamentId: 't1',
      name: 'Alice',
      seed: 1,
    });
    expect(participant.id).toMatch(/^\d+-[a-z0-9]+$/);
  });
});

describe('createMatch', () => {
  it('adds an id', () => {
    const match = createMatch({
      tournamentId: 't1',
      round: 1,
      participant1Id: 'a',
      participant2Id: 'b',
      participant1Score: null,
      participant2Score: null,
      winnerId: null,
      status: 'scheduled',
    });
    expect(match.tournamentId).toBe('t1');
    expect(match.id).toMatch(/^\d+-[a-z0-9]+$/);
  });
});
