import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, addDoc, where, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, Job, Application, Startup } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Briefcase, Plus, Search, Filter, ArrowRight, User, CheckCircle, XCircle, Sparkles, Loader2, MapPin, DollarSign, Clock } from 'lucide-react';

interface Props {
  profile: UserProfile;
}

export default function Careers({ profile }: Props) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [userStartups, setUserStartups] = useState<Startup[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string | null>(null);
  const [showJobModal, setShowJobModal] = useState(false);
  const [screeningId, setScreeningId] = useState<string | null>(null);
  const [analyzingJobId, setAnalyzingJobId] = useState<string | null>(null);
  const [jobAnalysis, setJobAnalysis] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchData();
  }, [profile]);

  async function fetchData() {
    try {
      setLoading(true);
      const jobsSnap = await getDocs(query(collection(db, 'jobs'), where('status', '==', 'open')));
      setJobs(jobsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job)));

      if (profile.role === 'founder') {
        const startupSnap = await getDocs(query(collection(db, 'startups'), where('founderId', '==', profile.uid)));
        setUserStartups(startupSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Startup)));
        
        // Fetch applications for their startups' jobs
        const appsSnap = await getDocs(collection(db, 'applications'));
        setApplications(appsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Application)));
      } else if (profile.role === 'talent') {
        const myAppsSnap = await getDocs(query(collection(db, 'applications'), where('talentId', '==', profile.uid)));
        setApplications(myAppsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Application)));
      }
    } catch (err) {
      console.error("Careers fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  const handleScreenApplication = async (appId: string) => {
    setScreeningId(appId);
    try {
      const app = applications.find(a => a.id === appId);
      const job = jobs.find(j => j.id === app?.jobId);
      const talentRef = doc(db, 'users', app?.talentId || '');
      const talentSnap = await getDoc(talentRef);
      const talentProfile = talentSnap.data() as UserProfile;

      if (!app || !job || !talentProfile) return;

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fnName: 'screenCandidate',
          prompt: `Role: ${job.title}\nDescription: ${job.description}\nCandidate: ${talentProfile.name}\nBio: ${talentProfile.bio}\nSkills: ${talentProfile.skills.join(', ')}\n\nPlease screen this candidate for the role. Provide a score (0-100) and a brief summary of alignment. Return JSON: { "score": number, "summary": "string" }`,
          systemInstruction: "You are an expert technical recruiter."
        })
      });

      const data = await response.json();
      const cleanText = data.text.replace(/```json\n?|\n?```/g, "").trim();
      const aiResult = JSON.parse(cleanText);

      await updateDoc(doc(db, 'applications', appId), {
        aiScreeningScore: aiResult.score,
        aiScreeningSummary: aiResult.summary,
        status: 'reviewing'
      });
      
      fetchData();
    } catch (err) {
      console.error("Screening error:", err);
    } finally {
      setScreeningId(null);
    }
  };

  const handleApply = async (job: Job) => {
    try {
      await addDoc(collection(db, 'applications'), {
        jobId: job.id,
        talentId: profile.uid,
        talentName: profile.name,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      alert(`Applied to ${job.title} at ${job.startupName}`);
      fetchData();
    } catch (err) {
      console.error("Apply error:", err);
    }
  };

  const getAISuggestions = async () => {
    setAiLoading(true);
    try {
      let prompt = "";
      if (profile.role === 'talent') {
        prompt = `Based on my profile: ${JSON.stringify({ name: profile.name, skills: profile.skills, bio: profile.bio })}, suggest which of these open jobs are best for me and why: ${JSON.stringify(jobs.map(j => ({ id: j.id, title: j.title, startup: j.startupName, skills: j.skills })))}. Return a helpful summary in markdown.`;
      } else if (profile.role === 'founder') {
        const talentsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'talent')));
        const talents = talentsSnap.docs.map(d => ({ name: d.data().name, skills: d.data().skills, bio: d.data().bio }));
        prompt = `Based on my startups ${JSON.stringify(userStartups.map(s => ({ name: s.name, description: s.description })))} and my open jobs ${JSON.stringify(jobs.filter(j => userStartups.some(us => us.id === j.startupId)).map(j => ({ title: j.title, skills: j.skills })))}, which of these ecosystem talents should I reach out to?: ${JSON.stringify(talents.slice(0, 10))}. Provide a strategic outreach plan in markdown.`;
      }

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fnName: 'ecosystemMatching',
          prompt,
          systemInstruction: "You are an elite ecosystem talent advisor. Help nodes find the best professional linkages."
        })
      });

      const data = await response.json();
      setAiSuggestions(data.text);
    } catch (err) {
      console.error("AI matching error:", err);
      setAiSuggestions("Ecosystem matching node momentarily offline. Hub analysis suggests manual verification.");
    } finally {
      setAiLoading(false);
    }
  };

  const getJobFitAnalysis = async (job: Job) => {
    setAnalyzingJobId(job.id);
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fnName: 'analyzeJobFit',
          prompt: `Analyze the fit between this talent profile: ${JSON.stringify({ name: profile.name, skills: profile.skills, bio: profile.bio })} and this job opportunity: ${JSON.stringify({ title: job.title, description: job.description, skills: job.skills })}. Why is this a strategic linkage? Summarize in 2 sentences.`,
          systemInstruction: "You are an elite career strategist."
        })
      });
      const data = await response.json();
      setJobAnalysis(prev => ({ ...prev, [job.id]: data.text }));
    } catch (err) {
      console.error("Job analysis error:", err);
    } finally {
      setAnalyzingJobId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-4xl font-serif italic text-white tracking-tight">Ecosystem Careers</h1>
          <p className="text-slate-500 mt-2 font-light">Bridge the talent gap with AI-assisted screening.</p>
        </div>
        {profile.role === 'founder' && (
          <button 
            onClick={() => setShowJobModal(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded-full flex items-center gap-2 font-bold transition-all hover:bg-blue-700 uppercase tracking-widest text-xs"
          >
            <Plus className="w-4 h-4" />
            Post Opportunity
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center gap-4 p-4 glass-panel border-white/5">
            <Search className="w-5 h-5 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search roles, skills, or startups..." 
              className="bg-transparent border-none text-white w-full focus:ring-0 text-sm font-light"
            />
            <Filter className="w-5 h-5 text-slate-500 cursor-pointer hover:text-white" />
          </div>

          <div className="space-y-6">
            {jobs.map(job => (
              <motion.div 
                key={job.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel p-8 group hover:border-blue-500/30 transition-all"
              >
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-2xl font-serif italic text-white group-hover:text-blue-400 transition-colors">{job.title}</h3>
                    <p className="text-blue-500/60 font-bold text-[10px] uppercase tracking-widest mt-1">{job.startupName}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-white/5 text-slate-400 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {job.location}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {job.type}
                    </span>
                  </div>
                </div>

                <p className="text-slate-400 text-sm leading-relaxed mb-8 font-light line-clamp-3">
                  {job.description}
                </p>

                <div className="flex flex-wrap gap-2 mb-8">
                  {job.skills.map(skill => (
                    <span key={skill} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300 text-[10px] uppercase tracking-widest">
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-white/5">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-slate-500 text-xs italic">
                      <DollarSign className="w-4 h-4" />
                      {job.salaryRange || 'Competitive Equity + Salary'}
                    </div>
                    {profile.role === 'talent' && (
                      <button 
                        onClick={() => getJobFitAnalysis(job)}
                        className="text-[9px] text-blue-400 font-bold uppercase tracking-widest hover:underline flex items-center gap-1"
                      >
                        {analyzingJobId === job.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                        AI Fit Analysis
                      </button>
                    )}
                  </div>
                  {profile.role === 'talent' ? (
                    <button 
                      onClick={() => handleApply(job)}
                      disabled={applications.some(a => a.jobId === job.id)}
                      className="px-6 py-2 bg-blue-600/10 text-blue-400 border border-blue-500/20 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all disabled:opacity-50"
                    >
                      {applications.some(a => a.jobId === job.id) ? 'Applied' : 'Apply Now'}
                    </button>
                  ) : (
                    <div className="text-[10px] text-slate-600 uppercase tracking-widest font-bold">
                      {applications.filter(a => a.jobId === job.id).length} Applicants
                    </div>
                  )}
                </div>

                {jobAnalysis[job.id] && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-4 p-4 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-300 italic leading-relaxed"
                  >
                    <p className="flex items-start gap-2">
                       <Zap className="w-3 h-3 mt-0.5 shrink-0" />
                       {jobAnalysis[job.id]}
                    </p>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="space-y-12">
          <div className="glass-panel p-8">
            <h3 className="font-serif italic text-xl text-white mb-8">
              {profile.role === 'founder' ? 'Talent Pipeline' : 'Application Status'}
            </h3>
            
            <div className="space-y-4">
              {applications.length > 0 ? applications.map(app => (
                <div key={app.id} className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-white text-xs font-bold leading-none mb-1">{app.talentName}</p>
                        <p className="text-[9px] text-slate-500 uppercase tracking-widest">{app.status}</p>
                      </div>
                    </div>
                    {profile.role === 'founder' && !app.aiScreeningSummary && (
                      <button 
                        onClick={() => handleScreenApplication(app.id)}
                        disabled={screeningId === app.id}
                        className="p-2 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600 hover:text-white transition-all"
                        title="AI Screen"
                      >
                        {screeningId === app.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      </button>
                    )}
                  </div>

                  {app.aiScreeningSummary && (
                    <div className="p-3 rounded-lg bg-purple-900/10 border border-purple-500/20">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[9px] text-purple-400 uppercase tracking-widest font-bold">AI Screening Result</span>
                        <span className="text-xs font-mono font-bold text-white">{app.aiScreeningScore}%</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed italic line-clamp-2">
                        {app.aiScreeningSummary}
                      </p>
                    </div>
                  )}
                </div>
              )) : (
                <div className="text-center py-12">
                  <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
                    <Briefcase className="w-4 h-4 text-slate-600" />
                  </div>
                  <p className="text-slate-600 text-[10px] uppercase tracking-widest">No Active Pipelines</p>
                </div>
              )}
            </div>
          </div>

          <div className="glass-panel p-8 bg-blue-900/5 border-blue-500/20">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif italic text-lg text-white">AI Hub Matching</h3>
              {aiLoading ? <Loader2 className="w-4 h-4 text-blue-400 animate-spin" /> : <Sparkles className="w-4 h-4 text-purple-400 cursor-pointer hover:scale-110 transition-transform" onClick={getAISuggestions} />}
            </div>
            
            {aiSuggestions ? (
              <div className="text-[10px] text-slate-400 leading-relaxed space-y-2 overflow-y-auto max-h-64 custom-scrollbar pr-2">
                {aiSuggestions.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-slate-500 italic leading-relaxed">
                Click the sparkles to activate the AI Linkage Intelligence layer.
              </p>
            )}

            <button className="w-full mt-8 py-3 bg-white/5 border border-white/10 text-white text-[10px] uppercase tracking-widest font-bold rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2">
              Deep Analysis <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {showJobModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl glass-panel p-10 relative"
          >
             <h2 className="text-3xl font-serif italic text-white mb-8">Post Ecosystem Opportunity</h2>
             <form onSubmit={async (e) => {
               e.preventDefault();
               if (userStartups.length === 0) {
                 alert("Please register your startup in the dashboard before posting opportunities.");
                 return;
               }
               const form = e.target as HTMLFormElement;
               const formData = new FormData(form);
               
               try {
                 await addDoc(collection(db, 'jobs'), {
                   startupId: userStartups[0]?.id,
                   startupName: userStartups[0]?.name,
                   title: formData.get('title'),
                   description: formData.get('description'),
                   type: formData.get('type'),
                   location: formData.get('location'),
                   skills: (formData.get('skills') as string).split(',').map(s => s.trim()),
                   status: 'open',
                   createdAt: new Date().toISOString()
                 });
                 setShowJobModal(false);
                 fetchData();
               } catch (err) {
                 console.error("Create job error:", err);
               }
             }} className="space-y-6">
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Role Title</label>
                  <input name="title" required className="w-full bg-white/5 border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500" placeholder="e.g. Lead Engineer (Solidity)" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Job Type</label>
                    <select name="type" className="w-full bg-white/5 border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500">
                      <option value="full-time">Full-time</option>
                      <option value="contract">Contract</option>
                      <option value="part-time">Part-time</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Location</label>
                    <input name="location" required className="w-full bg-white/5 border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500" placeholder="Remote / City" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Description</label>
                  <textarea name="description" required rows={4} className="w-full bg-white/5 border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500" placeholder="What are the mission-critical tasks?" />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 block">Skills (comma separated)</label>
                  <input name="skills" required className="w-full bg-white/5 border-white/10 rounded-xl text-white py-3 px-4 focus:ring-blue-500" placeholder="React, Node, Web3" />
                </div>
                <div className="flex gap-4 pt-4">
                  <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-full font-bold uppercase tracking-widest text-xs shadow-xl shadow-blue-900/40">Launch Listing</button>
                  <button type="button" onClick={() => setShowJobModal(false)} className="px-8 py-4 bg-white/5 text-slate-400 rounded-full font-bold uppercase tracking-widest text-xs border border-white/10">Cancel</button>
                </div>
             </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
