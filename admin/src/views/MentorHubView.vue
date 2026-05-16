<script setup>
import { ref, onMounted, computed } from 'vue'
import { useFirestore } from '../composables/useFirestore'
import { useGemini } from '../composables/useGemini'
import MentorCard from '../components/MentorCard.vue'
import GeminiInsightPanel from '../components/GeminiInsightPanel.vue'
import { 
  Users, 
  UserPlus, 
  TrendingUp, 
  AlertTriangle,
  Archive,
  BarChart3,
  Loader2,
  X,
  Search,
  Filter
} from 'lucide-vue-next'
import { serverTimestamp } from 'firebase/firestore'

const { getCollectionOnce, addDocument, updateDocument } = useFirestore()
const { generateRetentionStrategy, loading: geminiLoading } = useGemini()

const mentors = ref([])
const loading = ref(true)
const showAddModal = ref(false)
const filter = ref('all')
const retentionStrategy = ref(null)

const newMentor = ref({
  name: '',
  email: '',
  expertise: '',
  cohortYear: new Date().getFullYear(),
  cohortName: '',
  status: 'active'
})

onMounted(async () => {
  await fetchMentors()
})

async function fetchMentors() {
  loading.value = true
  const data = await getCollectionOnce('mentors')
  if (data.length === 0) {
    // Seed and refetch if empty
    await seedMentors()
    mentors.value = await getCollectionOnce('mentors')
  } else {
    mentors.value = data
  }
  loading.value = false
}

async function seedMentors() {
  const seeds = [
    { name: 'Ahmad Razali', expertise: 'Fintech, GTM', cohortYear: 2023, cohortName: 'MYStartup Pre-Seed 3', status: 'inactive', lastContactAt: new Date(Date.now() - 120 * 24 * 3600 * 1000), email: 'ahmad@example.com' },
    { name: 'Priya Nair', expertise: 'AI/ML, Data', cohortYear: 2023, cohortName: 'Global Accelerator 2023', status: 'inactive', lastContactAt: new Date(Date.now() - 150 * 24 * 3600 * 1000), email: 'priya@example.com' },
    { name: 'David Lim', expertise: 'Web3, Security', cohortYear: 2024, cohortName: 'Cradle Grant Cohort 1', status: 'active', lastContactAt: new Date(Date.now() - 10 * 24 * 3600 * 1000), email: 'david@example.com' },
    { name: 'Sarah Chen', expertise: 'HealthTech', cohortYear: 2022, cohortName: 'MYStartup Pre-Seed 2', status: 'inactive', lastContactAt: new Date(Date.now() - 400 * 24 * 3600 * 1000), email: 'sarah@example.com' },
    { name: 'Rajan Kumar', expertise: 'AgriTech', cohortYear: 2024, cohortName: 'Cradle Grant Cohort 1', status: 're-engaged', lastContactAt: new Date(Date.now() - 5 * 24 * 3600 * 1000), email: 'rajan@example.com' },
    { name: 'Nurul Ain', expertise: 'EdTech', cohortYear: 2022, cohortName: 'MYStartup Pre-Seed 2', status: 'inactive', lastContactAt: new Date(Date.now() - 380 * 24 * 3600 * 1000), email: 'nurul@example.com' }
  ]
  for (const m of seeds) {
    await addDocument('mentors', { ...m, createdAt: serverTimestamp() })
  }
}

const filteredMentors = computed(() => {
  if (filter.value === 'all') return mentors.value
  return mentors.value.filter(m => m.status === filter.value)
})

const retentionStats = computed(() => {
  const total = mentors.value.length
  const inactive = mentors.value.filter(m => m.status === 'inactive').length
  const active = total - inactive
  return {
    total,
    active,
    inactive,
    rate: total ? Math.round((active / total) * 100) : 0
  }
})

async function getAIStrategy() {
  retentionStrategy.value = await generateRetentionStrategy(retentionStats.value)
}

async function handleAddMentor() {
  const id = await addDocument('mentors', {
    ...newMentor.value,
    lastContactAt: new Date(),
    status: 'active'
  })
  if (id) {
    mentors.value.push({ id, ...newMentor.value, lastContactAt: new Date() })
    showAddModal.value = false
    newMentor.value = { name: '', email: '', expertise: '', cohortYear: 2024, cohortName: '', status: 'active' }
  }
}

async function handleReengage(mentor) {
  const success = await updateDocument('mentors', mentor.id, { 
    status: 're-engaged',
    lastContactAt: new Date()
  })
  if (success) {
    mentor.status = 're-engaged'
    mentor.lastContactAt = new Date()
  }
}
</script>

<template>
  <div class="p-8 max-w-7xl mx-auto space-y-12">
    <!-- Header -->
    <div class="flex items-end justify-between">
      <div>
        <h2 class="text-3xl font-serif italic font-medium tracking-tight mb-2">Mentor Retention Hub</h2>
        <p class="text-slate-500 text-sm">Managing the post-cohort lifecycle of Malaysia's top domain experts.</p>
      </div>
      <button 
        @click="showAddModal = true"
        class="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-all"
      >
        <UserPlus :size="16" />
        Onboard New Mentor
      </button>
    </div>

    <!-- Analytics Dashboard Bar -->
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <div class="lg:col-span-1 glass-card p-6 flex flex-col justify-between">
        <div>
          <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <BarChart3 :size="12" /> Retention Index
          </p>
          <div class="flex items-end gap-2 mb-2">
            <span class="text-3xl font-bold" :class="retentionStats.rate < 50 ? 'text-red-400' : 'text-blue-400'">{{ retentionStats.rate }}%</span>
            <span class="text-[10px] text-slate-500 font-bold uppercase pb-1.5">Cohort Retention</span>
          </div>
          <div class="w-full h-1 bg-white/5 rounded-full overflow-hidden">
            <div class="h-full bg-blue-500 transition-all duration-1000" :style="{ width: `${retentionStats.rate}%` }"></div>
          </div>
        </div>
        <div class="mt-8 space-y-2">
          <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-tighter">
            <span class="text-slate-500">Active Mentors</span>
            <span class="text-emerald-400">{{ retentionStats.active }}</span>
          </div>
          <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-tighter">
            <span class="text-slate-500">Dormant Nodes</span>
            <span class="text-red-400">{{ retentionStats.inactive }}</span>
          </div>
        </div>
      </div>

      <div class="lg:col-span-3">
        <GeminiInsightPanel 
          title="Mentor Retention Strategy"
          :insight="retentionStrategy"
          :loading="geminiLoading"
          type="strategy"
        />
        <div v-if="!retentionStrategy && !geminiLoading" class="mt-4 flex justify-end">
          <button @click="getAIStrategy" class="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-2 hover:underline">
            <Sparkles :size="12" /> Analyze Retention Patterns
          </button>
        </div>
      </div>
    </div>

    <!-- Mentor List -->
    <section class="space-y-6">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-4">
          <div class="flex bg-white/5 border border-white/10 rounded-lg p-1">
            <button 
              v-for="s in ['all', 'active', 'inactive', 're-engaged']" 
              :key="s"
              @click="filter = s"
              class="px-4 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all"
              :class="filter === s ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'"
            >
              {{ s }}
            </button>
          </div>
        </div>
        <div class="flex items-center gap-2 text-slate-500">
           <Filter :size="14" />
           <span class="text-[10px] font-bold uppercase tracking-widest">Filter: {{ filter }}</span>
        </div>
      </div>

      <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div v-for="i in 6" :key="i" class="h-64 glass-card animate-pulse"></div>
      </div>

      <div v-else-if="filteredMentors.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <MentorCard 
          v-for="mentor in filteredMentors" 
          :key="mentor.id" 
          :mentor="mentor"
          @reengage="handleReengage"
        />
      </div>
    </section>

    <!-- Add Mentor Modal -->
    <div v-if="showAddModal" class="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div class="glass-card w-full max-w-lg p-8 space-y-6 border-white/20">
        <div class="flex items-center justify-between">
          <h3 class="text-xl font-bold flex items-center gap-2">
            <UserPlus class="text-blue-500" /> Onboard Expert Node
          </h3>
          <button @click="showAddModal = false" class="text-slate-500 hover:text-white transition-all">
            <X :size="24" />
          </button>
        </div>

        <div class="space-y-4">
          <div class="space-y-1.5">
            <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Full Legal Name</label>
            <input v-model="newMentor.name" type="text" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" placeholder="Dato' Seri..." />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email Address</label>
              <input v-model="newMentor.email" type="email" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" placeholder="user@cradle.com.my" />
            </div>
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Expertise Tag</label>
              <input v-model="newMentor.expertise" type="text" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" placeholder="SaaS, GTM, DeepTech" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Cohort Master Name</label>
              <input v-model="newMentor.cohortName" type="text" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" placeholder="MYStartup Cohort 3" />
            </div>
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Graduation Year</label>
              <input v-model="newMentor.cohortYear" type="number" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" />
            </div>
          </div>
        </div>

        <button 
          @click="handleAddMentor"
          class="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all shadow-xl shadow-blue-600/20 uppercase tracking-widest text-xs"
        >
          Add to Ecosystem
        </button>
      </div>
    </div>
  </div>
</template>
