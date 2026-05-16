import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, where, addDoc, serverTimestamp, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile } from '../types';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'motion/react';
import { Heart, X, Info, ShieldCheck, Zap } from 'lucide-react';

interface Props {
  profile: UserProfile;
}

export default function Discovery({ profile }: Props) {
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reasoning, setReasoning] = useState<string | null>(null);

  useEffect(() => {
    async function fetchCandidates() {
      // Find opposite roles
      let targetRoles: string[] = [];
      if (profile.role === 'investor') targetRoles = ['founder', 'incubator'];
      if (profile.role === 'founder') targetRoles = ['talent', 'investor', 'mentor'];
      if (profile.role === 'talent') targetRoles = ['founder'];
      if (profile.role === 'mentor') targetRoles = ['founder'];
      if (profile.role === 'incubator') targetRoles = ['founder', 'investor', 'talent', 'mentor'];

      try {
        const q = query(collection(db, 'users'), where('role', 'in', targetRoles));
        const querySnapshot = await getDocs(q);
        const docs = querySnapshot.docs
          .map(doc => doc.data() as UserProfile)
          .filter(u => u.uid !== profile.uid);
        
        // If founder, also fetch startups for matching context
        let myStartup: any = null;
        if (profile.role === 'founder') {
           const sQ = query(collection(db, 'startups'), where('founderId', '==', profile.uid), limit(1));
           const sSnap = await getDocs(sQ);
           if (!sSnap.empty) myStartup = sSnap.docs[0].data();
        }

        setCandidates(docs);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'users');
      } finally {
        setLoading(false);
      }
    }
    fetchCandidates();
  }, [profile]);

  const handleMatch = async (candidate: UserProfile, accepted: boolean) => {
    if (accepted) {
      try {
        // Advanced Match Logic for Mentors/Startups
        let apiPath = '/api/generate-linkage-proposal';
        let body: any = { partyA: profile, partyB: candidate, type: `${profile.role}-${candidate.role}` };

        if ((profile.role === 'founder' && candidate.role === 'mentor') || (profile.role === 'mentor' && candidate.role === 'founder')) {
           apiPath = '/api/match/mentor-startup';
           // Need to get startup data for founder
           const founderUid = profile.role === 'founder' ? profile.uid : candidate.uid;
           const sSnap = await getDocs(query(collection(db, 'startups'), where('founderId', '==', founderUid), limit(1)));
           if (!sSnap.empty) {
             const startupData = sSnap.docs[0].data();
             body = { startup: startupData, mentor: profile.role === 'mentor' ? profile : candidate };
           }
        }

        const res = await fetch(apiPath, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        
        let proposalData = {
          proposal: "Ecosystem linkage identified based on cross-sector synergy.",
          reasoning: "Alignment confirmed.",
          stages: ["Discovery", "Engagement", "Value Realization"],
          expectedScore: 75,
          score: 75,
          suggestedOutcomes: ["Knowledge Transfer"],
          suggestedTopics: ["Strategy"]
        };

        if (res.ok) {
          const data = await res.json();
          proposalData = { ...proposalData, ...data };
        }
        
        await addDoc(collection(db, 'linkages'), {
          senderId: profile.uid,
          receiverId: candidate.uid,
          status: 'pending',
          stage: 'discovery',
          type: `${profile.role}-${candidate.role}`,
          matchReasoning: proposalData.proposal || proposalData.reasoning,
          engagementScore: proposalData.expectedScore || proposalData.score,
          outcomes: proposalData.suggestedOutcomes || proposalData.suggestedTopics,
          lastInteractionAt: new Date().toISOString(),
          createdAt: new Date().toISOString()
        });
        // Notify the receiver via email about the new linkage request
        try {
          if (candidate.email) {
            await fetch('/api/send-email', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: candidate.email,
                subject: `New Linkage Request from ${profile.name}`,
                text: `${profile.name} has requested a connection with you on EcoLink. Reason: ${proposalData.proposal || proposalData.reasoning}`,
                html: `<p>${profile.name} has requested a connection with you on <strong>EcoLink</strong>.</p><p>Reasoning: ${proposalData.proposal || proposalData.reasoning}</p><p><a href="/matches">View linkages</a></p>`
              })
            });
          }
        } catch (emailErr) {
          console.warn('Failed to send linkage notification email:', emailErr);
        }
      } catch (err) {
        console.error("Linkage flow error:", err);
      }
    }
    setReasoning(null);
    setCurrentIndex(prev => prev + 1);
  };

  const getReasoning = async (candidate: UserProfile) => {
    setReasoning("Synthesizing Linkage Proposal...");
    try {
      const res = await fetch('/api/generate-linkage-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partyA: profile, partyB: candidate, type: `${profile.role}-${candidate.role}` })
      });
      if (res.ok) {
        const data = await res.json();
        setReasoning(data.proposal || "Match justification generated based on node compatibility.");
      } else {
        setReasoning("AI analysis throttled. Manual verification suggested for this linkage.");
      }
    } catch (err) {
      setReasoning("Verification protocol temporarily offline. Linkage remains viable.");
    }
  };

  if (loading) return <div className="flex justify-center p-20"><div className="animate-spin h-10 w-10 border-b-2 border-blue-500 rounded-full" /></div>;

  if (currentIndex >= candidates.length) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10">
          <Zap className="w-10 h-10 text-blue-400" />
        </div>
        <h2 className="text-2xl font-serif italic text-white mb-2">No more records found</h2>
        <p className="text-slate-500">Check back later for new ecosystem participants.</p>
      </div>
    );
  }

  const currentCandidate = candidates[currentIndex];

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 flex flex-col items-center">
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-serif italic text-white mb-2">Discovery Hub</h2>
        <p className="text-slate-500 font-light">Identifying optimal linkages for <span className="text-blue-400 uppercase tracking-widest text-[10px] font-bold">Batch Q3-26</span></p>
      </div>

      <div className="relative w-full max-w-sm">
        <AnimatePresence mode="popLayout">
          <Card 
            key={currentCandidate.uid} 
            candidate={currentCandidate} 
            onSwipe={handleMatch}
            onInfo={() => getReasoning(currentCandidate)}
          />
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {reasoning && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mt-8 max-w-md w-full glass-panel p-6"
          >
            <div className="flex items-center gap-2 text-blue-400 font-bold mb-3 uppercase tracking-widest text-[10px]">
              <Zap className="w-4 h-4" />
              Gemini Match Reasoning
            </div>
            <p className="text-slate-300 text-sm leading-relaxed font-light">{reasoning}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-8 mt-12">
        <button 
          onClick={() => handleMatch(currentCandidate, false)}
          className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-red-500 hover:bg-red-500/10 hover:border-red-500/20 transition-all cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>
        <button 
          onClick={() => handleMatch(currentCandidate, true)}
          className="px-10 h-14 rounded-full bg-blue-600 text-white font-bold uppercase tracking-widest text-xs shadow-2xl shadow-blue-900/40 hover:bg-blue-700 transition-all cursor-pointer"
        >
          Connect
        </button>
      </div>
    </div>
  );
}

interface CardProps {
  candidate: UserProfile;
  onSwipe: (c: UserProfile, a: boolean) => void;
  onInfo: () => void;
  key?: string | number;
}

function Card({ candidate, onSwipe, onInfo }: CardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0, 1, 1, 1, 0]);

  return (
    <motion.div
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      style={{ x, rotate, opacity }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 100) onSwipe(candidate, true);
        else if (info.offset.x < -100) onSwipe(candidate, false);
      }}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ x: x.get() > 0 ? 500 : -500, opacity: 0 }}
      className="tinder-card"
    >
      <div className="h-2/3 bg-slate-900 relative">
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] to-transparent z-10" />
        <div className="absolute bottom-6 left-6 z-20">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-2xl font-serif italic text-white">{candidate.name}</h3>
            {candidate.isVerified && <ShieldCheck className="w-4 h-4 text-blue-400 fill-blue-400/20" />}
          </div>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">{candidate.role}</span>
        </div>
        <div className="absolute top-4 right-4 z-20">
          <button 
            onClick={(e) => { e.stopPropagation(); onInfo(); }}
            className="p-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-6 h-1/3 flex flex-col justify-between">
        <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed font-light italic">
          "{candidate.bio || 'Linkage pending justification...'}"
        </p>
        <div className="flex flex-wrap gap-2">
          {candidate.skills.slice(0, 3).map(skill => (
            <span key={skill} className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-[9px] font-bold uppercase tracking-widest text-slate-500">
              {skill}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
