import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Programme, UserProfile } from '../types';
import { motion } from 'motion/react';
import { Layers, Users, Zap, Calendar, Target, ChevronRight } from 'lucide-react';

interface Props {
  profile: UserProfile;
}

export default function Programmes({ profile }: Props) {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProgrammes() {
      try {
        const q = query(collection(db, 'programmes'), where('status', '==', 'active'));
        const snap = await getDocs(q);
        setProgrammes(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Programme)));
      } catch (err) {
        console.error("Error fetching programmes:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProgrammes();
  }, []);

  if (loading) return <div className="flex justify-center p-20"><div className="animate-spin h-10 w-10 border-b-2 border-blue-500 rounded-full" /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-12">
        <h2 className="text-4xl font-serif italic text-white mb-2">Ecosystem Programmes</h2>
        <p className="text-slate-500 font-light max-w-2xl">
          Treating relationships as first-class entities. Select a programme to automate your linkages and track programmatic growth across borders.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {programmes.length > 0 ? (
          programmes.map((prog, index) => (
            <motion.div
              key={prog.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass-panel p-8 group hover:border-blue-500/50 transition-all cursor-pointer relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Layers className="w-24 h-24 text-blue-400" />
              </div>
              
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20">
                  <Target className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest bg-blue-400/10 px-2 py-1 rounded">
                  {prog.rules.allowedRoles.includes(profile.role) ? 'Eligible' : 'Observer'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-white mb-3">{prog.name}</h3>
              <p className="text-slate-400 text-xs font-light mb-6 line-clamp-2">{prog.description}</p>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="space-y-1">
                  <p className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">Capacity</p>
                  <div className="flex items-center gap-2 text-white text-xs">
                    <Users className="w-3 h-3 text-slate-500" />
                    {prog.capacity || 100} Nodes
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">Matching</p>
                  <div className="flex items-center gap-2 text-white text-xs">
                    <Zap className="w-3 h-3 text-slate-500" />
                    {prog.rules.autoVerification ? 'Automated' : 'Curated'}
                  </div>
                </div>
              </div>

              <button className="w-full py-3 bg-white/5 border border-white/10 rounded-xl text-[10px] font-bold text-slate-400 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-all uppercase tracking-[0.2em] flex items-center justify-center gap-2">
                Join Initiative
                <ChevronRight className="w-3 h-3" />
              </button>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center border border-dashed border-white/10 rounded-3xl bg-white/2 cursor-pointer hover:bg-white/5 transition-all">
            <Layers className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <h3 className="text-slate-500 font-bold uppercase tracking-widest text-sm">No Active Initiatives Detected</h3>
            <p className="text-slate-600 text-xs mt-2">Check back soon for global ecosystem expansions.</p>
          </div>
        )}
      </div>

      {/* Admin Quick Create (for demo purposes if email matches) */}
      {['vinothnaidu155@gmail.com', 'edmundngxhunyan@gmail.com'].includes(profile.email) && (
        <div className="mt-20 p-8 border border-white/10 rounded-3xl bg-blue-600/5">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-white font-bold text-lg uppercase tracking-wider">Ecosystem Governance</h3>
              <p className="text-slate-500 text-xs">Bootstrap a reusable programme node across countries.</p>
            </div>
            <button className="px-6 py-2 bg-blue-600 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg">New Module</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 opacity-50 grayscale hover:grayscale-0 transition-all cursor-not-allowed">
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <Calendar className="w-5 h-5 text-blue-400 mb-2" />
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Time-Series Engagement</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <Zap className="w-5 h-5 text-yellow-400 mb-2" />
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Auto-Linkage Protocols</p>
            </div>
            {/* Add more placeholder governance cards */}
          </div>
        </div>
      )}
    </div>
  );
}
