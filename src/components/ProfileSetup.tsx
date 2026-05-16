import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, UserRole } from '../types';
import { Check, ArrowRight, User as UserIcon, Briefcase, Users, Zap, ShieldCheck, GraduationCap } from 'lucide-react';

interface Props {
  user: User;
  existingProfile: UserProfile | null;
  onComplete: (profile: UserProfile) => void;
}

export default function ProfileSetup({ user, existingProfile, onComplete }: Props) {
  const [role, setRole] = useState<UserRole>(existingProfile?.role || 'founder');
  const [name, setName] = useState(existingProfile?.name || user.displayName || '');
  const [bio, setBio] = useState(existingProfile?.bio || '');
  const [skills, setSkills] = useState(existingProfile?.skills?.join(', ') || '');
  const [region, setRegion] = useState(existingProfile?.region || '');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [expertise, setExpertise] = useState(existingProfile?.expertise?.join(', ') || '');
  const [experienceYears, setExperienceYears] = useState(existingProfile?.experienceYears?.toString() || '');
  const [mentorshipFocus, setMentorshipFocus] = useState(existingProfile?.mentorshipFocus || '');
  const [investedPortfolios, setInvestedPortfolios] = useState(existingProfile?.investedPortfolios?.join(', ') || '');
  const [investmentThesis, setInvestmentThesis] = useState(existingProfile?.investmentThesis || '');
  const [loading, setLoading] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [previewData, setPreviewData] = useState<{ name: string; bio: string; skills: string[] } | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        // Simple logic to map lat/long to regions
        let detectedRegion = 'global';
        if (latitude > 15 && longitude < -30) detectedRegion = 'north-america';
        else if (latitude > 35 && longitude > -30 && longitude < 45) detectedRegion = 'europe';
        else if (latitude > 0 && longitude > 45) detectedRegion = 'asia';
        else if (latitude < 35 && latitude > -35 && longitude > -20 && longitude < 50) detectedRegion = 'africa';
        else if (latitude < 15 && longitude < -30) detectedRegion = 'south-america';
        else if (latitude < 0 && longitude > 110) detectedRegion = 'oceania';
        
        setRegion(detectedRegion);
      }, (error) => {
        console.warn("Geolocation failed or denied:", error);
      });
    }
  }, []);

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

    const rawProfile: Record<string, any> = {
      uid: user.uid,
      name,
      email: user.email || '',
      role,
      bio,
      skills: skills.split(',').map((s: string) => s.trim()).filter((s: string) => s !== ''),
      expertise: role === 'mentor' ? expertise.split(',').map((s: string) => s.trim()).filter((s: string) => s !== '') : undefined,
      experienceYears: role === 'mentor' ? (parseInt(experienceYears) || undefined) : undefined,
      mentorshipFocus: role === 'mentor' ? mentorshipFocus : undefined,
      investedPortfolios: role === 'investor' ? investedPortfolios.split(',').map((s: string) => s.trim()).filter((s: string) => s !== '') : undefined,
      investmentThesis: role === 'investor' ? investmentThesis : undefined,
      interests: [],
      region,
      isVerified: false,
      createdAt: existingProfile?.createdAt || new Date().toISOString(),
    };

    // Remove any keys with undefined values because Firestore rejects undefined fields
    const profileData: UserProfile = Object.fromEntries(
      Object.entries(rawProfile).filter(([_key, value]) => value !== undefined)
    ) as UserProfile;

    try {
      const userRef = doc(db, 'users', user.uid);
      const existing = await getDoc(userRef);

      if (existing.exists()) {
        // For updates, Firestore rules restrict which fields may be changed.
        // Only send allowed update keys to avoid permission rejection.
        const allowedUpdateKeys = ['name', 'bio', 'skills', 'region', 'country', 'githubUrl', 'linkedinUrl', 'avatarUrl', 'expertise', 'experienceYears', 'mentorshipFocus'];
        const updatePayload: Record<string, any> = {};
        for (const k of allowedUpdateKeys) {
          if ((profileData as any)[k] !== undefined) updatePayload[k] = (profileData as any)[k];
        }
        await updateDoc(userRef, updatePayload);
        onComplete({ ...(existing.data() as any), ...updatePayload } as UserProfile);
      } else {
        await setDoc(userRef, profileData);
        onComplete(profileData);
      }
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <RoleButton 
                active={role === 'founder'} 
                onClick={() => setRole('founder')}
                icon={<Briefcase className="w-4 h-4" />}
                title="Founder"
              />
              <RoleButton 
                active={role === 'investor'} 
                onClick={() => setRole('investor')}
                icon={<Users className="w-4 h-4" />}
                title="Investor"
              />
              <RoleButton 
                active={role === 'talent'} 
                onClick={() => setRole('talent')}
                icon={<UserIcon className="w-4 h-4" />}
                title="Talent"
              />
              <RoleButton 
                active={role === 'mentor'} 
                onClick={() => setRole('mentor')}
                icon={<GraduationCap className="w-4 h-4" />}
                title="Mentor"
              />
            </div>
          </div>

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
              <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Growth Region (Node Location)</label>
              <select
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 transition-all appearance-none"
              >
                <option value="" className="bg-slate-900">Select Region</option>
                <option value="north-america" className="bg-slate-900">North America</option>
                <option value="europe" className="bg-slate-900">Europe</option>
                <option value="asia" className="bg-slate-900">Asia</option>
                <option value="africa" className="bg-slate-900">Africa</option>
                <option value="south-america" className="bg-slate-900">South America</option>
                <option value="oceania" className="bg-slate-900">Oceania</option>
              </select>
            </div>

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

            {role === 'mentor' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-6 pt-4 border-t border-white/5">
                <h4 className="text-[10px] font-bold text-blue-400 uppercase tracking-[0.2em]">Mentorship Alignment</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Expertise Areas</label>
                    <input
                      type="text"
                      value={expertise}
                      onChange={(e) => setExpertise(e.target.value)}
                      className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                      placeholder="GTM, Series A, Technical Arch"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Years of Experience</label>
                    <input
                      type="number"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                      placeholder="e.g. 15"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Mentorship Focus</label>
                  <input
                    type="text"
                    value={mentorshipFocus}
                    onChange={(e) => setMentorshipFocus(e.target.value)}
                    className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                    placeholder="e.g. Helping seed-stage founders scale engineering teams"
                  />
                </div>
              </motion.div>
            )}

            {role === 'investor' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-6 pt-4 border-t border-white/5">
                <h4 className="text-[10px] font-bold text-purple-400 uppercase tracking-[0.2em]">Investment Portfolio Context</h4>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Previous Investments (Comma separated Names)</label>
                  <input
                    type="text"
                    value={investedPortfolios}
                    onChange={(e) => setInvestedPortfolios(e.target.value)}
                    className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all text-sm"
                    placeholder="QuantumLedger, X-Secure, PayNode"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-widest">Investment Thesis</label>
                  <textarea
                    value={investmentThesis}
                    onChange={(e) => setInvestmentThesis(e.target.value)}
                    className="w-full px-5 py-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-blue-500/50 outline-hidden transition-all h-24 text-sm font-light"
                    placeholder="e.g. Seeking high-growth AI nodes in South East Asia with strong technical moats."
                  />
                </div>
              </motion.div>
            )}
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
