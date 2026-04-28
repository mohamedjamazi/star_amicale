export interface SurveyOptionItem {
  label: string;
  voteCount: number;
}

export interface SurveyItem {
  id: number;
  title: string;
  question: string;
  options: SurveyOptionItem[];
  startDate: string;
  endDate: string;
  active: boolean;
  totalVoteCount: number;
  eligible: boolean;
  hasVoted: boolean;
  canVote: boolean;
  selectedOption: string | null;
}

export interface SurveyVotePayload {
  selectedOption: string;
}

export interface SurveyCreatePayload {
  title: string;
  question: string;
  options: string[];
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface SurveyUpdatePayload {
  title: string;
  question: string;
  options: string[];
  startDate: string;
  endDate: string;
  active: boolean;
}
