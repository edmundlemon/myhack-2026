<script setup>
import { 
  Users, 
  Linkedin, 
  Mail, 
  Calendar, 
  History as HistoryIcon,
  MessageSquare,
  Sparkles,
  Loader2,
  Copy,
  CheckCircle2,
  AlertCircle
} from 'lucide-vue-next'
import { ref } from 'vue'
import { useGemini } from '../composables/useGemini'

const props = defineProps({
  mentor: Object
})

const emit = defineEmits(['reengage', 'viewHistory'])

const { generateMentorOutreach, loading: geminiLoading } = useGemini()
const outreachMessage = ref('')
const copied = ref(false)

async function getOutreach() {
  const result = await generateMentorOutreach(props.mentor, { cohort: props.mentor.cohortName })
  outreachMessage.value = result
}

function copyToClipboard() {
  navigator.clipboard.writeText(outreachMessage.value)
  copied.value = true
  setTimeout(() => copied.value = false, 2000)
}

function getDaysSince(date) {
  if (!date) return 'N/A'
  const d = date.toDate ? date.toDate() : new Date(date)
  const diff = Date.now() - d.getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}
</script>

<template>
  <div class="glass-card overflow-hidden group hover:border-white/20 transition-all flex flex-col h-full">
    <div class="p-6 flex-1">
      <div class="flex items-start justify-between mb-4">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-500 font-bold text-lg">
            {{ mentor.name[0] }}
          </div>
          <div>
            <div class="flex items-center gap-2 mb-1">
              <h4 class="text-sm font-bold">{{ mentor.name }}</h4>
              <div 
                class="w-2 h-2 rounded-full"
                :class="{
                  'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]': mentor.status === 'active',
                  'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]': mentor.status === 'inactive',
                  'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]': mentor.status === 're-engaged',
                }"
              ></div>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-1.5 py-0.5 bg-blue-600/10 text-blue-400 rounded text-[8px] font-bold uppercase tracking-tight">{{ mentor.cohortName }}</span>
              <span class="text-[9px] text-slate-500 font-medium">{{ mentor.email }}</span>
            </div>
          </div>
        </div>
        <div class="flex gap-1.5">
          <a v-if="mentor.linkedinUrl" :href="mentor.linkedinUrl" target="_blank" class="p-1.5 rounded hover:bg-white/5 text-slate-500 hover:text-blue-400 transition-all">
            <Linkedin :size="14" />
          </a>
          <a :href="`mailto:${mentor.email}`" class="p-1.5 rounded hover:bg-white/5 text-slate-500 hover:text-white transition-all">
            <Mail :size="14" />
          </a>
        </div>
      </div>

      <div class="space-y-4">
        <div class="flex flex-wrap gap-1.5">
          <span v-for="tag in mentor.expertise?.split(',')" :key="tag" class="px-2 py-0.5 bg-white/5 text-slate-400 rounded-full text-[9px] font-medium tracking-tight">
            #{{ tag.trim() }}
          </span>
        </div>

        <div class="flex items-center justify-between text-[10px] uppercase font-bold tracking-widest text-slate-500">
          <div class="flex items-center gap-1.5">
            <Calendar :size="10" /> Latest Activity
          </div>
          <span :class="getDaysSince(mentor.lastContactAt) > 90 ? 'text-red-400' : ''">
            {{ getDaysSince(mentor.lastContactAt) }} Days Ago
          </span>
        </div>
      </div>

      <!-- Outreach Output -->
      <div v-if="outreachMessage" class="mt-6 p-4 bg-blue-600/5 border border-blue-600/10 rounded-lg animate-in zoom-in-95 duration-300">
        <div class="flex items-center justify-between mb-3">
          <span class="text-[9px] font-bold text-blue-400 uppercase tracking-widest">Personalised Outreach</span>
          <button @click="copyToClipboard" class="text-blue-400 opacity-60 hover:opacity-100 transition-all">
            <CheckCircle2 v-if="copied" :size="14" />
            <Copy v-else :size="14" />
          </button>
        </div>
        <p class="text-[11px] text-slate-400 leading-relaxed italic whitespace-pre-wrap">"{{ outreachMessage }}"</p>
      </div>
    </div>

    <!-- Actions -->
    <div class="px-6 py-4 bg-white/[0.02] border-t border-white/5 grid grid-cols-2 gap-3 mt-auto">
      <button 
        @click="getOutreach"
        class="flex items-center justify-center gap-2 px-3 py-2 bg-blue-600/10 border border-blue-500/20 rounded-lg text-[10px] font-bold text-blue-400 uppercase tracking-widest hover:bg-blue-600/20 transition-all"
        :disabled="geminiLoading"
      >
        <Loader2 v-if="geminiLoading" :size="12" class="animate-spin" />
        <Sparkles v-else :size="12" />
        Re-engage
      </button>
      <button 
        v-if="mentor.status === 'inactive'"
        @click="emit('reengage', mentor)"
        class="flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600/10 border border-emerald-500/20 rounded-lg text-[10px] font-bold text-emerald-400 uppercase tracking-widest hover:bg-emerald-600/20 transition-all"
      >
        <CheckCircle2 :size="12" />
        Mark Active
      </button>
      <button 
        v-else
        @click="emit('viewHistory', mentor)"
        class="flex items-center justify-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-white transition-all"
      >
        <HistoryIcon :size="12" />
        History
      </button>
    </div>
  </div>
</template>
