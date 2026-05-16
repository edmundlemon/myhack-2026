<script setup>
import { 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  Link as LinkIcon,
  Globe,
  MapPin,
  TrendingUp,
  Zap,
  Loader2,
  ChevronRight,
  Download
} from 'lucide-vue-next'
import { ref } from 'vue'
import { useGemini } from '../composables/useGemini'
import { jsPDF } from 'jspdf'

const props = defineProps({
  match: Object,
  isSuggestion: Boolean
})

const emit = defineEmits(['confirm', 'dismiss', 'create'])

const { enhanceLinkageBrief, loading: geminiLoading } = useGemini()
const enhancedBrief = ref('')

async function getEnhancedBrief() {
  const result = await enhanceLinkageBrief(props.match.partyA, props.match.partyB, props.match.matchReasoning)
  enhancedBrief.value = result
}

function downloadPDF() {
  const doc = new jsPDF()
  const partyA = props.match.partyA?.name || 'Party A'
  const partyB = props.match.partyB?.name || 'Party B'
  const score = props.match.engagementScore || props.match.matchScore || 'N/A'
  const margin = 20
  const pageWidth = doc.internal.pageSize.width
  const contentWidth = pageWidth - (margin * 2)
  let yPos = 30

  const checkPageBreak = (neededHeight) => {
    if (yPos + neededHeight > 270) {
      doc.addPage()
      yPos = 20
      return true
    }
    return false
  }

  const addWrappedText = (text, fontSize, isBold = false, color = [0, 0, 0], spacing = 7) => {
    doc.setFontSize(fontSize)
    doc.setFont('helvetica', isBold ? 'bold' : 'normal')
    doc.setTextColor(color[0], color[1], color[2])
    const lines = doc.splitTextToSize(text, contentWidth)
    lines.forEach(line => {
      checkPageBreak(spacing)
      doc.text(line, margin, yPos)
      yPos += spacing
    })
    yPos += 2 // Padding
  }

  // Header
  doc.setFontSize(22)
  doc.setTextColor(0, 51, 102)
  doc.text('Ecosystem Linkage: Strategic Brief', margin, yPos)
  yPos += 15
  
  doc.setFontSize(10)
  doc.setTextColor(100)
  doc.text(`Generated on: ${new Date().toLocaleString()}`, margin, yPos)
  yPos += 6
  doc.text(`Match ID: #${props.match.id?.slice(-6) || 'SUGGESTION'}`, margin, yPos)
  yPos += 15
  
  // Alignment Score
  doc.setFontSize(16)
  doc.setTextColor(0, 0, 0)
  doc.text(`Strategic Alignment: ${score}%`, margin, yPos)
  yPos += 15
  
  // Parties
  addWrappedText('Connected Parties:', 12, true, [0, 51, 102])
  addWrappedText(`• ${partyA} (${props.match.partyA?.role})`, 11, false, [50, 50, 50], 6)
  addWrappedText(`• ${partyB} (${props.match.partyB?.role})`, 11, false, [50, 50, 50], 6)
  yPos += 10
  
  // Original Reasoning
  addWrappedText('Initial Synergy Analysis:', 12, true, [0, 51, 102])
  const reasoning = props.match.matchReasoning || props.match.justification || 'No initial reasoning provided.'
  addWrappedText(reasoning, 10, false, [0, 0, 0], 5)
  yPos += 10
  
  // Enhanced Brief
  if (enhancedBrief.value) {
    addWrappedText('Enhanced Strategic Justification:', 13, true, [0, 102, 204], 8)
    
    // Split into paragraphs or bullets if possible
    const paragraphs = enhancedBrief.value.split('\n').filter(p => p.trim())
    paragraphs.forEach(para => {
      const isBullet = para.trim().startsWith('-') || para.trim().startsWith('•') || para.trim().startsWith('*')
      const text = isBullet ? para : `• ${para}`
      addWrappedText(text, 10, false, [0, 0, 0], 5)
      yPos += 2
    })
  }
  
  // Footer on each page (using total pages)
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount} | Confidential - Ecosystem Linkage Automation (Gemini 3.1)`, pageWidth / 2, 285, { align: 'center' })
  }
  
  doc.save(`Linkage_Brief_${partyA.replace(/\s+/g, '_')}_${partyB.replace(/\s+/g, '_')}.pdf`)
}

function getScoreColor(score) {
  if (score >= 80) return 'text-emerald-400'
  if (score >= 60) return 'text-blue-400'
  if (score >= 40) return 'text-amber-400'
  return 'text-red-400'
}
</script>

<template>
  <div class="glass-card overflow-hidden group hover:border-white/10 transition-all">
    <div class="p-6">
      <!-- Match Header -->
      <div class="flex items-center justify-between mb-8">
        <div class="flex items-center gap-2">
          <div class="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
          <span class="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Match Logic Identifier: #{{ match.id?.slice(-6) || 'SUGGESTION' }}</span>
        </div>
        <div class="flex items-center gap-2">
          <TrendingUp :size="12" class="text-slate-600" />
          <span class="text-[10px] font-bold" :class="getScoreColor(match.engagementScore || match.matchScore)">
            {{ match.engagementScore || match.matchScore }}% Alignment
          </span>
        </div>
      </div>

      <!-- Actors Row -->
      <div class="grid grid-cols-1 md:grid-cols-7 gap-4 items-center mb-8 relative">
        <div class="md:col-span-3 p-4 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-all">
          <p class="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-3">Party A (Sender)</p>
          <h4 class="text-sm font-bold mb-1">{{ match.partyA?.name }}</h4>
          <div class="flex items-center gap-2 text-[10px] text-slate-500 uppercase tracking-tighter font-semibold">
            <span class="px-1.5 py-0.5 bg-blue-600/10 text-blue-400 rounded ring-1 ring-blue-500/20">{{ match.partyA?.role }}</span>
            <span class="flex items-center gap-1"><MapPin :size="8" /> {{ match.partyA?.country }}</span>
          </div>
        </div>

        <div class="md:col-span-1 flex flex-col items-center justify-center relative z-10">
          <div class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-110 group-hover:border-blue-500/40 transition-all">
            <Zap :size="16" class="text-blue-400" />
          </div>
          <div class="hidden md:block absolute w-24 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent -z-10"></div>
        </div>

        <div class="md:col-span-3 p-4 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-all">
          <p class="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-3">Party B (Receiver)</p>
          <h4 class="text-sm font-bold mb-1">{{ match.partyB?.name }}</h4>
          <div class="flex items-center gap-2 text-[10px] text-slate-500 uppercase tracking-tighter font-semibold">
            <span class="px-1.5 py-0.5 bg-purple-600/10 text-purple-400 rounded ring-1 ring-purple-500/20">{{ match.partyB?.role }}</span>
            <span class="flex items-center gap-1"><MapPin :size="8" /> {{ match.partyB?.country }}</span>
          </div>
        </div>
      </div>

      <!-- Reasoning -->
      <div class="space-y-4">
        <div>
          <div class="flex items-center justify-between mb-2">
            <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Match Synergy Reasoning</p>
            <div class="flex items-center gap-1 text-[9px] text-blue-400/70 font-bold uppercase tracking-widest">
              <Sparkles :size="10" /> Gemini Extraction
            </div>
          </div>
          <p class="text-xs text-slate-400 leading-relaxed bg-white/[0.01] p-4 rounded-lg italic">
            "{{ match.matchReasoning || match.justification }}"
          </p>
        </div>

        <div v-if="match.outcomes || match.suggestedOutcomes">
          <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Expected Strategic Outcomes</p>
          <div class="flex flex-wrap gap-2">
            <span v-for="outcome in (match.outcomes || match.suggestedOutcomes)" :key="outcome" 
              class="px-2 py-1 bg-emerald-500/5 text-emerald-400/70 border border-emerald-500/10 rounded text-[9px] font-bold uppercase tracking-tight flex items-center gap-1">
              <ChevronRight :size="8" /> {{ outcome }}
            </span>
          </div>
        </div>

        <!-- Enhanced Brief -->
        <div v-if="enhancedBrief" class="mt-4 p-4 border-l-2 border-blue-500 bg-blue-500/5 animate-in slide-in-from-left duration-500">
          <p class="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2">Enhanced Strategic Brief</p>
          <p class="text-xs text-blue-100/70 leading-relaxed font-mono">{{ enhancedBrief }}</p>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="px-6 py-4 bg-white/[0.02] border-t border-white/5 flex items-center justify-between">
      <div class="flex items-center gap-4">
        <button 
          v-if="!isSuggestion"
          @click="getEnhancedBrief"
          class="text-[10px] font-bold text-blue-400 uppercase tracking-[0.15em] hover:text-blue-300 transition-all flex items-center gap-2"
          :disabled="geminiLoading"
        >
          <Loader2 v-if="geminiLoading" :size="12" class="animate-spin" />
          <Sparkles v-else :size="12" />
          {{ enhancedBrief ? 'Re-Generate Brief' : 'Generate Enhanced Brief' }}
        </button>

        <button 
          v-if="enhancedBrief"
          @click="downloadPDF"
          class="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.15em] hover:text-emerald-300 transition-all flex items-center gap-2 animate-in fade-in zoom-in duration-300"
        >
          <Download :size="12" />
          Download PDF
        </button>
      </div>
      <div v-if="isSuggestion"></div>

      <div class="flex items-center gap-3">
        <button 
          @click="emit(isSuggestion ? 'dismiss' : 'dismiss', match)"
          class="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-white transition-all p-2"
        >
          {{ isSuggestion ? 'Ignore' : 'Dismiss' }}
        </button>
        <button 
          v-if="isSuggestion"
          @click="emit('create', match)"
          class="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20"
        >
          Create Linkage
        </button>
        <button 
          v-else
          @click="emit('confirm', match)"
          class="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all shadow-lg shadow-emerald-600/20"
        >
          Confirm Linkage
        </button>
      </div>
    </div>
  </div>
</template>
