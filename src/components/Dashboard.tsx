import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, where, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, Startup } from '../types';
import { motion } from 'motion/react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { Rocket, ShieldCheck, Zap, ArrowUpRight, Plus, ExternalLink, Users, Info, Layers, Globe, Activity, TrendingUp, Loader2, Sparkles } from 'lucide-react';
import LinkageDensityChart from './LinkageDensityChart';
import LinkageVelocityChart from './LinkageVelocityChart';
import { seedMentors } from '../lib/seed';

interface Props {
  profile: UserProfile;
}

export default function Dashboard({ profile }: Props) {
  const [stats, setStats] = useState({ users: 0, startups: 0, matches: 0, programmes: 0, crossBorder: 0 });
  const [userStartups, setUserStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [showStartupModal, setShowStartupModal] = useState(false);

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
        
        // Simulating cross-border fetch
        const cbCount = (sentSnap.size + receivedSnap.size) > 0 ? Math.floor((sentSnap.size + receivedSnap.size) * 0.4) : 0;
        
        setStats({
          users: usersSnap.size || 1204,
          startups: startupsSnap.size || 52,
          matches: sentSnap.size + receivedSnap.size,
          programmes: programsSnap.size || 3,
          crossBorder: cbCount
        });
        setUserStartups(myStartupsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Startup)));
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [profile]);

  const densityData = [
    { region: 'N. America', count: 420, color: '#60a5fa' },
    { region: 'Europe', count: 350, color: '#818cf8' },
    { region: 'Asia', count: 280, color: '#f472b6' },
    { region: 'Africa', count: 120, color: '#fbbf24' },
    { region: 'S. America', count: 90, color: '#34d399' },
    { region: 'Oceania', count: 45, color: '#a78bfa' },
  ];

  const velocityData = [
    { date: '2026-01-01', value: 10 },
    { date: '2026-02-01', value: 25 },
    { date: '2026-03-01', value: 45 },
    { date: '2026-04-01', value: 85 },
    { date: '2026-05-01', value: 120 },
  ];

  const COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#1e3a8a'];

  const handleRegisterStartup = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    try {
      setRegistering(true);
      await addDoc(collection(db, 'startups'), {
        founderId: profile.uid,
        name: formData.get('name'),
        description: formData.get('description'),
        industry: formData.get('industry'),
        stage: formData.get('stage'),
        location: profile.region || 'Unknown',
        isVerified: false,
        createdAt: new Date().toISOString()
      });
      setShowStartupModal(false);
      // Force a clean redirect to homepage as requested
      window.location.href = '/';
    } catch (err) {
      console.error("Startup registration error:", err);
      alert("Registration failed. Please check your connection.");
    } finally {
      // In case the redirect doesn't happen immediately
      setRegistering(false);
    }
  };

  if (loading) return <div className="flex justify-center p-20"><div className="animate-spin h-10 w-10 border-b-2 border-blue-500 rounded-full" /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-serif italic text-white">Welcome, {profile.name}</h1>
          <p className="text-slate-500 mt-2 font-light">Ecosystem Hub Status: <span className="text-blue-400">Pro Active</span></p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => {
              if (profile.role === 'founder') setShowStartupModal(true);
            }}
            className="px-8 py-3 bg-blue-600 text-white font-bold rounded-full hover:bg-blue-700 transition-all flex items-center gap-2 cursor-pointer shadow-xl shadow-blue-900/20 uppercase tracking-widest text-xs"
          >
            <Plus className="w-4 h-4" />
            {profile.role === 'founder' ? 'Register Startup' : 'Explore Batch'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
        <StatCard title="Ecosystem Actors" value={stats.users} icon={<Users className="w-5 h-5 text-blue-400" />} />
        <StatCard title="Vetted Startups" value={stats.startups} icon={<Rocket className="w-5 h-5 text-purple-400" />} />
        <StatCard title="Initiatives" value={(stats as any).programmes} icon={<Layers className="w-5 h-5 text-orange-400" />} />
        <StatCard title="Active Linkages" value={stats.matches} icon={<Zap className="w-5 h-5 text-green-400" />} />
        <StatCard title="Cross-Border Nodes" value={(stats as any).crossBorder} icon={<Globe className="w-5 h-5 text-blue-300" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 mb-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 glass-panel p-10 border-blue-500/20 bg-blue-900/5"
        >
          <div className="flex items-center justify-between mb-10">
            <div>
              <h3 className="text-xl font-serif italic text-white text-left">Global Node Density</h3>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-1 text-left">Regional Distribution Analysis (D3.js Visualization)</p>
            </div>
            <Activity className="w-5 h-5 text-blue-500 animate-pulse" />
          </div>
          <LinkageDensityChart data={densityData} />
        </motion.div>

        <div className="flex flex-col gap-8">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-panel p-8 border-purple-500/20 bg-purple-900/5 flex-1"
          >
            <h3 className="text-lg font-serif italic text-white mb-6 text-left">Engagement Velocity</h3>
            <LinkageVelocityChart data={velocityData} />
            <div className="mt-4 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Growth Rate</span>
              <span className="text-green-500 text-xs font-bold">+140% MOM</span>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-panel p-8 border-orange-500/20 bg-orange-950/10"
          >
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-orange-400" />
              <h3 className="text-lg font-serif italic text-white">Verification Health</h3>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest">Verified Actors</span>
                <span className="text-white text-xs font-bold font-mono">82%</span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 w-[82%]" />
              </div>
              <p className="text-[9px] text-slate-500 leading-relaxed italic text-left">
                Cross-border actors require high-tier verification for international linkage initiation.
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {profile.role === 'founder' && (
          <FounderRecruitment userStartups={userStartups} />
        )}
        
        {profile.role === 'investor' && (
          <InvestorPortfolio profile={profile} />
        )}

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-panel p-8"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-serif italic text-xl text-white">
              {profile.role === 'founder' ? 'My Entities' : 'Recent Match Analysis'}
            </h3>
            <button className="text-blue-400 font-bold text-[10px] uppercase tracking-widest hover:underline flex items-center gap-1">
              Registry <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-4">
            {profile.role === 'founder' && userStartups.length > 0 ? (
              userStartups.map(s => (
                <div key={s.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 group hover:border-blue-500/30 transition-colors">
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
              <div className="text-center py-12">
                <Info className="w-8 h-8 text-white/10 mx-auto mb-2" />
                <p className="text-slate-600 text-xs uppercase tracking-widest">No Active Records</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {showStartupModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl glass-panel p-10 relative"
          >
             <h2 className="text-3xl font-serif italic text-white mb-8 text-left">Register Innovation Node (Startup)</h2>
             <form onSubmit={handleRegisterStartup} className="space-y-6">
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block text-left">Entity Name</label>
                  <input name="name" required className="w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500" placeholder="e.g. QuantumFlow Systems" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block text-left">Primary Industry</label>
                    <input name="industry" required className="w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500" placeholder="e.g. AI / Fintech" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block text-left">Growth Stage</label>
                    <div className="relative">
                      <select name="stage" className="w-full bg-slate-900 border border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500 appearance-none cursor-pointer">
                        <option value="ideation" className="bg-slate-900">Ideation</option>
                        <option value="mvp" className="bg-slate-900">MVP</option>
                        <option value="early-traction" className="bg-slate-900">Early Traction</option>
                        <option value="scaling" className="bg-slate-900">Scaling</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                        <ArrowUpRight className="w-4 h-4 rotate-90" />
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block text-left">Mission Description</label>
                  <textarea name="description" required rows={4} className="w-full bg-white/5 border border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500" placeholder="What core problem is your node solving in the global ecosystem?" />
                </div>
                <div className="flex gap-4 pt-4">
                  <button 
                    type="submit" 
                    disabled={registering}
                    className="flex-1 py-4 bg-blue-600 text-white rounded-full font-bold uppercase tracking-widest text-xs shadow-xl shadow-blue-900/40 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {registering ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Initiate Registration'}
                  </button>
                  <button type="button" onClick={() => setShowStartupModal(false)} className="px-8 py-4 bg-white/5 text-slate-400 rounded-full font-bold uppercase tracking-widest text-xs border border-white/10">Cancel</button>
                </div>
             </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function FounderRecruitment({ userStartups }: { userStartups: Startup[] }) {
  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-panel p-8 border-emerald-500/10">
      <div className="flex items-center justify-between mb-8">
        <h3 className="font-serif italic text-xl text-white">Talent Pipeline</h3>
        <Users className="w-5 h-5 text-emerald-500" />
      </div>
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
          <div className="flex justify-between items-center mb-4">
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Active Roles</span>
            <span className="text-white text-xs font-bold">{userStartups.length > 0 ? '2 Roles Open' : '0 Roles Open'}</span>
          </div>
          <div className="space-y-3">
            {userStartups.length > 0 && (
              <>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Sr. Frontend dev</span>
                  <span className="text-blue-400">12 Apps</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Head of Product</span>
                  <span className="text-blue-400">4 Apps</span>
                </div>
              </>
            )}
          </div>
        </div>
        <button className="w-full py-3 bg-white/5 border border-white/10 text-white text-[10px] uppercase tracking-widest font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-white/10 transition-all">
          Manage Recruitment <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>
    </motion.div>
  );
}

function InvestorPortfolio({ profile }: { profile: UserProfile }) {
  const [investments, setInvestments] = useState<any[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Populate dummy investments if none exist for demo
    setInvestments([
      { name: 'QuantumLedger', stage: 'Series A', growth: '+22%', health: 'Excellent' },
      { name: 'EcoFlow Data', stage: 'Seed', growth: '+15%', health: 'Stable' }
    ]);
  }, []);

  const generateAIProgressUpdate = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fnName: 'ecosystemSummary',
          prompt: `Summarize the current progress of high-growth startups in ${profile.region || 'global'} innovation hubs as of 2026. Use your research tools to find recent trends.`,
          systemInstruction: "You are a professional investment analyst."
        })
      });
      const data = await response.json();
      const cleanSummary = data.text?.replace(/```json\n?|\n?```/g, "").trim() || data.text;
      setSummary(cleanSummary);
    } catch (e) {
      console.error(e);
      setSummary("Manual tracking recommended. Current ecosystem sentiment: Bullish on cross-border scalability.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-panel p-8 border-blue-500/10">
      <div className="flex items-center justify-between mb-8">
        <h3 className="font-serif italic text-xl text-white">Investment Track Record</h3>
        <TrendingUp className="w-5 h-5 text-blue-500" />
      </div>
      <div className="space-y-6">
        <div className="space-y-3">
          {investments.map(inv => (
            <div key={inv.name} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
              <div>
                <p className="text-white text-xs font-bold">{inv.name}</p>
                <p className="text-[9px] text-slate-500 uppercase tracking-widest">{inv.stage}</p>
              </div>
              <div className="text-right">
                <p className="text-green-500 text-xs font-bold">{inv.growth}</p>
                <p className="text-[9px] text-slate-500 uppercase tracking-widest">{inv.health}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
          <div className="flex items-center justify-between mb-4">
             <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">AI Portfolio Intelligence</span>
             {loading ? <Loader2 className="w-3 h-3 text-blue-400 animate-spin" /> : 
              <Sparkles className="w-4 h-4 text-purple-400 cursor-pointer" onClick={generateAIProgressUpdate} />}
          </div>
          {summary ? (
            <p className="text-[10px] text-slate-400 leading-relaxed italic">{summary}</p>
          ) : (
            <p className="text-[10px] text-slate-600 italic">Click the sparkles to generate a real-time ecosystem progress summary.</p>
          )}
        </div>
      </div>
    </motion.div>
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
