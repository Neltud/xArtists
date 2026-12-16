export interface ResearchStage {
  stage: string; capitalFinal: number; returnPct: number; trades: number;
  wins: number; fees: number; funding: number; drawdown: number
}
export interface ResearchReport {
  barCount: number; fundingCount: number; firstMs: number; lastMs: number; splitMs: number;
  results: { mode: string; stages: ResearchStage[] }[]
}
export function parseResearchReport(text: string): ResearchReport
