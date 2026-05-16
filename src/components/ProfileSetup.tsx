import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, UserRole } from '../types';
import { Check, ArrowRight, User as UserIcon, Briefcase, Users, Zap, ShieldCheck } from 'lucide-react';

interface Props {
  user: User;
  existingProfile: UserProfile | null;
  onComplete: (profile: UserProfile) => void;
}

export default function ProfileSetup({ user, existingProfile, onComplete }: Props) {
  const navigate = useNavigate();
  const [role, setRole] = useState<UserRole>(existingProfile?.role || 'founder');
  const [name, setName] = useState(existingProfile?.name || user.displayName || '');
  const [bio, setBio] = useState(existingProfile?.bio || '');
  const [skills, setSkills] = useState(existingProfile?.skills?.join(', ') || '');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [previewData, setPreviewData] = useState<{ name: string; bio: string; skills: string[] } | null>(null);

  const handleAutofill = async () => {
    if (!githubUrl && !linkedinUrl) return;
    console.log("Starting autofill for:", { githubUrl, linkedinUrl });
    setAutofilling(true);
    setPreviewData(null);
    try {
      const response = await fetch('/api/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ githubUrl, linkedinUrl })
      });
      console.log("Autofill response status:", response.status);
      if (response.ok) {
        const data = await response.json();
        console.log("Autofill data received:", data);
        setPreviewData(data);
      } else {
        const errData = await response.json();
        console.error("Autofill API error:", errData);
        if (errData.error?.includes("quota") || errData.error?.includes("429")) {
          alert("AI Quota limit reached. I've generated a template based on your links - please review and edit below.");
          // Create dummy extraction so they can still see something
          setPreviewData({
            name: githubUrl?.split('/').pop()?.replace(/[-_]/g, ' ') || "Ecosystem Hub Member",
            bio: "Profile auto-node generated. Analysis temporarily paused due to ecosystem demand.",
            skills: ["Innovation", "Technology"]
          });
        } else {
          alert(`AI analysis failed: ${errData.error || 'Unknown error'}`);
        }
      }
    } catch (error) {
      console.error("Autofill fetch failed:", error);
      alert("System connection error. Please try again later.");
    } finally {
      setAutofilling(false);
    }
  };

  const applyPreview = () => {
    if (!previewData) return;
    if (previewData.name) setName(previewData.name);
    if (previewData.bio) setBio(previewData.bio);
    if (previewData.skills) setSkills(previewData.skills.join(', '));
    setPreviewData(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const profileData: UserProfile = {
      uid: user.uid,
      name,
      email: user.email || '',
      role,
      bio,
      skills: skills.split(',').map(s => s.trim()).filter(s => s !== ''),
      interests: [],
      isVerified: false,
      createdAt: existingProfile?.createdAt || new Date().toISOString(),
      githubUrl,
      linkedinUrl,
      specialties: role === 'mentor' ? skills.split(',').map(s => s.trim()) : undefined,
    };

    try {
      await setDoc(doc(db, 'users', user.uid), profileData);
      onComplete(profileData);
      // After a successful profile initialization, land the user on Discovery to find mentors
      try { navigate('/discovery'); } catch (_) { /* ignore navigation errors in tests */ }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel p-10 mt-10"
      >
        <h2 className="text-3xl font-serif italic text-white mb-2">Ecosystem Credentials</h2>
        <p className="text-slate-500 mb-10 font-light italic">Complete your profile to enable automated linkage verification.</p>

        <form onSubmit={handleSubmit} className="space-y-10">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-6 uppercase tracking-[0.2em]">Select Your Node Role</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <RoleButton 
                active={role === 'founder'} 
                onClick={() => setRole('founder')}
                icon={<Briefcase className="w-5 h-5" />}
                title="Founder"
              />
              <RoleButton 
                active={role === 'investor'} 
                onClick={() => setRole('investor')}
                icon={<Users className="w-5 h-5" />}
                title="Investor"
              />
              <RoleButton 
                active={role === 'talent'} 
                onClick={() => setRole('talent')}
                icon={<UserIcon className="w-5 h-5" />}
                title="Talent"
              />
              <RoleButton 
                active={role === 'mentor'} 
                onClick={() => setRole('mentor')}
                icon={<Zap className="w-5 h-5" />}
                title="Mentor"
              />
              <RoleButton 
                active={role === 'incubator'} 
                onClick={() => setRole('incubator')}
                icon={<ShieldCheck className="w-5 h-5" />}
                title="Cradle"
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            {role === 'mentor' && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Mentorship Domains</label>
                <input
                  type="text"
                  className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                  placeholder="GTM Strategy, Raising Seed, Tech Architecture..."
                  onChange={(e) => setSkills(e.target.value)} // Reusing skills field for mentor specialties
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">GitHub Repository Link</label>
                <div className="relative">
                  <input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                    placeholder="https://github.com/yourusername"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20">
                    <Zap className="w-4 h-4" />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">LinkedIn Identity URL</label>
                <div className="relative">
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                    placeholder="https://linkedin.com/in/yourprofile"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAutofill}
              disabled={autofilling || (!githubUrl && !linkedinUrl)}
              className="w-full py-3 border border-dashed border-white/10 rounded-xl text-[10px] font-bold text-slate-400 hover:text-white hover:border-white/30 transition-all uppercase tracking-[0.2em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-30"
            >
              <Zap className={`w-3 h-3 ${autofilling ? 'animate-pulse' : ''}`} />
              {autofilling ? "Ecosystem Intelligence Analyzing..." : "Autofill Node Credentials with AI"}
            </button>

            <AnimatePresence>
              {previewData && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-blue-600/10 border border-blue-500/30 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-2">
                        <Zap className="w-3 h-3 text-blue-400" />
                        Extracted AI Insights
                      </h4>
                      <button 
                        type="button"
                        onClick={() => setPreviewData(null)}
                        className="text-[10px] text-slate-500 hover:text-white"
                      >
                        Discard
                      </button>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <p className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">Name</p>
                        <p className="text-sm text-white">{previewData.name}</p>
                      </div>
                      <div>
                        <p className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">Suggested Bio</p>
                        <p className="text-xs text-white italic font-light">"{previewData.bio}"</p>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        {previewData.skills.map((s, i) => (
                          <span key={i} className="px-2 py-1 bg-white/5 rounded-md text-[9px] text-slate-300 font-mono">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={applyPreview}
                      className="w-full py-2 bg-blue-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-blue-600 transition-all cursor-pointer"
                    >
                      Apply to My Profile
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Full Identity Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Ecosystem Narrative / Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all h-32 text-sm italic font-light"
                placeholder="How do you add value to the Innovation Hub?"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Core Competencies (Comma separated)</label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                placeholder="React, Growth, AI, Protocol Design..."
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-5 bg-blue-600 text-white font-bold rounded-full hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-2xl shadow-blue-900/40 uppercase tracking-widest text-xs"
          >
            {loading ? "Syncing..." : "Initialize Profile"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
}

function RoleButton({ active, onClick, icon, title }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-6 rounded-2xl border transition-all flex flex-col items-center gap-3 cursor-pointer relative overflow-hidden ${
        active ? 'border-blue-500 bg-blue-500/10' : 'border-white/5 bg-white/5 hover:bg-white/10'
      }`}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${active ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-500'}`}>
        {icon}
      </div>
      <span className={`text-xs font-bold uppercase tracking-widest ${active ? 'text-white' : 'text-slate-500'}`}>{title}</span>
      {active && <div className="absolute top-2 right-2 text-blue-400"><Check className="w-3 h-3" /></div>}
    </button>
  );
}
