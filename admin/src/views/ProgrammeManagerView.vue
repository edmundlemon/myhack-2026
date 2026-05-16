<script setup>
import { ref, onMounted } from 'vue'
import { useFirestore } from '../composables/useFirestore'
import ProgrammeCard from '../components/ProgrammeCard.vue'
import { 
  PackagePlus, 
  Search, 
  SearchX, 
  X,
  Plus,
  LayoutDashboard,
  Check
} from 'lucide-vue-next'

const { getCollectionOnce, addDocument, updateDocument } = useFirestore()

const programmes = ref([])
const loading = ref(true)
const showAddModal = ref(false)

const newProgramme = ref({
  name: '',
  description: '',
  objective: '',
  capacity: 50,
  allowedRoles: ['founder'],
  autoVerification: true,
  status: 'active',
  enrolledCount: 0
})

const roles = ['founder', 'investor', 'talent']

onMounted(async () => {
  await fetchProgrammes()
})

async function fetchProgrammes() {
  loading.value = true
  const data = await getCollectionOnce('programmes')
  programmes.value = data
  loading.value = false
}

async function handleAdd() {
  const id = await addDocument('programmes', newProgramme.value)
  if (id) {
    programmes.value.push({ id, ...newProgramme.value })
    showAddModal.value = false
    newProgramme.value = { 
      name: '', description: '', objective: '', capacity: 50, 
      allowedRoles: ['founder'], autoVerification: true, status: 'active' 
    }
  }
}

async function handleStatus(p, status) {
  const success = await updateDocument('programmes', p.id, { status })
  if (success) p.status = status
}

function toggleRole(role) {
  const idx = newProgramme.value.allowedRoles.indexOf(role)
  if (idx > -1) newProgramme.value.allowedRoles.splice(idx, 1)
  else newProgramme.value.allowedRoles.push(role)
}
</script>

<template>
  <div class="p-8 max-w-7xl mx-auto space-y-12">
    <!-- Header -->
    <div class="flex items-end justify-between">
      <div>
        <h2 class="text-3xl font-serif italic font-medium tracking-tight mb-2">Programme Architecture</h2>
        <p class="text-slate-500 text-sm">Design, monitor, and scale Malaysian innovation cohorts with AI oversight.</p>
      </div>
      <button 
        @click="showAddModal = true"
        class="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-all"
      >
        <PackagePlus :size="16" />
        New Programme
      </button>
    </div>

    <!-- Stats summary -->
    <div class="flex items-center gap-6 pb-8 border-b border-white/5">
      <div class="flex items-center gap-2">
        <span class="text-2xl font-bold">{{ programmes.filter(p => p.status === 'active').length }}</span>
        <span class="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Active Cohorts</span>
      </div>
      <div class="w-px h-6 bg-white/10"></div>
      <div class="flex items-center gap-2">
        <span class="text-2xl font-bold">{{ programmes.reduce((acc, p) => acc + (p.enrolledCount || 0), 0) }}</span>
        <span class="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Current Participants</span>
      </div>
    </div>

    <!-- Content -->
    <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div v-for="i in 3" :key="i" class="h-80 glass-card animate-pulse"></div>
    </div>

    <div v-else-if="programmes.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-8">
      <ProgrammeCard 
        v-for="p in programmes" 
        :key="p.id" 
        :programme="p"
        @archive="handleStatus(p, 'archived')"
        @activate="handleStatus(p, 'active')"
      />
    </div>

    <div v-else class="flex flex-col items-center justify-center py-32 text-slate-600">
      <SearchX :size="48" class="opacity-10 mb-6" />
      <h3 class="text-lg font-bold tracking-tight mb-1 text-slate-500 uppercase tracking-widest">No Active Programmes</h3>
    </div>

    <!-- Add Programme Modal -->
    <div v-if="showAddModal" class="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div class="glass-card w-full max-w-2xl p-8 space-y-6 border-white/20">
        <div class="flex items-center justify-between">
          <h3 class="text-xl font-bold flex items-center gap-2">
            <Plus class="text-blue-500" /> Create Innovation Programme
          </h3>
          <button @click="showAddModal = false" class="text-slate-500 hover:text-white transition-all">
            <X :size="24" />
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-4">
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Programme Name</label>
              <input v-model="newProgramme.name" type="text" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" placeholder="e.g. MYStartup Pre-Seed Cohort 4" />
            </div>
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Narrative Description</label>
              <textarea v-model="newProgramme.description" rows="3" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all resize-none" placeholder="Primary objective and scope..."></textarea>
            </div>
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Core Objective (Punchy)</label>
              <input v-model="newProgramme.objective" type="text" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" placeholder="e.g. Accelerating ESG compliance in LatAm" />
            </div>
          </div>

          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Capacity</label>
                <input v-model="newProgramme.capacity" type="number" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all" />
              </div>
              <div class="space-y-1.5">
                <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Auto-Verification</label>
                <div @click="newProgramme.autoVerification = !newProgramme.autoVerification" class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm flex items-center justify-between cursor-pointer group">
                   <span class="text-xs uppercase tracking-widest font-bold" :class="newProgramme.autoVerification ? 'text-purple-400' : 'text-slate-500'">{{ newProgramme.autoVerification ? 'Enabled' : 'Disabled' }}</span>
                   <div class="w-4 h-4 rounded border border-white/20 flex items-center justify-center" :class="newProgramme.autoVerification ? 'bg-purple-500 border-purple-500' : ''">
                      <Check v-if="newProgramme.autoVerification" :size="10" class="text-white" />
                   </div>
                </div>
              </div>
            </div>
            
            <div class="space-y-1.5">
              <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Allowed Nodes (Roles)</label>
              <div class="grid grid-cols-3 gap-2">
                <button 
                  v-for="role in roles" 
                  :key="role" 
                  @click="toggleRole(role)"
                  class="px-2 py-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all"
                  :class="newProgramme.allowedRoles.includes(role) ? 'bg-blue-600/20 border-blue-500/50 text-blue-400' : 'bg-white/5 border-white/10 text-slate-500 opacity-50 hover:opacity-100'"
                >
                  {{ role }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="pt-4 flex gap-4">
          <button 
            @click="handleAdd"
            class="flex-1 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all shadow-xl shadow-blue-600/20 uppercase tracking-widest text-xs"
          >
            Deploy Programme
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
