<script setup>
import { X, AlertTriangle } from 'lucide-vue-next'
import { ref } from 'vue'

const props = defineProps({
  show: Boolean,
  title: String,
  message: String,
  confirmText: { type: String, default: 'Confirm' },
  confirmColor: { type: String, default: 'blue' },
  requireInput: Boolean,
  inputPlaceholder: String
})

const emit = defineEmits(['close', 'confirm'])
const inputValue = ref('')

function handleConfirm() {
  if (props.requireInput && !inputValue.value) return
  emit('confirm', inputValue.value)
  inputValue.value = ''
}
</script>

<template>
  <div v-if="show" class="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
    <div class="glass-card w-full max-w-md p-8 space-y-6 border-white/20 shadow-2xl relative overflow-hidden">
      <div class="absolute top-0 right-0 p-4">
        <button @click="emit('close')" class="text-slate-500 hover:text-white transition-all">
          <X :size="20" />
        </button>
      </div>

      <div class="space-y-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
            <AlertTriangle :size="20" />
          </div>
          <h3 class="text-xl font-bold">{{ title }}</h3>
        </div>

        <p class="text-xs text-slate-400 leading-relaxed">{{ message }}</p>

        <div v-if="requireInput" class="space-y-1.5">
          <label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Reason Required</label>
          <textarea 
            v-model="inputValue"
            :placeholder="inputPlaceholder"
            rows="3"
            class="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm focus:border-blue-500/50 outline-none transition-all resize-none"
          ></textarea>
        </div>
      </div>

      <div class="flex gap-3">
        <button 
          @click="emit('close')"
          class="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-all"
        >
          Cancel
        </button>
        <button 
          @click="handleConfirm"
          class="flex-1 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest text-white transition-all shadow-lg"
          :class="{
            'bg-blue-600 hover:bg-blue-500 shadow-blue-600/20': confirmColor === 'blue',
            'bg-red-600 hover:bg-red-500 shadow-red-600/20': confirmColor === 'red',
            'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20': confirmColor === 'emerald',
          }"
          :disabled="requireInput && !inputValue"
        >
          {{ confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>
