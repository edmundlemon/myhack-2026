export type UserRole = 'founder' | 'investor' | 'talent' | 'mentor' | 'incubator';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  bio?: string;
  skills: string[];
  interests: string[];
  isVerified: boolean;
  createdAt: string;
  githubUrl?: string;
  linkedinUrl?: string;
  resumeSummary?: string; // AI Generated
  specialties?: string[]; // For Mentors
}

export interface Startup {
  id: string;
  founderId: string;
  name: string;
  description: string;
  industry: string;
  stage: 'ideation' | 'mvp' | 'early-traction' | 'scaling';
  location: string;
  isVerified: boolean;
  verificationDetails?: string;
  createdAt: string;
  members: string[]; // UIDs of team members
  burnRateSummary?: string; // AI Generated
}

export interface FundingRound {
  id: string;
  startupId: string;
  amount: number;
  date: string;
  type: 'seed' | 'series-a' | 'series-b' | 'grant' | 'angel';
  investors: string[]; // Names or UIDs
}

export interface Expense {
  id: string;
  startupId: string;
  amount: number;
  category: 'talent' | 'infrastructure' | 'marketing' | 'operations' | 'legal';
  description: string;
  date: string;
}

export interface MentorshipSession {
  id: string;
  linkageId: string;
  mentorId: string;
  attendeeId: string; // Could be founder or delegated member
  date: string;
  duration: number; // in minutes
  topics: string[];
  notes: string;
  milestonesReached: string[];
}

export interface Programme {
  id: string;
  name: string;
  description: string;
  objective: string;
  rules: {
    allowedRoles: UserRole[];
    autoVerification: boolean;
    matchingCriteria: string[];
  };
  capacity: number;
  status: 'active' | 'archived' | 'draft';
  createdAt: string;
}

export interface Linkage {
  id: string;
  programmeId?: string; // Optional: can be a standalone linkage or part of a programme
  senderId: string;
  receiverId: string;
  type: 'mentor-mentee' | 'investor-founder' | 'talent-startup' | 'peer';
  status: 'pending' | 'active' | 'completed' | 'dormant';
  stage: 'discovery' | 'engagement' | 'value-realization' | 'conclusion';
  matchReasoning?: string;
  engagementScore: number; // 0-100
  outcomes: string[];
  lastInteractionAt: string;
  createdAt: string;
}
