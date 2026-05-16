import { collection, addDoc, setDoc, doc } from 'firebase/firestore';
import { db } from './firebase';
import { UserProfile } from '../types';

const MENTORS: Partial<UserProfile>[] = [
  {
    uid: 'mentor_1',
    name: 'Dr. Sarah Chen',
    email: 'sarah.chen@example.com',
    role: 'mentor',
    bio: 'Former VP Engineering at a Decacorn with deep experience in AI/ML infrastructure. Expert in scaling technical teams.',
    skills: ['Scalability', 'Leadership', 'Architecture'],
    expertise: ['Cloud Infrastructure', 'Team Scaling', 'Engineering Management'],
    experienceYears: 18,
    mentorshipFocus: 'Helping engineering leaders scale from seed to Series C.',
    region: 'asia',
    isVerified: true,
    createdAt: new Date().toISOString()
  },
  {
    uid: 'investor_seed_1',
    name: 'Vantage Point Ventures',
    email: 'contact@vpv.com',
    role: 'investor',
    bio: 'Specialized in deep tech and fintech infrastructure in South East Asia.',
    skills: ['Fintech', 'SaaS', 'Infrastructure'],
    investedPortfolios: ['QuantumLedger', 'X-Secure', 'PayNode'],
    investmentThesis: 'Aggressive growth in B2B infra and specialized AI nodes.',
    region: 'asia',
    isVerified: true,
    createdAt: new Date().toISOString()
  },
  {
    uid: 'investor_seed_2',
    name: 'Global Node Capital',
    email: 'hello@gnc.com',
    role: 'investor',
    bio: 'Multi-stage VC focused on sustainable growth and ecosystem longevity.',
    skills: ['Climate', 'Logistics', 'Health'],
    investedPortfolios: ['GreenAnchor', 'LogiLink', 'MedConnect'],
    investmentThesis: 'Impact-driven founders with high technical moats.',
    region: 'europe',
    isVerified: true,
    createdAt: new Date().toISOString()
  }
];

export async function seedMentors() {
  console.log("Seeding ecosystem data...");
  for (const mentor of MENTORS) {
    try {
      await setDoc(doc(db, 'users', mentor.uid!), mentor);
      console.log(`Seeded: ${mentor.name}`);
    } catch (err) {
      console.error(`Error seeding ${mentor.name}:`, err);
    }
  }
  return true;
}
