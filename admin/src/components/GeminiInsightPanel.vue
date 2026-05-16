<script setup>
import { Sparkles, Loader2, AlertTriangle, ShieldCheck, ArrowRight, Download } from 'lucide-vue-next'
import { ref, watch, onMounted } from 'vue'
import { jsPDF } from 'jspdf'

const props = defineProps({
  title: String,
  insight: [Object, String],
  loading: Boolean,
  error: String,
  type: {
    type: String,
    default: 'summary' // 'summary' | 'screening' | 'strategy'
  }
})

const displayedText = ref('')
const isTyping = ref(false)

function downloadPDF() {
  const doc = new jsPDF()
  const title = props.title || 'AI Strategy Insight'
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

  const addWrappedText = (text, fontSize, isBold = false, color = [0, 0, 0], spacing = 6) => {
    doc.setFontSize(fontSize)
    doc.setFont('helvetica', isBold ? 'bold' : 'normal')
    doc.setTextColor(color[0], color[1], color[2])
    const lines = doc.splitTextToSize(text, contentWidth)
    lines.forEach(line => {
      checkPageBreak(spacing)
      doc.text(line, margin, yPos)
      yPos += spacing
    })
    yPos += 2
  }

  // Header
  doc.setFontSize(22)
  doc.setTextColor(0, 51, 102)
  doc.text(title, margin, yPos)
  yPos += 12
  
  doc.setFontSize(10)
  doc.setTextColor(100)
  doc.text(`Generated on: ${new Date().toLocaleString()}`, margin, yPos)
  yPos += 5
  doc.text('Source: Cradle Ecosystem Hub AI - Gemini 3.1', margin, yPos)
  yPos += 15
  
  if (typeof props.insight === 'object') {
    if (props.insight.healthScore !== undefined) {
      addWrappedText(`Ecosystem Health Score: ${props.insight.healthScore}%`, 14, true, [0, 51, 102])
      addWrappedText(props.insight.summary || '', 10, false, [0, 0, 0], 5)
      yPos += 5
    }
    
    if (props.insight.risks) {
      addWrappedText('Potential Risks:', 12, true, [200, 0, 0])
      props.insight.risks.forEach(risk => {
        addWrappedText(`• ${risk}`, 10, false, [50, 0, 0], 5)
      })
      yPos += 5
    }
    
    if (props.insight.actions) {
      addWrappedText('Recommended Actions:', 12, true, [0, 100, 0])
      props.insight.actions.forEach(action => {
        addWrappedText(`→ ${action}`, 10, false, [0, 50, 0], 5)
      })
      yPos += 5
    }
    
    // Screening Specific
    if (props.insight.verdict) {
      addWrappedText(`AI Verdict: ${props.insight.verdict.toUpperCase()}`, 14, true, [0, 51, 102])
      addWrappedText(`Match Score: ${props.insight.score}/100`, 12, true, [0, 0, 0])
      yPos += 5
      
      addWrappedText('Reasoning Details:', 12, true, [0, 0, 0])
      props.insight.reasons.forEach(reason => {
        addWrappedText(`• ${reason}`, 10, false, [50, 50, 50], 5)
      })
    }
  } else {
    // String content
    const text = props.insight || ''
    const paragraphs = text.split('\n').filter(p => p.trim())
    paragraphs.forEach(para => {
      const isBullet = para.trim().startsWith('-') || para.trim().startsWith('•') || para.trim().startsWith('*')
      const content = isBullet ? para : `• ${para}`
      addWrappedText(content, 10, false, [0, 0, 0], 5)
      yPos += 2
    })
  }
  
  // Footer on each page
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount} | Confidential - Ecosystem Hub Internal Advisory`, pageWidth / 2, 285, { align: 'center' })
  }
  
  doc.save(`${title.replace(/\s+/g, '_')}_Report.pdf`)
}

const typeText = async (text) => {
  if (!text) return
  isTyping.value = true
  displayedText.value = ''
  const chars = text.split('')
  for (let i = 0; i < chars.length; i++) {
    displayedText.value += chars[i]
    if (i % 2 === 0) await new Promise(r => setTimeout(r, 1))
  }
  isTyping.value = false
}

watch(() => props.insight, (newVal) => {
  if (typeof newVal === 'string') {
    typeText(newVal)
  }
})

onMounted(() => {
  if (typeof props.insight === 'string') {
    typeText(props.insight)
  }
})
</script>

<template>
  <div class="glass-card overflow-hidden border-blue-500/20 bg-blue-600/[0.02]">
    <div class="p-5 border-b border-white/5 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Sparkles :size="18" class="text-blue-400" />
        <h3 class="text-sm font-bold tracking-tight">{{ title }}</h3>
      </div>
      <div class="text-[9px] font-bold px-2 py-1 bg-blue-600/10 text-blue-400 rounded uppercase tracking-widest border border-blue-500/20">
        Gemini 3.1 Insight
      </div>
    </div>

    <div class="p-6">
      <div v-if="loading" class="flex flex-col items-center justify-center py-12 text-slate-500">
        <Loader2 :size="32" class="animate-spin mb-4 text-blue-400" />
        <p class="text-xs font-bold uppercase tracking-widest animate-pulse">Consulting Gemini Ecosystem Core...</p>
      </div>

      <div v-else-if="error" class="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
        <AlertTriangle class="text-red-500" :size="20" />
        <p class="text-xs text-red-400 font-medium">{{ error }}</p>
      </div>

      <div v-else-if="insight" class="space-y-6">
        <!-- Object Based Insight -->
        <div v-if="typeof insight === 'object'" class="space-y-6">
          <div v-if="insight.healthScore !== undefined" class="flex items-center gap-6">
            <div class="relative w-20 h-20">
              <svg class="w-full h-full transform -rotate-90">
                <circle cx="40" cy="40" r="36" stroke="currentColor" stroke-width="8" fill="transparent" class="text-white/5" />
                <circle cx="40" cy="40" r="36" stroke="currentColor" stroke-width="8" fill="transparent" 
                  class="text-blue-500 transition-all duration-1000"
                  :stroke-dasharray="226"
                  :stroke-dashoffset="226 - (226 * insight.healthScore / 100)"
                />
              </svg>
              <div class="absolute inset-0 flex items-center justify-center">
                <span class="text-xl font-bold">{{ insight.healthScore }}</span>
              </div>
            </div>
            <div>
              <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Ecosystem Health Score</p>
              <p class="text-sm font-medium leading-relaxed">{{ insight.summary }}</p>
            </div>
          </div>

          <div v-if="insight.risks" class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-3">
              <h4 class="text-[10px] font-bold text-red-400 uppercase tracking-widest flex items-center gap-2">
                <AlertTriangle :size="12" /> Potential Risks
              </h4>
              <ul class="space-y-2">
                <li v-for="risk in insight.risks" :key="risk" class="text-xs text-slate-400 flex items-start gap-2">
                  <div class="w-1 h-1 rounded-full bg-red-400 mt-1.5 flex-shrink-0"></div>
                  {{ risk }}
                </li>
              </ul>
            </div>
            <div class="space-y-3">
              <h4 class="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                <ShieldCheck :size="12" /> Recommended Actions
              </h4>
              <ul class="space-y-2">
                <li v-for="action in insight.actions" :key="action" class="text-xs text-slate-400 flex items-start gap-2">
                  <ArrowRight :size="10" class="mt-1 text-emerald-400 flex-shrink-0" />
                  {{ action }}
                </li>
              </ul>
            </div>
          </div>

          <!-- Specific for screening -->
          <div v-if="insight.verdict" class="space-y-4">
            <div class="flex items-center justify-between p-4 rounded-lg"
              :class="{
                'bg-emerald-500/10 border border-emerald-500/20': insight.verdict === 'approved',
                'bg-amber-500/10 border border-amber-500/20': insight.verdict === 'review',
                'bg-red-500/10 border border-red-500/20': insight.verdict === 'rejected',
              }"
            >
              <div class="flex items-center gap-3">
                <p class="text-[10px] font-bold uppercase tracking-widest text-slate-500">AI Verdict</p>
                <span class="text-sm font-bold uppercase tracking-wider"
                  :class="{
                    'text-emerald-400': insight.verdict === 'approved',
                    'text-amber-400': insight.verdict === 'review',
                    'text-red-400': insight.verdict === 'rejected',
                  }"
                >
                  {{ insight.verdict }}
                </span>
              </div>
              <div class="text-2xl font-bold font-mono">{{ insight.score }}<span class="text-xs opacity-50">/100</span></div>
            </div>

            <div class="space-y-2">
              <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Reasoning Detail</p>
              <div class="text-xs text-slate-400 leading-relaxed space-y-1">
                <p v-for="reason in insight.reasons" :key="reason" class="flex gap-2">
                  <span class="text-blue-500">•</span> {{ reason }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- String Based (Typewriter) -->
        <div v-else class="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-mono min-h-[100px]">
          {{ displayedText }}<span v-if="isTyping" class="inline-block w-1.5 h-3.5 bg-blue-400 ml-1 animate-pulse"></span>
        </div>
      </div>

      <div v-else class="flex flex-col items-center justify-center py-12 text-slate-600">
        <Sparkles :size="24" class="opacity-20 mb-2" />
        <p class="text-[10px] font-bold uppercase tracking-widest">Awaiting Command...</p>
      </div>
    </div>

    <div class="px-6 py-3 bg-white/[0.02] border-t border-white/5 flex items-center justify-between">
      <p class="text-[9px] text-slate-500 font-medium">
        AI-generated insight · Reviewed by Cradle staff before action
      </p>
      <div v-if="insight && !loading" class="flex items-center gap-4">
        <button 
          @click="downloadPDF"
          class="flex items-center gap-1.5 px-2 py-1 hover:bg-white/5 rounded transition-all group"
        >
          <Download :size="10" class="text-blue-400 group-hover:scale-110 transition-transform" />
          <span class="text-[9px] font-bold text-blue-400 uppercase tracking-tighter">Export PDF</span>
        </button>
        <div class="flex items-center gap-1.5">
          <div class="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
          <span class="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">98% Confidence</span>
        </div>
      </div>
    </div>
  </div>
</template>
