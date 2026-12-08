import type {
  Tournament,
  Participant,
  Match,
  Group,
  StandingSnapshot,
} from '@/types';

const DB_NAME = 'open-swiss-manager';
const DB_VERSION = 1;

const STORES = {
  tournaments: 'tournaments',
  participants: 'participants',
  matches: 'matches',
  groups: 'groups',
  snapshots: 'snapshots',
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

interface Backend {
  all<T>(store: StoreName): Promise<T[]>;
  byId<T>(store: StoreName, id: string): Promise<T | undefined>;
  byIndex<T>(store: StoreName, index: string, value: string): Promise<T[]>;
  create<T extends { id: string }>(store: StoreName, data: T): Promise<T>;
  createBatch<T extends { id: string }>(
    store: StoreName,
    items: T[]
  ): Promise<T[]>;
  update<T extends { id: string }>(store: StoreName, data: T): Promise<T>;
  remove(store: StoreName, id: string): Promise<void>;
  clear(store: StoreName): Promise<void>;
}

const tournamentIdOf = (data: unknown): string =>
  ((data as { tournamentId?: string }).tournamentId ?? '') as string;

// --- SQLite backend (Tauri runtime via tauri-plugin-sql) --------------------

const sqlBackend = async (): Promise<Backend> => {
  const { default: Database } = await import('@tauri-apps/plugin-sql');
  const db = await Database.load('sqlite:open-swiss-manager.db');
  await db.execute(
    'CREATE TABLE IF NOT EXISTS docs (' +
      "store TEXT NOT NULL, id TEXT NOT NULL, tournament_id TEXT NOT NULL DEFAULT '', " +
      'data TEXT NOT NULL, PRIMARY KEY (store, id))'
  );
  await db.execute(
    'CREATE INDEX IF NOT EXISTS idx_docs_tournament ON docs (store, tournament_id)'
  );

  const rows = async <T>(sql: string, args: unknown[] = []): Promise<T[]> => {
    const result = await db.select<{ data: string }[]>(sql, args);
    return result.map((r) => JSON.parse(r.data) as T);
  };

  return {
    all: <T>(store: StoreName) =>
      rows<T>('SELECT data FROM docs WHERE store = $1', [store]),
    byId: async <T>(store: StoreName, id: string) =>
      (
        await rows<T>('SELECT data FROM docs WHERE store = $1 AND id = $2', [
          store,
          id,
        ])
      )[0],
    byIndex: <T>(store: StoreName, _index: string, value: string) =>
      rows<T>('SELECT data FROM docs WHERE store = $1 AND tournament_id = $2', [
        store,
        value,
      ]),
    create: async <T extends { id: string }>(store: StoreName, data: T) => {
      await db.execute(
        'INSERT INTO docs (store, id, tournament_id, data) VALUES ($1, $2, $3, $4)',
        [store, data.id, tournamentIdOf(data), JSON.stringify(data)]
      );
      return data;
    },
    createBatch: async <T extends { id: string }>(
      store: StoreName,
      items: T[]
    ) => {
      for (const item of items) {
        await db.execute(
          'INSERT INTO docs (store, id, tournament_id, data) VALUES ($1, $2, $3, $4)',
          [store, item.id, tournamentIdOf(item), JSON.stringify(item)]
        );
      }
      return items;
    },
    update: async <T extends { id: string }>(store: StoreName, data: T) => {
      await db.execute(
        'INSERT OR REPLACE INTO docs (store, id, tournament_id, data) VALUES ($1, $2, $3, $4)',
        [store, data.id, tournamentIdOf(data), JSON.stringify(data)]
      );
      return data;
    },
    remove: async (store: StoreName, id: string) => {
      await db.execute('DELETE FROM docs WHERE store = $1 AND id = $2', [
        store,
        id,
      ]);
    },
    clear: async (store: StoreName) => {
      await db.execute('DELETE FROM docs WHERE store = $1', [store]);
    },
  };
};

// --- IndexedDB backend (browser dev fallback) -------------------------------

let dbInstance: IDBDatabase | null = null;
let dbPromise: Promise<IDBDatabase> | null = null;

const openDB = (): Promise<IDBDatabase> => {
  if (dbInstance) return Promise.resolve(dbInstance);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORES.tournaments)) {
        const store = db.createObjectStore(STORES.tournaments, {
          keyPath: 'id',
        });
        store.createIndex('status', 'status', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.participants)) {
        const store = db.createObjectStore(STORES.participants, {
          keyPath: 'id',
        });
        store.createIndex('tournamentId', 'tournamentId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.matches)) {
        const store = db.createObjectStore(STORES.matches, { keyPath: 'id' });
        store.createIndex('tournamentId', 'tournamentId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.groups)) {
        const store = db.createObjectStore(STORES.groups, { keyPath: 'id' });
        store.createIndex('tournamentId', 'tournamentId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.snapshots)) {
        const store = db.createObjectStore(STORES.snapshots, { keyPath: 'id' });
        store.createIndex('tournamentId', 'tournamentId', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      dbInstance = db;
      resolve(db);
    };

    request.onerror = (event) => {
      dbPromise = null;
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbPromise;
};

const idbBackend = async (): Promise<Backend> => {
  const request_ = <T>(
    storeName: StoreName,
    mode: IDBTransactionMode,
    fn: (store: IDBObjectStore) => IDBRequest<T>
  ): Promise<T> =>
    openDB().then(
      (db) =>
        new Promise<T>((resolve, reject) => {
          const tx = db.transaction(storeName, mode);
          const request = fn(tx.objectStore(storeName));
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        })
    );

  return {
    all: <T>(store: StoreName) =>
      request_<T[]>(store, 'readonly', (s) => s.getAll()) as Promise<T[]>,
    byId: <T>(store: StoreName, id: string) =>
      request_<T | undefined>(store, 'readonly', (s) => s.get(id)),
    byIndex: <T>(store: StoreName, index: string, value: string) =>
      request_<T[]>(store, 'readonly', (s) =>
        s.index(index).getAll(value)
      ) as Promise<T[]>,
    create: async <T extends { id: string }>(store: StoreName, data: T) => {
      await request_<IDBValidKey>(store, 'readwrite', (s) => s.add(data));
      return data;
    },
    createBatch: async <T extends { id: string }>(
      store: StoreName,
      items: T[]
    ) => {
      await openDB().then(
        (db) =>
          new Promise<void>((resolve, reject) => {
            const tx = db.transaction(store, 'readwrite');
            const objectStore = tx.objectStore(store);
            for (const item of items) {
              objectStore.add(item);
            }
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          })
      );
      return items;
    },
    update: async <T extends { id: string }>(store: StoreName, data: T) => {
      await request_<IDBValidKey>(store, 'readwrite', (s) => s.put(data));
      return data;
    },
    remove: async (store: StoreName, id: string) => {
      await request_<undefined>(store, 'readwrite', (s) => s.delete(id));
    },
    clear: async (store: StoreName) => {
      await request_<undefined>(store, 'readwrite', (s) => s.clear());
    },
  };
};

// --- Backend selection ------------------------------------------------------

const isTauri =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

let backendPromise: Promise<Backend> | null = null;
const backend = (): Promise<Backend> => {
  backendPromise ??= (isTauri ? sqlBackend() : idbBackend()).catch((e) => {
    backendPromise = null;
    throw e;
  });
  return backendPromise;
};

export const db = {
  getAllTournaments: () =>
    backend().then((b) => b.all<Tournament>(STORES.tournaments)),
  getTournament: (id: string) =>
    backend().then((b) => b.byId<Tournament>(STORES.tournaments, id)),
  createTournament: (data: Tournament) =>
    backend().then((b) => b.create(STORES.tournaments, data)),
  updateTournament: (data: Tournament) =>
    backend().then((b) => b.update(STORES.tournaments, data)),
  deleteTournament: (id: string) =>
    backend().then((b) => b.remove(STORES.tournaments, id)),

  getParticipants: (tournamentId: string) =>
    backend().then((b) =>
      b.byIndex<Participant>(STORES.participants, 'tournamentId', tournamentId)
    ),
  createParticipant: (data: Participant) =>
    backend().then((b) => b.create(STORES.participants, data)),
  createParticipants: (items: Participant[]) =>
    backend().then((b) => b.createBatch(STORES.participants, items)),
  updateParticipant: (data: Participant) =>
    backend().then((b) => b.update(STORES.participants, data)),
  deleteParticipant: (id: string) =>
    backend().then((b) => b.remove(STORES.participants, id)),

  getMatches: (tournamentId: string) =>
    backend().then((b) =>
      b.byIndex<Match>(STORES.matches, 'tournamentId', tournamentId)
    ),
  createMatch: (data: Match) =>
    backend().then((b) => b.create(STORES.matches, data)),
  createMatches: (items: Match[]) =>
    backend().then((b) => b.createBatch(STORES.matches, items)),
  updateMatch: (data: Match) =>
    backend().then((b) => b.update(STORES.matches, data)),
  deleteMatch: (id: string) =>
    backend().then((b) => b.remove(STORES.matches, id)),

  getGroups: (tournamentId: string) =>
    backend().then((b) =>
      b.byIndex<Group>(STORES.groups, 'tournamentId', tournamentId)
    ),
  createGroup: (data: Group) =>
    backend().then((b) => b.create(STORES.groups, data)),
  updateGroup: (data: Group) =>
    backend().then((b) => b.update(STORES.groups, data)),
  deleteGroup: (id: string) =>
    backend().then((b) => b.remove(STORES.groups, id)),

  getSnapshots: (tournamentId: string) =>
    backend().then((b) =>
      b.byIndex<StandingSnapshot>(
        STORES.snapshots,
        'tournamentId',
        tournamentId
      )
    ),
  createSnapshot: (data: StandingSnapshot) =>
    backend().then((b) => b.create(STORES.snapshots, data)),
  deleteSnapshot: (id: string) =>
    backend().then((b) => b.remove(STORES.snapshots, id)),
};

export const clearAll = async (): Promise<void> => {
  const b = await backend();
  await Promise.all(Object.values(STORES).map((s) => b.clear(s)));
};

export const exportAll = async (): Promise<{
  tournaments: Tournament[];
  participants: Participant[];
  matches: Match[];
  groups: Group[];
}> => {
  const b = await backend();
  const [tournaments, participants, matches, groups] = await Promise.all([
    b.all<Tournament>(STORES.tournaments),
    b.all<Participant>(STORES.participants),
    b.all<Match>(STORES.matches),
    b.all<Group>(STORES.groups),
  ]);
  return { tournaments, participants, matches, groups };
};

export const importAll = async (data: {
  tournaments: Tournament[];
  participants: Participant[];
  matches: Match[];
  groups: Group[];
}): Promise<void> => {
  await clearAll();
  const b = await backend();
  await Promise.all([
    b.createBatch(STORES.tournaments, data.tournaments),
    b.createBatch(STORES.participants, data.participants),
    b.createBatch(STORES.matches, data.matches),
    b.createBatch(STORES.groups, data.groups),
  ]);
};
