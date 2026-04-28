export interface ElectionMemberItem {
  id: number;
  matricule: string;
  email: string;
  voteCount: number;
}

export interface ElectionItem {
  id: number;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  active: boolean;
  voteCount: number;
  eligible: boolean;
  hasVoted: boolean;
  canVote: boolean;
  members: ElectionMemberItem[];
}

export interface ElectionCreatePayload {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  active: boolean;
  memberIds: number[];
}

export interface ElectionUpdatePayload {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  active: boolean;
  memberIds: number[];
}
