<script setup>
defineProps({
  label: String,
  value: [String, Number],
  icon: Object,
  color: {
    type: String,
    default: 'blue'
  },
  trend: String
})
</script>

<template>
  <div class="glass-card p-5 group hover:border-white/20 transition-all">
    <div class="flex items-start justify-between mb-3">
      <div 
        class="w-10 h-10 rounded-xl flex items-center justify-center transition-all group-hover:scale-110"
        :class="{
          'bg-blue-600/10 text-blue-400 border border-blue-500/20': color === 'blue',
          'bg-purple-600/10 text-purple-400 border border-purple-500/20': color === 'purple',
          'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20': color === 'emerald',
          'bg-amber-600/10 text-amber-400 border border-amber-500/20': color === 'amber',
          'bg-red-600/10 text-red-400 border border-red-500/20': color === 'red',
        }"
      >
        <component :is="icon" :size="20" />
      </div>
      <div v-if="trend" class="text-[10px] font-bold px-2 py-1 rounded-full bg-white/5 text-slate-400 uppercase tracking-wider">
        {{ trend }}
      </div>
    </div>
    <p class="text-[10px] font-bold text-slate-500 uppercase tracking-[0.1em] mb-1">{{ label }}</p>
    <h3 class="text-2xl font-bold tracking-tight">{{ value }}</h3>
  </div>
</template>
