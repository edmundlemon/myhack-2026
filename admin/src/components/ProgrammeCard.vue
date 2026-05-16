<script setup>
import { 
  ClipboardList, 
  Users, 
  UserSquare2, 
  Sparkles, 
  Archive, 
  ChevronRight,
  TrendingUp,
  Loader2,
  Zap,
  LayoutDashboard
} from 'lucide-vue-next'
import { ref } from 'vue'
import { useGemini } from '../composables/useGemini'

const props = defineProps({
  programme: Object
})

const emit = defineEmits(['archive', 'activate', 'viewEnrolled', 'assignMentor'])

const { generateProgrammeSummary, loading: geminiLoading } = useGemini()
const aiSummary = ref(null)

async function getSummary() {
  // Mock enrolled users for demo summary
  const mockEnrolled = [
    { role: 'founder', name: 'StartUp A' },
    { role: 'founder', name: 'StartUp B' },
    { role: 'talent', name: 'Tech Talent C' }
  ]
  aiSummary.value = await generateProgrammeSummary(props.programme, mockEnrolled)
}
</script>

<template>
  <div class="glass-card overflow-hidden flex flex-col h-full border-blue-500/10 hover:border-blue-500/30 transition-all">
    <div class="p-6 flex-1">
      <div class="flex items-start justify-between mb-6">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <ClipboardList :size="24" />
          </div>
          <div>
            <h4 class="font-bold text-lg mb-1">{{ programme.name }}</h4>
            <div class="flex items-center gap-2">
              <span 
                class="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider"
                :class="{
                  'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20': programme.status === 'active',
                  'bg-slate-500/10 text-slate-400 border border-slate-500/20': programme.status === 'draft',
                  'bg-red-500/10 text-red-500 border border-red-500/20': programme.status === 'archived',
                }"
              >
                {{ programme.status }}
              </span>
              <span v-if="programme.autoVerification" class="px-2 py-0.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                <Zap :size="8" /> Auto-Verify
              </span>
            </div>
          </div>
        </div>
        <div class="flex flex-col items-end">
          <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Capacity Index</p>
          <div class="text-right">
            <span class="text-xl font-bold">{{ programme.enrolledCount || 0 }}</span>
            <span class="text-xs text-slate-500 opacity-50 ml-1">/ {{ programme.capacity }}</span>
          </div>
        </div>
      </div>

      <div class="space-y-6">
        <div>
          <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Objective & Mandate</p>
          <p class="text-xs text-slate-400 leading-relaxed">{{ programme.description }}</p>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Eligibility</p>
            <div class="flex flex-wrap gap-1.5">
              <span v-for="role in programme.allowedRoles" :key="role" class="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-[9px] font-bold uppercase text-slate-400 tracking-tight">
                {{ role }}
              </span>
            </div>
          </div>
          <div>
            <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Primary Goal</p>
            <p class="text-[11px] text-blue-400/80 font-medium leading-tight">{{ programme.objective }}</p>
          </div>
        </div>

        <!-- AI Summary -->
        <div v-if="aiSummary" class="mt-6 p-4 bg-purple-500/5 border border-purple-500/10 rounded-xl space-y-4 animate-in zoom-in-95 duration-300">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <Sparkles :size="14" class="text-purple-400" />
              <span class="text-[10px] font-bold uppercase tracking-widest text-purple-400">AI Programme Forecast</span>
            </div>
          </div>
          <div class="space-y-3">
            <p class="text-[11px] text-slate-400 leading-relaxed italic">"{{ aiSummary.breakdown }}"</p>
            <div class="space-y-1">
              <p class="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Mentor Profiles Needed:</p>
              <div class="flex flex-wrap gap-1.5">
                <span v-for="mentor in aiSummary.mentorProfilesNeeded" :key="mentor" class="text-[10px] text-purple-400 font-medium">
                  • {{ mentor }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="px-6 py-4 bg-white/[0.02] border-t border-white/5 flex items-center justify-between mt-auto">
      <button 
        @click="getSummary"
        class="text-[10px] font-bold text-blue-400 uppercase tracking-[0.15em] hover:text-blue-300 transition-all flex items-center gap-2"
        :disabled="geminiLoading"
      >
        <Loader2 v-if="geminiLoading" :size="12" class="animate-spin" />
        <Sparkles v-else :size="12" />
        AI Pulse Check
      </button>

      <div class="flex items-center gap-2">
        <button 
          @click="emit('viewEnrolled', programme)"
          class="p-2 text-slate-500 hover:text-white hover:bg-white/5 rounded-lg transition-all"
          title="View Participants"
        >
          <Users :size="16" />
        </button>
        <button 
          @click="emit('assignMentor', programme)"
          class="p-2 text-slate-500 hover:text-white hover:bg-white/5 rounded-lg transition-all"
          title="Assign Mentors"
        >
          <UserSquare2 :size="16" />
        </button>
        <div class="w-px h-4 bg-white/10 mx-1"></div>
        <button 
          v-if="programme.status !== 'archived'"
          @click="emit('archive', programme)"
          class="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-red-500/20 transition-all"
        >
          <Archive :size="12" />
          Archive
        </button>
        <button 
          v-else
          @click="emit('activate', programme)"
          class="px-3 py-1.5 bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-600/20 transition-all"
        >
          Activate
        </button>
      </div>
    </div>
  </div>
</template>
