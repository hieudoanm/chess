/* tslint:disable */
/* eslint-disable */

/**
 * Pair the next Swiss round.
 * Input: JSON array of TournamentPlayer { player, points, games }.
 * Output: JSON array of Pairing { round, white_id, black_id, bye }.
 */
export function pair_round_json(players_json: string, round: number): string;

/**
 * Resolve one slot to a player index (into the `players` array) or null
 * while its feeders are incomplete. `slot_json` is a Slot object as
 * produced by `schedule_json`; `format`/`players_json`/`opts_json` must
 * match the schedule the slot came from.
 */
export function resolve_slot_json(
  slot_json: string,
  format: string,
  players_json: string,
  opts_json: string
): string;

/**
 * Full round-robin schedule (circle method).
 * Output: JSON array of Pairing for rounds 1..=rounds.
 */
export function round_robin_json(players_json: string, rounds: number): string;

/**
 * Full planned schedule for any format.
 * `format`: swiss | round_robin | single_elimination | double_elimination |
 * group_stage | double_round_robin. `opts_json`: ScheduleOpts { rounds, groups,
 * third_place, legs, current_round }.
 * Output: Schedule { rounds: [{round, bracket?, pairs: [{white, black?,
 * bye, third_place?, group?}]}], groups: [{name, members}] } where slots
 * are {kind:"player",index} | {kind:"winner",round,index} |
 * {kind:"loser",round,index} | {kind:"group_top",group,rank}.
 */
export function schedule_json(
  format: string,
  players_json: string,
  opts_json: string
): string;

/**
 * Standings with Buchholz / Sonneborn-Berger / average / progress tiebreaks
 * plus played/won/drawn/lost. Output: JSON array of Standing sorted by rank.
 */
export function standings_json(players_json: string): string;

export type InitInput =
  RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly pair_round_json: (
    a: number,
    b: number,
    c: number
  ) => [number, number, number, number];
  readonly resolve_slot_json: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
    g: number,
    h: number
  ) => [number, number, number, number];
  readonly round_robin_json: (
    a: number,
    b: number,
    c: number
  ) => [number, number, number, number];
  readonly schedule_json: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number
  ) => [number, number, number, number];
  readonly standings_json: (
    a: number,
    b: number
  ) => [number, number, number, number];
  readonly __wbindgen_externrefs: WebAssembly.Table;
  readonly __wbindgen_malloc: (a: number, b: number) => number;
  readonly __wbindgen_realloc: (
    a: number,
    b: number,
    c: number,
    d: number
  ) => number;
  readonly __wbindgen_free: (a: number, b: number, c: number) => void;
  readonly __externref_table_dealloc: (a: number) => void;
  readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(
  module: { module: SyncInitInput } | SyncInitInput
): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init(
  module_or_path?:
    | { module_or_path: InitInput | Promise<InitInput> }
    | InitInput
    | Promise<InitInput>
): Promise<InitOutput>;
