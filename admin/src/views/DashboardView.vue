<script setup>
import { ref, onMounted, computed } from 'vue'
import { useFirestore } from '../composables/useFirestore'
import { useGemini } from '../composables/useGemini'
import StatCard from '../components/StatCard.vue'
import GeminiInsightPanel from '../components/GeminiInsightPanel.vue'
import { 
  Users, 
  Clock, 
  Link as LinkIcon, 
  UserX, 
  Zap, 
  ArrowRight,
  TrendingUp,
  Mail,
  Activity
} from 'lucide-vue-next'
import { where } from 'firebase/firestore'

const { getCollectionOnce, useCollection } = useFirestore()
const { analyzeEcosystemHealth, loading: geminiLoading, error: geminiError } = useGemini()

const stats = ref({
  totalUsers: 0,
  pendingApprovals: 0,
  activeLinkages: 0,
  inactiveMentors: 0,
  activeProgrammes: 0
})

const healthReport = ref(null)
const recentEvents = useCollection('linkage_events', [/* orderBy('timestamp', 'desc'), limit(10) */])

onMounted(async () => {
  // Fetch real count from Firestore
  const users = await getCollectionOnce('users')
  const linkages = await getCollectionOnce('linkages')
  const mentors = await getCollectionOnce('mentors')
  const programmes = await getCollectionOnce('programmes')
  
  stats.value = {
    totalUsers: users.length,
    pendingApprovals: users.filter(u => !u.isVerified).length,
    activeLinkages: linkages.filter(l => l.status === 'active').length,
    inactiveMentors: mentors.filter(m => m.status === 'inactive').length,
    activeProgrammes: programmes.filter(p => p.status === 'active').length
  }
})

async function generateReport() {
  healthReport.value = await analyzeEcosystemHealth(stats.value)
}

function getQualityColor(score) {
  if (score >= 70) return 'text-emerald-400'
  if (score >= 40) return 'text-amber-400'
  return 'text-red-400'
}
</script>

<template>
  <div class="p-8 space-y-8 max-w-7xl mx-auto">
    <!-- Header -->
    <div class="flex items-end justify-between">
      <div>
        <h2 class="text-3xl font-serif italic font-medium tracking-tight mb-2">Overview Command Centre</h2>
        <p class="text-slate-500 text-sm">Real-time ecosystem metrics and AI performance monitoring.</p>
      </div>
      <div class="flex items-center gap-3">
        <div class="px-3 py-1.5 glass-card bg-emerald-500/5 border-emerald-500/20 flex items-center gap-2">
          <div class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span class="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Ecosystem Live</span>
        </div>
      </div>
    </div>

    <!-- Stat Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      <StatCard 
        label="Total Members" 
        :value="stats.totalUsers" 
        :icon="Users" 
        color="blue"
        trend="+12% MoM"
      />
      <StatCard 
        label="Pending Approvals" 
        :value="stats.pendingApprovals" 
        :icon="Clock" 
        color="amber"
      />
      <StatCard 
        label="Active Linkages" 
        :value="stats.activeLinkages" 
        :icon="LinkIcon" 
        color="emerald"
        trend="86% match quality"
      />
      <StatCard 
        label="At-Risk Mentors" 
        :value="stats.inactiveMentors" 
        :icon="UserX" 
        color="red"
      />
      <StatCard 
        label="Active Programmes" 
        :value="stats.activeProgrammes" 
        :icon="Zap" 
        color="purple"
      />
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Activity Feed -->
      <div class="lg:col-span-2 space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
            <Activity :size="16" /> Node Interaction Feed
          </h3>
          <router-link to="/matches" class="text-[10px] font-bold text-blue-400 hover:underline uppercase tracking-widest">View All Linkages</router-link>
        </div>

        <div class="glass-card divide-y divide-white/5">
          <div v-if="recentEvents.length === 0" class="p-12 text-center text-slate-600">
            <Clock :size="32" class="mx-auto mb-4 opacity-20" />
            <p class="text-xs font-bold uppercase tracking-widest">No recent interaction events recorded.</p>
          </div>
          <div v-for="event in recentEvents" :key="event.id" class="p-4 hover:bg-white/[0.01] transition-all flex items-center justify-between">
            <div class="flex items-center gap-4">
              <div class="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center">
                <LinkIcon :size="16" class="text-slate-400" />
              </div>
              <div>
                <p class="text-sm font-bold">{{ event.eventType }}</p>
                <p class="text-[10px] text-slate-500 leading-relaxed">{{ event.description }}</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-xs font-bold" :class="getQualityColor(event.qualityScore)">
                {{ event.qualityScore }}<span class="text-[9px] opacity-50 uppercase ml-1">Score</span>
              </p>
              <p class="text-[9px] text-slate-600 font-medium">
                {{ new Date(event.timestamp?.toDate ? event.timestamp.toDate() : event.timestamp).toLocaleTimeString() }}
              </p>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <router-link to="/approvals" class="glass-card p-4 flex items-center justify-between group hover:border-blue-500/40">
            <div class="flex items-center gap-3">
              <CheckCircle :size="18" class="text-blue-400" />
              <span class="text-xs font-bold uppercase tracking-wider">Review Approvals</span>
            </div>
            <ArrowRight :size="14" class="text-slate-600 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
          </router-link>
          <router-link to="/matches" class="glass-card p-4 flex items-center justify-between group hover:border-purple-500/40">
            <div class="flex items-center gap-3">
              <Sparkles :size="18" class="text-purple-400" />
              <span class="text-xs font-bold uppercase tracking-wider">AI Match Check</span>
            </div>
            <ArrowRight :size="14" class="text-slate-600 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" />
          </router-link>
          <router-link to="/mentors" class="glass-card p-4 flex items-center justify-between group hover:border-emerald-500/40">
            <div class="flex items-center gap-3">
              <Mail :size="18" class="text-emerald-400" />
              <span class="text-xs font-bold uppercase tracking-wider">Re-engage Mentors</span>
            </div>
            <ArrowRight :size="14" class="text-slate-600 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
          </router-link>
        </div>
      </div>

      <!-- AI Summary Sidebar -->
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold uppercase tracking-widest text-slate-500">Gemini Strategy</h3>
          <button 
            @click="generateReport"
            class="px-3 py-1 bg-blue-600/10 border border-blue-500/20 rounded text-[9px] font-bold text-blue-400 uppercase tracking-widest hover:bg-blue-600/20 transition-all"
            :disabled="geminiLoading"
          >
            {{ geminiLoading ? 'Generating...' : 'Refresh AI View' }}
          </button>
        </div>

        <GeminiInsightPanel 
          title="Ecosystem Health Report"
          :insight="healthReport"
          :loading="geminiLoading"
          :error="geminiError"
        />

        <div class="glass-card p-6 bg-gradient-to-br from-blue-600/10 to-purple-600/10 border-blue-500/20">
          <h4 class="text-[10px] font-bold text-blue-400 uppercase tracking-[0.2em] mb-4">Strategic Advisory</h4>
          <p class="text-xs text-slate-400 leading-relaxed italic">
            "Malaysia is currently seeing a 40% surge in AgriTech-FinTech convergence. We recommend accelerating linkages in the Northern Corridor to capture scaling DTC e-commerce nodes."
          </p>
          <div class="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
            <span class="text-[9px] text-slate-600 font-bold uppercase tracking-tighter">Source: Gemini 3.1 Reasoning</span>
            <div class="w-1.5 h-1.5 rounded-full bg-blue-400"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
