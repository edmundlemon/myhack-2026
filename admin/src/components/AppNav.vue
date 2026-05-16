<script setup>
import { useAdminStore } from '../stores/authStore'
import { 
  Home, 
  CheckCircle, 
  Link, 
  Users, 
  ClipboardList, 
  LogOut, 
  Sparkles,
  ShieldAlert
} from 'lucide-vue-next'

const adminStore = useAdminStore()

const navItems = [
  { name: 'Overview', path: '/', icon: Home },
  { name: 'Approval Queue', path: '/approvals', icon: CheckCircle, badge: 'pendingCount' },
  { name: 'Match Oversight', path: '/matches', icon: Link, badge: 'matchCount' },
  { name: 'Mentor Hub', path: '/mentors', icon: Users, badge: 'inactiveCount' },
  { name: 'Programme Manager', path: '/programmes', icon: ClipboardList }
]
</script>

<template>
  <aside class="w-64 bg-[#0A0A0B] border-r border-[rgba(255,255,255,0.08)] flex flex-col h-screen sticky top-0">
    <div class="p-6">
      <div class="flex items-center gap-3 mb-2">
        <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-blue-600 flex items-center justify-center text-[10px] font-bold text-white shadow-lg">
          CE
        </div>
        <div>
          <h1 class="text-sm font-bold tracking-tight">Cradle's Ecosystem</h1>
          <p class="text-[10px] text-slate-500 uppercase tracking-widest font-medium">Admin Control Centre</p>
        </div>
      </div>
      
      <div class="mt-4 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full flex items-center gap-2">
        <ShieldAlert :size="10" class="text-red-500" />
        <span class="text-[9px] font-bold text-red-500 uppercase tracking-tighter">Admin Access Only</span>
      </div>
    </div>

    <nav class="flex-1 px-4 py-4 space-y-1">
      <router-link 
        v-for="item in navItems" 
        :key="item.name"
        :to="item.path"
        class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group"
        :class="$route.path === item.path ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20' : 'text-slate-500 hover:text-white hover:bg-white/5'"
      >
        <component :is="item.icon" :size="18" :class="$route.path === item.path ? 'text-blue-400' : 'text-slate-500 group-hover:text-white'" />
        <span>{{ item.name }}</span>
      </router-link>
    </nav>

    <div class="p-4 border-t border-[rgba(255,255,255,0.08)] bg-white/[0.01]">
      <div class="flex items-center gap-2 mb-4 px-2">
        <div class="relative">
          <div class="w-2 h-2 bg-green-500 rounded-full absolute -right-0.5 -top-0.5 animate-pulse"></div>
          <Sparkles :size="14" class="text-blue-400" />
        </div>
        <span class="text-[10px] font-medium text-slate-400 truncate">Gemini 3.1 Active</span>
      </div>

      <div class="flex items-center gap-3 px-2 mb-4">
        <img :src="adminStore.user?.photoURL" class="w-8 h-8 rounded-full border border-white/10" />
        <div class="min-w-0">
          <p class="text-xs font-semibold truncate">{{ adminStore.user?.displayName }}</p>
          <p class="text-[10px] text-slate-500 truncate">{{ adminStore.user?.email }}</p>
        </div>
      </div>

      <button 
        @click="adminStore.logout"
        class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-all"
      >
        <LogOut :size="14" />
        Logout
      </button>
    </div>
  </aside>
</template>
