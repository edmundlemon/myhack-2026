<script setup>
defineProps({
  status: String,
  type: {
    type: String,
    default: 'default' // 'default' | 'role' | 'outcome'
  }
})
</script>

<template>
  <span 
    class="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border"
    :class="{
      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20': ['active', 'approved', 'verified', 're-engaged'].includes(status?.toLowerCase()),
      'bg-amber-500/10 text-amber-400 border-amber-500/20': ['pending', 'review', 'draft'].includes(status?.toLowerCase()),
      'bg-red-500/10 text-red-500 border-red-500/20': ['inactive', 'rejected', 'archived', 'dormant'].includes(status?.toLowerCase()),
      'bg-blue-500/10 text-blue-400 border-blue-500/20': ['founder'].includes(status?.toLowerCase()),
      'bg-purple-500/10 text-purple-400 border-purple-500/20': ['investor'].includes(status?.toLowerCase()),
      'bg-white/5 text-slate-400 border-white/10': !['active', 'approved', 'verified', 're-engaged', 'pending', 'review', 'draft', 'inactive', 'rejected', 'archived', 'dormant', 'founder', 'investor'].includes(status?.toLowerCase()),
    }"
  >
    {{ status }}
  </span>
</template>
