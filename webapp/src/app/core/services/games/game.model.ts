export interface IGameModel {
  id: string,
  creator: string,
  creator_card: string | undefined | null,
  opponent: string | undefined | null,
  opponent_card: string | undefined | null,
  winner: string | undefined | null,
  created_at: string,
  finished_at: string | undefined | null,
}
