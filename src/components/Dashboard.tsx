import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, where, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Startup } from '../types';
import { motion } from 'motion/react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, PieChart, Pie } from 'recharts';
import { Rocket, ShieldCheck, Zap, ArrowUpRight, Plus, ExternalLink, Users, Info, Layers, DollarSign, PieChart as PieIcon, TrendingUp, Calendar } from 'lucide-react';

interface Props {
  profile: UserProfile;
}

export default function Dashboard({ profile }: Props) {
  const [stats, setStats] = useState({ users: 0, startups: 0, matches: 0, programmes: 0 });
  const [userStartups, setUserStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState(true);
  const [financials, setFinancials] = useState<any>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const usersSnap = await getDocs(collection(db, 'users'));
        const startupsSnap = await getDocs(collection(db, 'startups'));
        const programsSnap = await getDocs(collection(db, 'programmes'));
        
        const sentQ = query(collection(db, 'linkages'), where('senderId', '==', profile.uid));
        const receivedQ = query(collection(db, 'linkages'), where('receiverId', '==', profile.uid));
        
        const [sentSnap, receivedSnap, myStartupsSnap] = await Promise.all([
          getDocs(sentQ),
          getDocs(receivedQ),
          getDocs(query(collection(db, 'startups'), where('founderId', '==', profile.uid)))
        ]);
        
        setStats({
          users: usersSnap.size,
          startups: startupsSnap.size,
          matches: sentSnap.size + receivedSnap.size,
          programmes: programsSnap.size
        });

        const startups = myStartupsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Startup));
        setUserStartups(startups);

        // If founder, fetch first startup's financials for the dashboard preview
        if (profile.role === 'founder' && startups.length > 0) {
          const startupId = startups[0].id;
          const [fundingSnap, expensesSnap] = await Promise.all([
            getDocs(collection(db, 'startups', startupId, 'funding')),
            getDocs(collection(db, 'startups', startupId, 'expenses'))
          ]);

          const funding = fundingSnap.docs.map(d => d.data());
          const expenses = expensesSnap.docs.map(d => d.data());

          if (funding.length > 0 || expenses.length > 0) {
            const insightRes = await fetch('/api/startup/financial-insights', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ funding, expenses, startupName: startups[0].name })
            });
            if (insightRes.ok) setFinancials(await insightRes.json());
          }
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [profile]);

  const velocityData = [
    { name: 'Communities', value: 45 },
    { name: 'Projects', value: stats.startups || 12 },
    { name: 'Growth', value: 78 },
    { name: 'Efficiency', value: 92 },
  ];

  const COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#1e3a8a'];

  if (loading) return <div className="flex justify-center p-20"><div className="animate-spin h-10 w-10 border-b-2 border-blue-500 rounded-full" /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-serif italic text-white capitalize">{profile.role} Console: {profile.name}</h1>
          <p className="text-slate-500 mt-2 font-light">Node Security: <span className="text-blue-400">Layer 1 Verified</span></p>
        </div>
        <div className="flex gap-4">
          {profile.role === 'founder' && (
            <button className="px-6 py-3 bg-white/5 border border-white/10 text-white font-bold rounded-full hover:bg-white/10 text-xs uppercase tracking-widest cursor-pointer">
              Add Expense
            </button>
          )}
          <button className="px-8 py-3 bg-blue-600 text-white font-bold rounded-full hover:bg-blue-700 transition-all flex items-center gap-2 cursor-pointer shadow-xl shadow-blue-900/20 uppercase tracking-widest text-xs">
            <Plus className="w-4 h-4" />
            {profile.role === 'founder' ? 'Sync Startup' : 'Global Hub'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
        <StatCard title="Ecosystem Actors" value={stats.users} icon={<Users className="w-5 h-5 text-blue-400" />} />
        <StatCard title="Vetted Entities" value={stats.startups} icon={<Rocket className="w-5 h-5 text-purple-400" />} />
        <StatCard title="Initiatives" value={stats.programmes} icon={<Layers className="w-5 h-5 text-orange-400" />} />
        <StatCard title="Dynamic Linkages" value={stats.matches} icon={<Zap className="w-5 h-5 text-green-400" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Insight Column */}
        <div className="lg:col-span-2 space-y-8">
          {profile.role === 'founder' && financials ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel p-8 border-blue-500/30">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="font-serif italic text-2xl text-white">Financial Burn Analysis</h3>
                  <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">AI-Generated from Ledger</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-serif italic text-blue-400">${financials.burnRate}/mo</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Projected Burn</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={financials.chartData}
                        dataKey="amount"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                      >
                        {financials.chartData?.map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-6">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-2 flex items-center gap-2">
                       <TrendingUp className="w-3 h-3" /> Runway Prediction
                    </p>
                    <p className="text-2xl text-white font-serif italic">{financials.runwayMonths} Months</p>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed font-light italic">
                    "{financials.summary}"
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-panel p-8">
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-serif italic text-xl text-white">Ecosystem Velocity</h3>
                <span className="text-[10px] font-bold text-blue-400 flex items-center gap-1 bg-blue-400/10 px-2 py-1 rounded-md uppercase tracking-wider">
                  <ArrowUpRight className="w-3 h-3" /> Dynamic
                </span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={velocityData}>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: '#121214', border: 'none' }} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {velocityData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} /> )}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}

          {/* Role specific feeds */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="glass-panel p-6">
                <h4 className="font-serif italic text-lg text-white mb-4">Upcoming Engagements</h4>
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-3 rounded-lg bg-white/5 border border-white/5">
                    <Calendar className="w-4 h-4 text-blue-400" />
                    <div>
                      <p className="text-xs text-white">Strategy Sync</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">14:00 Today</p>
                    </div>
                  </div>
                </div>
             </div>
             <div className="glass-panel p-6">
                <h4 className="font-serif italic text-lg text-white mb-4">System Alerts</h4>
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-3 rounded-lg bg-orange-400/10 border border-orange-400/20">
                    <Zap className="w-4 h-4 text-orange-400" />
                    <p className="text-[10px] text-orange-200 uppercase tracking-widest font-bold">New Match Identified</p>
                  </div>
                </div>
             </div>
          </div>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-8">
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-panel p-8">
            <div className="flex items-center justify-between mb-8">
              <h3 className="font-serif italic text-xl text-white">
                {profile.role === 'founder' ? 'My Entities' : 'Active Portfolio'}
              </h3>
            </div>
            <div className="space-y-4">
              {userStartups.length > 0 ? (
                userStartups.map(s => (
                  <div key={s.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-blue-500/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20">
                        <Rocket className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">{s.name}</h4>
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">{s.stage}</span>
                      </div>
                    </div>
                    {s.isVerified && <ShieldCheck className="w-4 h-4 text-green-400" />}
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Info className="w-8 h-8 text-white/10 mx-auto mb-2" />
                  <p className="text-slate-600 text-[10px] uppercase tracking-widest font-bold">No Records</p>
                </div>
              )}
            </div>
          </motion.div>

          <div className="glass-panel p-8 bg-blue-600/5 border-blue-500/20">
            <h4 className="font-serif italic text-lg text-white mb-4 flex items-center gap-2">
              <PieIcon className="w-5 h-5 text-blue-400" /> Hub Logic
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed font-light">
              AI analysis is continuous. Your ecosystem position is currently optimized based on recent data snapshots.
            </p>
            <button className="w-full mt-6 py-3 border border-white/10 rounded-xl text-[10px] font-bold text-slate-400 hover:text-white transition-all uppercase tracking-widest">
              Refresh Analysis
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: number | string; icon: React.ReactNode }) {
  return (
    <div className="glass-panel p-6 flex items-center gap-6">
      <div className="w-14 h-14 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">{title}</p>
        <p className="text-3xl font-serif italic text-white">{value}</p>
      </div>
    </div>
  );
}
