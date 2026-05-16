import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { onAuthStateChanged, User, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Rocket, Users, Briefcase, Zap, LogOut, Search, User as UserIcon, Heart } from 'lucide-react';
import { UserProfile } from './types';
import { seedMentors } from './lib/seed';

// Components
import Dashboard from './components/Dashboard';
import ProfileSetup from './components/ProfileSetup';
import Discovery from './components/Discovery';
import Matches from './components/Matches';
import Programmes from './components/Programmes';
import Careers from './components/Careers';
import EcosystemPerks from './components/EcosystemPerks';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Auto-seed if database is empty (check for first seed mentor)
        const checkSeed = async () => {
          const mentorSnap = await getDoc(doc(db, 'users', 'mentor_1'));
          if (!mentorSnap.exists()) {
            seedMentors();
          }
        };
        checkSeed();

        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0B]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-[#0A0A0B]">
        {user && profile && (
          <nav className="h-16 border-b border-white/10 flex items-center justify-between px-8 bg-[#0D0D0F] sticky top-0 z-50">
            <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
              <Link to="/" className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-lg"></div>
                <span className="font-serif text-xl text-white tracking-tight italic">Connect <span className="text-blue-400">2026</span></span>
              </Link>
              
              <div className="flex items-center gap-8 text-[11px] uppercase tracking-[0.15em]">
                <NavLink to="/discovery" icon={<Search className="w-4 h-4" />} label="Hub" />
                <NavLink to="/careers" icon={<Briefcase className="w-4 h-4" />} label="Careers" />
                <NavLink to="/perks" icon={<Zap className="w-4 h-4" />} label="Perks" />
                <NavLink to="/matches" icon={<Heart className="w-4 h-4" />} label="Matches" />
                <button
                  onClick={handleLogout}
                  className="p-2 text-white/40 hover:text-red-500 transition-colors cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
                <Link to="/profile" className="flex items-center gap-2 pl-6 border-l border-white/10">
                  <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <UserIcon className="w-4 h-4 text-white/40" />
                    )}
                  </div>
                </Link>
              </div>
            </div>
          </nav>
        )}

        <main className="flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={
                !user ? <Home onLogin={handleLogin} /> : 
                !profile ? <Navigate to="/profile" replace /> : <Dashboard profile={profile} />
              } />
              <Route path="/profile" element={
                user ? <ProfileSetup user={user} existingProfile={profile} onComplete={(p) => setProfile(p)} /> : <Navigate to="/" replace />
              } />
              <Route path="/discovery" element={
                user && profile ? <Discovery profile={profile} /> : <Navigate to="/" replace />
              } />
              <Route path="/programmes" element={
                user && profile ? <Programmes profile={profile} /> : <Navigate to="/" replace />
              } />
              <Route path="/matches" element={
                user && profile ? <Matches profile={profile} /> : <Navigate to="/" replace />
              } />
              <Route path="/careers" element={
                user && profile ? <Careers profile={profile} /> : <Navigate to="/" replace />
              } />
              <Route path="/perks" element={
                user && profile ? <EcosystemPerks profile={profile} /> : <Navigate to="/" replace />
              } />
            </Routes>
          </AnimatePresence>
        </main>
      </div>
    </Router>
  );
}

function NavLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-white/50 hover:text-blue-400 transition-colors">
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}

function Home({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 py-20 bg-[#0A0A0B]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-4xl"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-blue-400 text-[10px] uppercase tracking-widest font-bold mb-10">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          Gemini 3.1 Pro Active
        </div>
        <h1 className="text-6xl sm:text-8xl font-serif italic text-white mb-8 leading-[1.1] tracking-tight">
          Intelligent Ecosystem <br/><span className="text-blue-500">Automation</span>.
        </h1>
        <p className="text-lg text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed font-light">
          Redefining innovation linkages through AI. Automated verification, 
          intelligent matching, and regional market access justifications.
        </p>
        <div className="flex flex-col sm:row items-center justify-center gap-6">
          <button
            onClick={onLogin}
            className="px-10 py-4 bg-blue-600 text-white font-bold rounded-full hover:bg-blue-700 transition-all hover:scale-105 shadow-2xl shadow-blue-900/20 text-sm uppercase tracking-widest cursor-pointer"
          >
            Authenticate with Google
          </button>
          <button className="px-10 py-4 bg-white/5 text-white font-bold rounded-full border border-white/10 hover:bg-white/10 transition-all text-sm uppercase tracking-widest cursor-pointer">
            Protocol Docs
          </button>
        </div>
      </motion.div>

      <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full">
        <FeatureCard 
          icon={<Rocket className="w-6 h-6 text-orange-500" />}
          title="For Founders"
          desc="Find investors who truly understand your vision and talent that can build it."
        />
        <FeatureCard 
          icon={<Briefcase className="w-6 h-6 text-blue-500" />}
          title="For Investors"
          desc="Access a filtered pool of legitimate, high-growth startups verified by AI."
        />
        <FeatureCard 
          icon={<Users className="w-6 h-6 text-green-500" />}
          title="For Talent"
          desc="Connect with the most innovative companies and help build the future."
        />
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string, desc: string }) {
  return (
    <div className="p-8 glass-panel hover:bg-white/10 transition-colors">
      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-6 border border-white/10">
        {icon}
      </div>
      <h3 className="text-xl font-serif italic mb-3 text-white">{title}</h3>
      <p className="text-slate-400 leading-relaxed font-light text-sm">{desc}</p>
    </div>
  );
}
