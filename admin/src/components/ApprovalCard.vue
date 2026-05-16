<script setup>
import { 
  Github, 
  Linkedin, 
  ExternalLink, 
  MapPin, 
  Calendar,
  Sparkles,
  Search,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Loader2
} from 'lucide-vue-next'
import { ref } from 'vue'
import { useGemini } from '../composables/useGemini'

const props = defineProps({
  user: Object
})

const emit = defineEmits(['approve', 'reject', 'moreInfo'])

const { screenCandidate, loading: geminiLoading, error: geminiError } = useGemini()
const screeningResult = ref(null)

async function runScreening() {
  screeningResult.value = await screenCandidate(props.user)
}

function formatDate(date) {
  if (!date) return 'Unknown'
  const d = date.toDate ? date.toDate() : new Date(date)
  return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<template>
  <div class="glass-card overflow-hidden group hover:border-white/20 transition-all">
    <div class="p-6">
      <div class="flex items-start justify-between mb-6">
        <div class="flex items-start gap-4">
          <div class="relative">
            <img 
              :src="user.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`" 
              class="w-16 h-16 rounded-xl border border-white/10"
            />
            <div 
              class="absolute -bottom-1 -right-1 w-5 h-5 rounded-md flex items-center justify-center border border-black"
              :class="{
                'bg-blue-600': user.role === 'founder',
                'bg-purple-600': user.role === 'investor',
                'bg-emerald-600': user.role === 'talent',
              }"
            >
               <span class="text-[8px] font-bold uppercase text-white">{{ user.role[0] }}</span>
            </div>
          </div>
          <div>
            <div class="flex items-center gap-2 mb-1">
              <h3 class="text-base font-bold">{{ user.name }}</h3>
              <div v-if="screeningResult" class="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[9px] font-bold text-blue-400 uppercase tracking-widest">
                AI Match: {{ screeningResult.score }}%
              </div>
            </div>
            <p class="text-xs text-slate-500 font-medium mb-2">{{ user.email }}</p>
            <div class="flex items-center gap-3">
              <div class="flex items-center gap-1 text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                <MapPin :size="10" /> {{ user.country || 'Unknown' }}
              </div>
              <div class="flex items-center gap-1 text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                <Calendar :size="10" /> {{ formatDate(user.createdAt) }}
              </div>
            </div>
          </div>
        </div>
        <div class="flex gap-2">
          <a v-if="user.githubUrl" :href="user.githubUrl" target="_blank" class="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/10 transition-all">
            <Github :size="14" />
          </a>
          <a v-if="user.linkedinUrl" :href="user.linkedinUrl" target="_blank" class="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/10 transition-all">
            <Linkedin :size="14" />
          </a>
        </div>
      </div>

      <div class="space-y-4">
        <div>
          <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Node Narrative</p>
          <p class="text-xs text-slate-300 leading-relaxed">{{ user.bio }}</p>
        </div>

        <div class="flex flex-wrap gap-2">
          <span v-for="skill in user.skills" :key="skill" class="px-2 py-1 bg-white/5 border border-white/10 rounded text-[9px] font-bold text-slate-400 uppercase tracking-tight">
            {{ skill }}
          </span>
        </div>
      </div>

      <!-- AI Screening Section -->
      <div v-if="screeningResult" class="mt-6 p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Sparkles :size="14" class="text-blue-400" />
            <span class="text-[10px] font-bold uppercase tracking-widest text-blue-400">Gemini Screening Report</span>
          </div>
          <div 
            class="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider"
            :class="{
              'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30': screeningResult.verdict === 'approved',
              'bg-amber-500/20 text-amber-400 border border-amber-500/30': screeningResult.verdict === 'review',
              'bg-red-500/20 text-red-400 border border-red-500/30': screeningResult.verdict === 'rejected',
            }"
          >
            {{ screeningResult.verdict }}
          </div>
        </div>

        <div class="space-y-2">
          <div v-for="reason in screeningResult.reasons" :key="reason" class="flex gap-2 text-[11px] text-slate-400">
             <span class="text-blue-500">•</span> {{ reason }}
          </div>
          <div v-for="flag in screeningResult.redFlags" :key="flag" class="flex gap-2 text-[11px] text-red-400">
             <span class="text-red-500 font-bold">!</span> {{ flag }}
          </div>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="px-6 py-4 bg-white/[0.02] border-t border-white/5 flex items-center justify-between">
      <button 
        @click="runScreening"
        class="flex items-center gap-2 text-[10px] font-bold text-blue-400 uppercase tracking-[0.15em] hover:text-blue-300 transition-all disabled:opacity-50"
        :disabled="geminiLoading"
      >
        <Loader2 v-if="geminiLoading" :size="12" class="animate-spin" />
        <Search v-else :size="12" />
        {{ screeningResult ? 'Re-screen' : 'AI Screen' }}
      </button>
      
      <div class="flex items-center gap-3">
        <button 
          @click="emit('moreInfo', user)"
          class="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-white transition-all"
        >
          <HelpCircle :size="12" /> Info
        </button>
        <button 
          @click="emit('reject', user)"
          class="flex items-center gap-1.5 text-[10px] font-bold text-red-500/70 hover:text-red-500 uppercase tracking-widest transition-all"
        >
          <XCircle :size="12" /> Reject
        </button>
        <button 
          @click="emit('approve', user)"
          class="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all"
        >
          <CheckCircle2 :size="12" /> Approve
        </button>
      </div>
    </div>
  </div>
</template>
