export type InningsSummary = {
  loopNo: number; // which run of the demo match
  innings: number;
  team: string; // the side that batted
  score: string;
  result: string; // the target set, or who won
  highlights: string[];
};
