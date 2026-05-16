export type UserRole = 'founder' | 'investor' | 'talent' | 'mentor';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  bio?: string;
  skills: string[];
  interests: string[];
  region?: string;
  country?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  expertise?: string[];
  experienceYears?: number;
  mentorshipFocus?: string;
  investedPortfolios?: string[]; // Names/IDs of previous startups invested in
  investmentThesis?: string;
  isVerified: boolean;
  createdAt: string;
}

export interface Startup {
  id: string;
  founderId: string;
  name: string;
  description: string;
  industry: string;
  stage: 'ideation' | 'mvp' | 'early-traction' | 'scaling';
  location: string;
  metrics?: {
    traction?: string;
    revenue?: string;
    teamSize?: number;
  };
  isVerified: boolean;
  verificationDetails?: string;
  createdAt?: string;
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
  region?: string;
  lastInteractionAt: string;
  createdAt: string;
}

export interface LinkageEvent {
  id: string;
  linkageId: string;
  eventType: string;
  description: string;
  qualityScore: number;
  timestamp: string;
}

export interface Job {
  id: string;
  startupId: string;
  startupName: string;
  title: string;
  description: string;
  type: 'full-time' | 'part-time' | 'contract';
  location: string;
  salaryRange?: string;
  skills: string[];
  status: 'open' | 'closed';
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  talentId: string;
  talentName: string;
  status: 'pending' | 'reviewing' | 'accepted' | 'rejected';
  aiScreeningSummary?: string;
  aiScreeningScore?: number;
  createdAt: string;
}

export interface Perk {
  id: string;
  title: string;
  provider: string;
  description: string;
  category: 'cloud' | 'marketing' | 'legal' | 'workspace' | 'other';
  value: string;
  link: string;
  allowedRoles: UserRole[];
}

export interface InvestorRecord {
  id: string;
  investorId: string;
  startupId: string;
  startupName: string;
  investmentDate: string;
  amount?: string;
  equity?: string;
  status: 'active' | 'exited' | 'written-off';
}
