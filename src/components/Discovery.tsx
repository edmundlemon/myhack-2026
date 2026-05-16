import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, where, addDoc, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, LinkageEvent } from '../types';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'motion/react';
import { Heart, X, Info, ShieldCheck, Zap, Globe, MapPin, Activity, Search as SearchIcon, Github, Linkedin, MessageSquare } from 'lucide-react';
import GlobalGlobe from './GlobalGlobe';

interface Props {
  profile: UserProfile;
}

export default function Discovery({ profile }: Props) {
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reasoning, setReasoning] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiRecommendations, setAiRecommendations] = useState<string | null>(null);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [showGlobe, setShowGlobe] = useState(true);
  const [engagementLog, setEngagementLog] = useState<LinkageEvent[]>([]);
  const [discoveryMode, setDiscoveryMode] = useState<'capital' | 'talent' | 'mentors' | 'startups'>('capital');

  useEffect(() => {
    async function fetchCandidates() {
      setLoading(true);
      let targetRole: string | null = null;
      
      if (profile.role === 'founder') {
        if (discoveryMode === 'capital') targetRole = 'investor';
        else if (discoveryMode === 'talent') targetRole = 'talent';
        else if (discoveryMode === 'mentors') targetRole = 'mentor';
      } else if (profile.role === 'investor' || profile.role === 'talent' || profile.role === 'mentor') {
        targetRole = 'founder';
      }

      // If search query is significant, allow searching across all roles
      if (searchQuery.length > 3) {
        targetRole = null;
      }

      try {
        let q;
        const usersRef = collection(db, 'users');

        if (targetRole) {
          if (selectedCountry) {
            q = query(usersRef, where('role', '==', targetRole), where('country', '==', selectedCountry));
          } else if (selectedRegion) {
            q = query(usersRef, where('role', '==', targetRole), where('region', '==', selectedRegion));
          } else {
            q = query(usersRef, where('role', '==', targetRole));
          }
        } else {
          // Broad search
          if (selectedCountry) {
            q = query(usersRef, where('country', '==', selectedCountry));
          } else if (selectedRegion) {
            q = query(usersRef, where('region', '==', selectedRegion));
          } else {
            q = query(usersRef);
          }
        }
        
        const querySnapshot = await getDocs(q);
        let docs = querySnapshot.docs
          .map(doc => doc.data() as UserProfile)
          .filter(u => u.uid !== profile.uid);
        
        // Client-side search filtering for skills/bio if query exists
        if (searchQuery) {
          const lowerQuery = searchQuery.toLowerCase();
          docs = docs.filter(u => 
            u.name.toLowerCase().includes(lowerQuery) ||
            u.bio.toLowerCase().includes(lowerQuery) ||
            u.role.toLowerCase().includes(lowerQuery) ||
            (u.country && u.country.toLowerCase().includes(lowerQuery)) ||
            u.skills.some(s => s.toLowerCase().includes(lowerQuery))
          );
        }
        
        setCandidates(docs);
        setCurrentIndex(0);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'users');
      } finally {
        setLoading(false);
      }
    }
    fetchCandidates();
  }, [profile, selectedRegion, selectedCountry, searchQuery]);

  useEffect(() => {
    async function fetchEngagement() {
      try {
        const q = query(collection(db, 'linkages'), where('senderId', '==', profile.uid), limit(10));
        const snap = await getDocs(q);
        const records = snap.docs.map(d => ({
          type: d.data().type,
          status: d.data().status,
          reasoning: d.data().matchReasoning,
          score: d.data().engagementScore
        }));
        setEngagementLog(records as any);
      } catch (e) {
        console.error("Engagement fetch failed:", e);
      }
    }
    if (profile.role === 'investor' || profile.role === 'founder') {
      fetchEngagement();
    }
  }, [profile]);

  const handleMatch = async (candidate: UserProfile, accepted: boolean) => {
    if (accepted) {
      try {
        const res = await fetch('/api/generate-linkage-proposal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            partyA: profile, 
            partyB: candidate, 
            type: `${profile.role}-${candidate.role}`,
            history: engagementLog.length > 0 ? engagementLog : null
          })
        });
        
        let proposalData = {
          proposal: "Ecosystem linkage identified based on cross-sector synergy.",
          stages: ["Discovery", "Engagement", "Value Realization"],
          expectedScore: 75,
          suggestedOutcomes: ["Knowledge Transfer"]
        };

        if (res.ok) {
          const data = await res.json();
          proposalData = data;
        }
        
        try {
          await addDoc(collection(db, 'linkages'), {
            senderId: profile.uid,
            receiverId: candidate.uid,
            status: 'pending',
            stage: 'discovery',
            type: `${profile.role}-${candidate.role}`,
            matchReasoning: proposalData.proposal,
            engagementScore: proposalData.expectedScore,
            outcomes: proposalData.suggestedOutcomes,
            region: candidate.region || 'global',
            lastInteractionAt: new Date().toISOString(),
            createdAt: new Date().toISOString()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'linkages');
        }
      } catch (err) {
        console.error("Linkage flow error:", err);
      }
    }
    setReasoning(null);
    setCurrentIndex(prev => prev + 1);
  };

  const getReasoning = async (candidate: UserProfile) => {
    setReasoning("Synthesizing Strategic Proposal...");
    try {
      const res = await fetch('/api/generate-linkage-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          partyA: profile, 
          partyB: candidate, 
          type: `${profile.role}-${candidate.role}`,
          history: engagementLog 
        })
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

  const handleAISearch = async () => {
    if (!searchQuery) return;
    setRecommendLoading(true);
    setAiRecommendations(null);

    try {
      let prompt = "";
      if (profile.role === 'founder') {
        // Fetch investor records as context
        const investorsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'investor')));
        const investors = investorsSnap.docs.map(d => ({ 
          name: d.data().name, 
          bio: d.data().bio, 
          portfolios: d.data().investedPortfolios || [],
          thesis: d.data().investmentThesis || 'General expansion'
        }));
        prompt = `I am a founder searching for: "${searchQuery}". Based on these investors' portfolios (${JSON.stringify(investors.map(i => i.portfolios))}) and their thesis (${JSON.stringify(investors.map(i => i.thesis))}), which investor aligns best with my node? Mention specific portfolio overlap if found. Investors context: ${JSON.stringify(investors.slice(0, 10))}.`;
      } else if (profile.role === 'investor') {
        const startupsSnap = await getDocs(collection(db, 'startups'));
        const startups = startupsSnap.docs.map(d => ({ 
          name: d.data().name, 
          description: d.data().description, 
          industry: d.data().industry,
          metrics: d.data().metrics || {}
        }));
        prompt = `I am an investor searching for: "${searchQuery}". Based on my past investing actions (${JSON.stringify(engagementLog)}) and my preference for high-growth nodes, which of these startups are the best fit? Startups: ${JSON.stringify(startups.slice(0, 10))}. Analyze based on industry synergies.`;
      } else {
        prompt = `I am looking for linkages: "${searchQuery}". Candidates overview: ${JSON.stringify(candidates.slice(0, 5).map(c => ({ name: c.name, role: c.role, bio: c.bio })))}. Give me strategic advice.`;
      }

      const res = await fetch('/api/recommend-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery,
          userRole: profile.role,
          candidates: candidates.slice(0, 5) // Context
        })
      });

      // Override with custom prompt for the AI
      const aiRes = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fnName: 'discoveryAdvisor',
          prompt,
          systemInstruction: "You are an elite ecosystem strategist. Match nodes based on deep portfolio alignment and historical performance."
        })
      });

      if (aiRes.ok) {
        const data = await aiRes.json();
        setAiRecommendations(data.text);
      } else {
        setAiRecommendations("The Ecosystem Agent is currently recalculating node paths. Please try again soon.");
      }
    } catch (err) {
      console.error(err);
      setAiRecommendations("Protocol error during linkage recommendation.");
    } finally {
      setRecommendLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-4xl font-serif italic text-white mb-2">Cross-Border Discovery</h2>
          <div className="flex items-center gap-6 mt-4">
            <p className="text-slate-500 font-light flex items-center gap-2 text-left">
              <Globe className="w-4 h-4 text-blue-500" />
              Navigating the Global Ecosystem Node Graph
            </p>
            {profile.role === 'founder' && (
              <div className="flex bg-white/5 border border-white/10 rounded-full p-1">
                {(['capital', 'talent', 'mentors'] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setDiscoveryMode(mode)}
                    className={`px-4 py-1.5 rounded-full text-[9px] uppercase tracking-widest font-bold transition-all ${discoveryMode === mode ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative group">
            <input 
              type="text"
              placeholder="Ask AI for linkage advice..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAISearch()}
              className="pl-12 pr-6 py-3 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none transition-all w-64 md:w-96"
            />
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
            {recommendLoading && <div className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />}
          </div>
          <button 
            onClick={() => setShowGlobe(!showGlobe)}
            className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:border-blue-500 transition-all whitespace-nowrap"
          >
            {showGlobe ? 'View Deck' : 'View Globe'}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {aiRecommendations && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-8 p-6 glass-panel border-blue-500/30 bg-blue-900/10"
          >
            <div className="flex items-center gap-2 text-blue-400 font-bold mb-3 uppercase tracking-[0.2em] text-[10px]">
              <Zap className="w-4 h-4" /> EcoSystem AI Advisor
            </div>
            <div className="text-slate-300 text-sm leading-relaxed space-y-2">
              {aiRecommendations.split('\n').map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <button 
              onClick={() => setAiRecommendations(null)}
              className="mt-4 text-[9px] text-slate-500 font-bold uppercase tracking-widest hover:text-white"
            >
              Dismiss recommendation
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGlobe && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-12 overflow-hidden"
          >
            <GlobalGlobe 
              onRegionSelect={(r) => { setSelectedRegion(r); setSelectedCountry(null); }} 
              onCountrySelect={setSelectedCountry}
              selectedRegion={selectedRegion} 
              selectedCountry={selectedCountry}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col items-center">
        {loading ? (
          <div className="flex justify-center p-20">
            <div className="animate-spin h-10 w-10 border-b-2 border-blue-500 rounded-full" />
          </div>
        ) : currentIndex >= candidates.length ? (
          <div className="flex flex-col items-center justify-center p-20 text-center glass-panel border-dashed border-white/10 w-full max-w-xl">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10">
              <Activity className="w-10 h-10 text-blue-400" />
            </div>
            <h2 className="text-2xl font-serif italic text-white mb-2">Node Stream Depleted</h2>
            <p className="text-slate-500 max-w-sm">No more actors found in <span className="text-blue-400 font-bold">{selectedCountry || selectedRegion || 'Global Ecosystem'}</span>. Try broadening your geographic search.</p>
            <button 
              onClick={() => { setSelectedRegion(null); setSelectedCountry(null); }}
              className="mt-6 text-blue-400 text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 hover:underline"
            >
              Reset All Filters <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <>
            <div className="relative w-full max-w-sm">
              <AnimatePresence mode="popLayout">
                <Card 
                  key={candidates[currentIndex].uid} 
                  candidate={candidates[currentIndex]} 
                  onSwipe={handleMatch}
                  onInfo={() => getReasoning(candidates[currentIndex])}
                />
              </AnimatePresence>
            </div>

            <AnimatePresence>
              {reasoning && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="mt-8 max-w-md w-full glass-panel p-6 border-blue-500/20 bg-blue-900/5"
                >
                  <div className="flex items-center gap-2 text-blue-400 font-bold mb-3 uppercase tracking-widest text-[10px]">
                    <Zap className="w-4 h-4" />
                    AI Linkage Strategy Proposal
                  </div>
                  <p className="text-slate-300 text-sm leading-relaxed font-light">{reasoning}</p>
                  <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Historical Performance Weighting</span>
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(i => <div key={i} className="w-3 h-1 bg-blue-500/40 rounded-full" />)}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-8 mt-12">
              <button 
                onClick={() => handleMatch(candidates[currentIndex], false)}
                className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-red-500 hover:bg-red-500/10 hover:border-red-500/20 transition-all cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
              <button 
                onClick={() => handleMatch(candidates[currentIndex], true)}
                className="px-10 h-14 rounded-full bg-blue-600 text-white font-bold uppercase tracking-widest text-xs shadow-2xl shadow-blue-900/40 hover:bg-blue-700 transition-all cursor-pointer group flex items-center gap-3"
              >
                Initiate Linkage
                <motion.div animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity }}>
                  <Heart className="w-4 h-4 fill-white group-hover:scale-125 transition-transform" />
                </motion.div>
              </button>
            </div>
          </>
        )}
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
      className="tinder-card group"
    >
      <div className="h-2/3 bg-slate-900 relative">
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] to-transparent z-10" />
        
        {/* Region Tag */}
        <div className="absolute top-4 left-4 z-20">
          <span className="px-3 py-1 rounded-full bg-blue-600/20 border border-blue-500/30 text-blue-400 text-[8px] font-bold uppercase tracking-widest backdrop-blur-sm flex items-center gap-1">
            <MapPin className="w-2 h-2" />
            {candidate.region || 'International Hub'}
          </span>
        </div>

        <div className="absolute bottom-6 left-6 z-20">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-2xl font-serif italic text-white group-hover:text-blue-400 transition-colors">{candidate.name}</h3>
            {candidate.isVerified && <ShieldCheck className="w-4 h-4 text-blue-400 fill-blue-400/20" />}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">{candidate.role}</span>
            <div className="flex items-center gap-2">
              {candidate.githubUrl && (
                <a href={candidate.githubUrl} target="_blank" rel="noreferrer" className="text-slate-600 hover:text-white transition-colors">
                  <Github className="w-3 h-3" />
                </a>
              )}
              {candidate.linkedinUrl && (
                <a href={candidate.linkedinUrl} target="_blank" rel="noreferrer" className="text-slate-600 hover:text-white transition-colors">
                  <Linkedin className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
          <button 
            onClick={(e) => { e.stopPropagation(); onInfo(); }}
            className="p-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
          <button 
            className="p-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-6 h-1/3 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-1 text-[8px] font-bold text-blue-500/50 uppercase tracking-widest mb-1">
            <MapPin className="w-2 h-2" /> {candidate.country || 'International'}
          </div>
          {candidate.role === 'mentor' && (
            <div className="flex flex-wrap gap-1 mb-2">
              {candidate.expertise?.slice(0, 3).map(exp => (
                <span key={exp} className="px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[8px] font-bold uppercase tracking-tight">
                  {exp}
                </span>
              ))}
            </div>
          )}
          <p className="text-slate-400 text-xs line-clamp-3 leading-relaxed font-light italic">
            "{candidate.bio || 'Linkage pending justification...'}"
          </p>
        </div>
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
