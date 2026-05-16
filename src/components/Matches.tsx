import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, where, getDoc, doc, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Linkage } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, Zap, ShieldCheck, User as UserIcon, Info, Activity, Target, CheckCircle2, Plus } from 'lucide-react';

interface Props {
  profile: UserProfile;
}

interface LinkageWithUser extends Linkage {
  partner: UserProfile;
}

export default function Matches({ profile }: Props) {
  const [matches, setMatches] = useState<LinkageWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<LinkageWithUser | null>(null);

  useEffect(() => {
    async function fetchMatches() {
      try {
        const sentQ = query(
          collection(db, 'linkages'),
          where('senderId', '==', profile.uid)
        );
        const receivedQ = query(
          collection(db, 'linkages'),
          where('receiverId', '==', profile.uid)
        );

        const [sentSnap, receivedSnap] = await Promise.all([
          getDocs(sentQ),
          getDocs(receivedQ)
        ]);

        const docs = [
          ...sentSnap.docs.map(d => ({ id: d.id, ...d.data() } as Linkage)),
          ...receivedSnap.docs.map(d => ({ id: d.id, ...d.data() } as Linkage))
        ];
        
        const enrichedMatches = await Promise.all(docs.map(async m => {
          const partnerId = m.senderId === profile.uid ? m.receiverId : m.senderId;
          const partnerSnap = await getDoc(doc(db, 'users', partnerId));
          return { ...m, partner: partnerSnap.data() as UserProfile };
        }));

        setMatches(enrichedMatches);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'linkages');
      } finally {
        setLoading(false);
      }
    }
    fetchMatches();
  }, [profile]);

  if (loading) return <div className="flex justify-center p-20"><div className="animate-spin h-10 w-10 border-b-2 border-blue-500 rounded-full" /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 flex flex-col md:flex-row gap-12">
      <div className="w-full md:w-1/3">
        <h2 className="text-3xl font-serif italic text-white mb-8">Ecosystem Links</h2>
        <div className="space-y-4">
          {matches.map(m => (
            <button
              key={m.id}
              onClick={() => setSelectedMatch(m)}
              className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                selectedMatch?.id === m.id ? 'border-blue-500 bg-blue-500/10' : 'border-white/5 bg-white/5 hover:bg-white/10'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                <UserIcon className="w-6 h-6 text-blue-400" />
              </div>
              <div className="text-left w-full overflow-hidden">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white truncate text-sm">{m.partner.name}</h4>
                  <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-blue-400">{m.partner.role}</span>
                </div>
                <p className="text-[10px] text-slate-500 truncate font-light mt-0.5">{m.partner.bio}</p>
              </div>
            </button>
          ))}
          {matches.length === 0 && (
            <div className="text-center py-20 glass-panel border-dashed">
              <Zap className="w-8 h-8 text-white/10 mx-auto mb-2" />
              <p className="text-slate-600 font-bold uppercase tracking-tight text-xs">No records found</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1">
        <AnimatePresence mode="wait">
          {selectedMatch ? (
            <motion.div
              key={selectedMatch.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="glass-panel p-10"
            >
              <div className="flex items-start justify-between mb-10">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                    <UserIcon className="w-10 h-10 text-white/40" />
                  </div>
                  <div>
                    <h3 className="text-3xl font-serif italic text-white">{selectedMatch.partner.name}</h3>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="px-3 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-300 text-[10px] font-bold uppercase tracking-widest">
                        {selectedMatch.partner.role}
                      </span>
                      {selectedMatch.partner.isVerified && <ShieldCheck className="w-4 h-4 text-green-400" />}
                    </div>
                  </div>
                </div>
                <button className="p-4 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-all shadow-2xl shadow-blue-900/40 cursor-pointer">
                  <MessageCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-10">
                <div className="flex items-center justify-between p-6 bg-white/5 rounded-2xl border border-white/10 uppercase tracking-widest text-[10px] font-bold">
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-500">Node Status</span>
                    <span className="text-white">{selectedMatch.status}</span>
                  </div>
                  <div className="flex flex-col gap-1 text-right">
                    <span className="text-slate-500">Engagement</span>
                    <span className="text-blue-400">{selectedMatch.engagementScore}%</span>
                  </div>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                    <Activity className="w-3 h-3" /> Linkage Evolution Stages
                  </h4>
                  <div className="relative flex justify-between px-2">
                    <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/10 -translate-y-1/2 z-0" />
                    {['discovery', 'engagement', 'value-realization', 'conclusion'].map((s, i) => {
                      const isActive = selectedMatch.stage === s;
                      const isPast = ['discovery', 'engagement', 'value-realization', 'conclusion'].indexOf(selectedMatch.stage) > i;
                      return (
                        <div key={s} className="relative z-10 flex flex-col items-center gap-2">
                          <div className={`w-3 h-3 rounded-full border-2 transition-all ${
                            isActive ? 'bg-blue-600 border-blue-600 scale-125' : 
                            isPast ? 'bg-green-500 border-green-500' : 'bg-slate-900 border-white/20'
                          }`} />
                          <span className={`text-[8px] uppercase tracking-widest font-bold ${isActive ? 'text-white' : 'text-slate-600'}`}>
                            {s.split('-').join(' ')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-6 bg-blue-600/5 rounded-2xl border border-blue-500/10">
                  <div className="flex items-center gap-2 text-blue-400 font-bold mb-4 uppercase tracking-widest text-[10px]">
                    <Zap className="w-4 h-4" />
                    Programmable Match Reasoning
                  </div>
                  <p className="text-slate-300 leading-relaxed font-light">
                    {selectedMatch.matchReasoning || "Justification pending system analysis..."}
                  </p>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                    <Target className="w-3 h-3" /> Projected Outcomes
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-10">
                    {selectedMatch.outcomes?.map(o => (
                      <div key={o} className="flex items-center gap-3 p-3 rounded-lg bg-white/2 border border-white/5 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        {o}
                      </div>
                    ))}
                  </div>

                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                    <Activity className="w-3 h-3" /> Linkage Engagement Log
                  </h4>
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-2 h-2 rounded-full bg-blue-500 mt-1" />
                        <div className="w-[1px] h-full bg-white/10" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-white uppercase tracking-wider">Node Initialized</p>
                        <p className="text-[10px] text-slate-500 mt-1">{new Date(selectedMatch.createdAt).toLocaleDateString()} - Strategic match proposal accepted.</p>
                      </div>
                    </div>
                    {/* Simulated events could be mapped here */}
                    <button 
                      onClick={async () => {
                        try {
                          await addDoc(collection(db, 'linkage_events'), {
                            linkageId: selectedMatch.id,
                            eventType: 'milestone',
                            description: 'Engagement deep-dive completed.',
                            qualityScore: 85,
                            timestamp: new Date().toISOString()
                          });
                          alert('Engagement event recorded.');
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      className="w-full py-4 border border-blue-500/30 bg-blue-500/5 rounded-xl text-[10px] font-bold text-blue-400 uppercase tracking-widest hover:bg-blue-500/10 transition-all flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Simulate Engagement Event
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="h-full min-h-[500px] flex items-center justify-center bg-white/[0.02] rounded-3xl border border-dashed border-white/5">
              <div className="text-center">
                <Info className="w-12 h-12 mx-auto mb-4 text-white/5" />
                <p className="text-slate-600 font-light text-sm italic">Select a node from the ecosystem to visualize link data.</p>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
