import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, where, getDoc, doc, addDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Linkage, MentorshipSession } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, Zap, ShieldCheck, User as UserIcon, Info, Activity, Target, CheckCircle2, UserPlus, Clock, ListChecks } from 'lucide-react';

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
  const [sessions, setSessions] = useState<MentorshipSession[]>([]);
  const [delegating, setDelegating] = useState(false);
  const [newAttendee, setNewAttendee] = useState('');

  useEffect(() => {
    async function fetchMatches() {
      try {
        const sentQ = query(collection(db, 'linkages'), where('senderId', '==', profile.uid));
        const receivedQ = query(collection(db, 'linkages'), where('receiverId', '==', profile.uid));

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

  useEffect(() => {
    if (selectedMatch) {
       fetchSessions(selectedMatch.id);
    }
  }, [selectedMatch]);

  async function fetchSessions(linkageId: string) {
    const q = query(collection(db, 'linkages', linkageId, 'sessions'));
    const snap = await getDocs(q);
    setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() } as MentorshipSession)));
  }

  const handleDelegate = async () => {
    if (!selectedMatch || !newAttendee) return;
    try {
      await updateDoc(doc(db, 'linkages', selectedMatch.id), {
        delegatedAttendee: newAttendee,
        lastInteractionAt: new Date().toISOString()
      });
      alert(`Mentorship session delegated to: ${newAttendee}`);
      setDelegating(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `linkages/${selectedMatch.id}`);
    }
  };

  const logSession = async (topics: string[]) => {
    if (!selectedMatch) return;
    try {
      await addDoc(collection(db, 'linkages', selectedMatch.id, 'sessions'), {
        linkageId: selectedMatch.id,
        mentorId: profile.role === 'mentor' ? profile.uid : selectedMatch.partner.uid,
        attendeeId: profile.role === 'founder' ? profile.uid : selectedMatch.partner.uid,
        date: new Date().toISOString(),
        duration: 60,
        topics,
        notes: "Automated session log from ecosystem hub.",
        milestonesReached: ["Engagement Alignment"]
      });
      fetchSessions(selectedMatch.id);
    } catch (err) {
      console.error(err);
    }
  };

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
                <div className="flex gap-3">
                   {profile.role === 'founder' && selectedMatch.type === 'mentor-mentee' && (
                     <button 
                        onClick={() => setDelegating(!delegating)}
                        className="px-4 py-2 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white rounded-lg flex items-center gap-2"
                      >
                        <UserPlus className="w-4 h-4" /> Delegate
                     </button>
                   )}
                   <button className="p-4 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-all shadow-2xl shadow-blue-900/40 cursor-pointer">
                      <MessageCircle className="w-6 h-6" />
                   </button>
                </div>
              </div>

              <AnimatePresence>
                {delegating && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-8 overflow-hidden">
                    <div className="p-6 bg-white/5 border border-white/10 rounded-2xl space-y-4">
                       <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Delegate Session To Team Member</h4>
                       <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Team Member Email or UID" 
                          className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-xs text-white"
                          value={newAttendee}
                          onChange={(e) => setNewAttendee(e.target.value)}
                        />
                        <button onClick={handleDelegate} className="px-6 py-3 bg-blue-600 text-white font-bold text-[10px] uppercase tracking-widest rounded-xl">Confirm</button>
                       </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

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

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Sessions Logic */}
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                        <Clock className="w-3 h-3" /> Mentoring Registry
                      </h4>
                      {profile.role === 'mentor' && (
                        <button onClick={() => logSession(['Strategy'])} className="text-[10px] text-blue-400 hover:underline">Log Session</button>
                      )}
                    </div>
                    <div className="space-y-4 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                      {sessions.map(s => (
                        <div key={s.id} className="p-4 rounded-xl bg-white/2 border border-white/5 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-white font-bold">{new Date(s.date).toLocaleDateString()}</span>
                            <span className="text-[9px] text-slate-500">{s.duration} mins</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {s.topics?.map(t => <span key={t} className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[8px] rounded uppercase font-bold">{t}</span>)}
                          </div>
                        </div>
                      ))}
                      {sessions.length === 0 && <p className="text-center py-8 text-slate-600 text-[10px] italic">No sessions logged yet.</p>}
                    </div>
                  </div>

                  <div>
                     <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                      <ListChecks className="w-3 h-3" /> Milestone Verification
                    </h4>
                    <div className="space-y-4">
                       <div className="flex items-center gap-3 p-4 rounded-xl bg-white/2 border border-white/5 text-slate-400 text-[10px] font-bold uppercase tracking-widest opacity-50">
                          <ShieldCheck className="w-4 h-4" /> GTM Validation (Pending)
                       </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-blue-600/5 rounded-2xl border border-blue-500/10">
                  <div className="flex items-center gap-2 text-blue-400 font-bold mb-4 uppercase tracking-widest text-[10px]">
                    <Zap className="w-4 h-4" />
                    Programmable Match Reasoning
                  </div>
                  <p className="text-slate-300 leading-relaxed font-light text-sm italic">
                    "{selectedMatch.matchReasoning || "Justification pending system analysis..."}"
                  </p>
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
