<script setup>
import { ref, onMounted } from 'vue'
import { useFirestore } from '../composables/useFirestore'
import { useGemini } from '../composables/useGemini'
import MatchCard from '../components/MatchCard.vue'
import { 
  Zap, 
  Sparkles, 
  History as HistoryIcon,
  Search,
  SearchX,
  Loader2,
  AlertCircle
} from 'lucide-vue-next'

const { getCollectionOnce, updateDocument, addDocument } = useFirestore()
const { suggestNewMatches, loading: suggestionsLoading } = useGemini()

const pendingLinkages = ref([])
const suggestedMatches = ref([])
const loading = ref(true)

onMounted(async () => {
  await fetchData()
})

async function fetchData() {
  loading.value = true
  const linkages = await getCollectionOnce('linkages')
  const users = await getCollectionOnce('users')

  // Map actors to linkages
  pendingLinkages.value = linkages
    .filter(l => l.status === 'pending')
    .map(l => ({
      ...l,
      partyA: users.find(u => u.uid === l.senderId),
      partyB: users.find(u => u.uid === l.receiverId)
    }))
  
  loading.value = false
}

async function onGenerateSuggestions() {
  const users = await getCollectionOnce('users')
  // For demo, just pass first 20 users
  const candidates = users.slice(0, 20)
  const results = await suggestNewMatches(candidates)
  
  if (results) {
    // Map full user objects
    suggestedMatches.value = results.map(s => ({
      ...s,
      partyA: users.find(u => u.uid === s.personAUid),
      partyB: users.find(u => u.uid === s.personBUid)
    }))
  }
}

async function onConfirmLinkage(match) {
  const success = await updateDocument('linkages', match.id, { 
    status: 'active',
    confirmedAt: new Date(),
    confirmedBy: 'Cradle Admin'
  })
  if (success) {
    pendingLinkages.value = pendingLinkages.value.filter(l => l.id !== match.id)
  }
}

async function onCreateLinkage(match) {
  const id = await addDocument('linkages', {
    senderId: match.personAUid,
    receiverId: match.personBUid,
    status: 'active',
    type: 'ai-suggested',
    matchReasoning: match.justification,
    engagementScore: match.matchScore,
    outcomes: match.suggestedOutcomes
  })
  if (id) {
    suggestedMatches.value = suggestedMatches.value.filter(m => m !== match)
  }
}
</script>

<template>
  <div class="p-8 max-w-7xl mx-auto space-y-12">
    <!-- Header -->
    <div class="flex items-end justify-between">
      <div>
        <h2 class="text-3xl font-serif italic font-medium tracking-tight mb-2 italic">AI Match Supervision</h2>
        <p class="text-slate-500 text-sm">Oversee autonomous ecosystem linkages and validate Gemini's high-synergy suggestions.</p>
      </div>
      <button 
        @click="onGenerateSuggestions"
        class="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-all shadow-xl shadow-blue-600/20"
        :disabled="suggestionsLoading"
      >
        <Loader2 v-if="suggestionsLoading" :size="16" class="animate-spin" />
        <Sparkles v-else :size="16" />
        {{ suggestionsLoading ? 'Analyzing Network...' : 'Generate New Suggestions' }}
      </button>
    </div>

    <!-- Section A: Pending -->
    <section class="space-y-6">
      <div class="flex items-center gap-3">
        <h3 class="text-sm font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2">
          <Zap :size="16" class="text-amber-500" /> Pending Node Linkages
        </h3>
        <span class="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-[9px] font-bold text-amber-500 uppercase rounded">Action Required</span>
      </div>

      <div v-if="loading" class="grid grid-cols-1 gap-6">
        <div v-for="i in 2" :key="i" class="h-64 glass-card animate-pulse"></div>
      </div>

      <div v-else-if="pendingLinkages.length > 0" class="grid grid-cols-1 gap-6">
        <MatchCard 
          v-for="match in pendingLinkages" 
          :key="match.id" 
          :match="match"
          @confirm="onConfirmLinkage"
          @dismiss="match => pendingLinkages = pendingLinkages.filter(l => l.id !== match.id)"
        />
      </div>

      <div v-else class="p-12 glass-card flex flex-col items-center justify-center text-slate-600">
        <HistoryIcon :size="48" class="opacity-10 mb-4" />
        <p class="text-xs font-bold uppercase tracking-widest">No pending linkages currently awaiting supervision.</p>
      </div>
    </section>

    <!-- Section B: AI Suggestions -->
    <section v-if="suggestedMatches.length > 0" class="space-y-6 bg-blue-600/[0.02] -mx-8 px-8 py-12 border-y border-white/5 relative overflow-hidden">
      <!-- Background highlights -->
      <div class="absolute -top-1/2 -right-1/4 w-[500px] h-[500px] bg-blue-600/5 blur-[120px] rounded-full pointer-events-none"></div>

      <div class="relative z-10 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <h3 class="text-sm font-bold uppercase tracking-widest text-blue-400 flex items-center gap-2">
            <Sparkles :size="16" /> Gemini High-Value Recommendations
          </h3>
          <span class="px-2 py-0.5 bg-blue-400/10 border border-blue-400/20 text-[9px] font-bold text-blue-400 rounded">AI Proposed</span>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 relative z-10">
        <MatchCard 
          v-for="(match, idx) in suggestedMatches" 
          :key="idx" 
          :match="match"
          is-suggestion
          @create="onCreateLinkage"
          @dismiss="match => suggestedMatches = suggestedMatches.filter(m => m !== match)"
        />
      </div>
    </section>
  </div>
</template>
