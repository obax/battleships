export type GameErrorCode =
  | 'not_your_turn'
  | 'wrong_phase'
  | 'already_shot'
  | 'out_of_bounds'
  | 'overlap'
  | 'fleet_mismatch'
  | 'already_placed'
  | 'invalid_target'
  | 'game_full'
  | 'not_host'
  | 'not_ready'
  | 'not_idle'
  | 'cannot_back'

export class GameError extends Error {
  constructor(
    readonly code: GameErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'GameError'
  }
}
