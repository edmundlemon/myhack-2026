import React from 'react';
import { motion } from 'motion/react';
import { UserProfile, Perk } from '../types';
import { Zap, Cloud, Globe, Shield, CreditCard, ExternalLink, Gift, Search } from 'lucide-react';

interface Props {
  profile: UserProfile;
}

const PERKS: Perk[] = [
  {
    id: '1',
    title: 'Google Cloud Credits',
    provider: 'Google for Startups',
    description: 'Up to $200,000 in Google Cloud credits for eligible scaling startups in the Hub.',
    category: 'cloud',
    value: '$200k',
    link: '#',
    allowedRoles: ['founder']
  },
  {
    id: '2',
    title: 'Hub Global Coworking',
    provider: 'Ecosystem Hub',
    description: 'Access to premium workspace in 12 global cities (London, SG, NYC, Berlin etc).',
    category: 'workspace',
    value: 'Free Access',
    link: '#',
    allowedRoles: ['founder', 'talent', 'investor']
  },
  {
    id: '3',
    title: 'Legal Blueprinting',
    provider: 'LexEcosystem',
    description: 'Standardized cross-border legal templates for hiring and fund-raising.',
    category: 'legal',
    value: '$5k Value',
    link: '#',
    allowedRoles: ['founder', 'investor']
  },
  {
    id: '4',
    title: 'Digital Identity Verification',
    provider: 'Hub Protocol',
    description: 'Automated KYC/KYB for your startup members and international partners.',
    category: 'other',
    value: 'Embedded',
    link: '#',
    allowedRoles: ['founder', 'talent']
  }
];

export default function EcosystemPerks({ profile }: Props) {
  const filteredPerks = PERKS.filter(p => p.allowedRoles.includes(profile.role));

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'cloud': return <Cloud className="w-5 h-5 text-blue-400" />;
      case 'workspace': return <Globe className="w-5 h-5 text-emerald-400" />;
      case 'legal': return <Shield className="w-5 h-5 text-purple-400" />;
      case 'marketing': return <Zap className="w-5 h-5 text-orange-400" />;
      default: return <Gift className="w-5 h-5 text-slate-400" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-[10px] uppercase tracking-widest font-bold mb-6">
          Reserved for Verified Nodes
        </div>
        <h1 className="text-5xl font-serif italic text-white tracking-tight leading-tight">Ecosystem Rewards & <br/><span className="text-blue-500">Incentive Layer</span></h1>
        <p className="text-slate-500 mt-4 max-w-2xl font-light text-lg">Exclusive benefits unlocked for active participants in the innovation hub.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
        <div className="p-8 glass-panel border-white/5 flex flex-col items-center justify-center text-center">
          <CreditCard className="w-8 h-8 text-slate-600 mb-4" />
          <p className="text-2xl font-serif italic text-white">$215k+</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">Potential Value Unlock</p>
        </div>
        <div className="p-8 glass-panel border-white/5 flex flex-col items-center justify-center text-center">
          <Globe className="w-8 h-8 text-slate-600 mb-4" />
          <p className="text-2xl font-serif italic text-white">42</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">Active Partners</p>
        </div>
        <div className="p-8 glass-panel border-white/5 flex flex-col items-center justify-center text-center">
          <Zap className="w-8 h-8 text-slate-600 mb-4" />
          <p className="text-2xl font-serif italic text-white">Instant</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">Activation Speed</p>
        </div>
        <div className="p-8 glass-panel border-white/5 flex flex-col items-center justify-center text-center">
          <Shield className="w-8 h-8 text-slate-600 mb-4" />
          <p className="text-2xl font-serif italic text-white">Verified</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">Node Requirement</p>
        </div>
      </div>

      <div className="mb-12 flex items-center justify-between border-b border-white/10 pb-8">
        <div className="flex gap-8">
          {['All Benefits', 'Infrastructure', 'Workspace', 'Growth'].map(tab => (
            <button key={tab} className="text-xs uppercase tracking-widest font-bold text-white hover:text-blue-400 transition-colors cursor-pointer">
              {tab}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search perks..." 
            className="bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-blue-500 w-64"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredPerks.map((perk, index) => (
          <motion.div 
            key={perk.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass-panel p-10 flex flex-col md:flex-row gap-10 group hover:bg-white/5 transition-colors"
          >
            <div className="md:w-1/4">
              <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
                {getCategoryIcon(perk.category)}
              </div>
              <div className="text-[10px] uppercase tracking-[0.2em] font-bold text-blue-500 mb-2">{perk.value}</div>
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-600">{perk.provider}</div>
            </div>
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-2xl font-serif italic text-white mb-4 group-hover:text-blue-400 transition-colors tracking-tight">
                  {perk.title}
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed font-light mb-8">
                  {perk.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-6 border-t border-white/5">
                <div className="flex gap-2">
                  {perk.allowedRoles.map(role => (
                    <span key={role} className="text-[9px] uppercase tracking-widest text-slate-600 font-bold px-2 py-1 bg-white/5 rounded">
                      {role}
                    </span>
                  ))}
                </div>
                <button className="flex items-center gap-2 text-white text-[10px] uppercase tracking-widest font-bold hover:gap-3 transition-all">
                  Claim Benefit <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-24 p-16 glass-panel text-center bg-gradient-to-br from-blue-900/10 to-purple-900/10 border-blue-500/20">
        <h2 className="text-4xl font-serif italic text-white mb-8">Want to become a Perk Partner?</h2>
        <p className="text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed font-light">
          Contribute to the growth of the next generation of global startups. 
          Get your products in front of thousands of verified founders and tech talent.
        </p>
        <button className="px-10 py-4 bg-white text-black font-bold rounded-full uppercase tracking-widest text-xs hover:bg-slate-200 transition-all cursor-pointer">
          Apply to Participate
        </button>
      </div>
    </div>
  );
}
