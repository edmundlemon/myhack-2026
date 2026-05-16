<script setup>
import { useAdminStore } from '../stores/authStore'
import { ShieldAlert, LogIn } from 'lucide-vue-next'

const adminStore = useAdminStore()
</script>

<template>
  <div class="fixed inset-0 flex items-center justify-center p-6 overflow-hidden">
    <!-- Animated Background -->
    <div class="absolute inset-0 z-0">
      <div class="absolute top-1/4 -left-1/4 w-96 h-96 bg-blue-600/10 blur-[120px] animate-pulse"></div>
      <div class="absolute bottom-1/4 -right-1/4 w-96 h-96 bg-purple-600/10 blur-[120px] animate-pulse delay-700"></div>
    </div>

    <div class="w-full max-w-md z-10">
      <div class="text-center mb-8">
        <div class="inline-flex w-16 h-16 rounded-2xl bg-gradient-to-br from-green-400 to-blue-600 items-center justify-center text-xl font-bold text-white shadow-2xl mb-4 transform hover:scale-110 transition-transform cursor-default">
          CE
        </div>
        <h1 class="text-2xl font-bold tracking-tight text-white mb-2">Cradle's Ecosystem</h1>
        <p class="text-slate-400 text-sm font-medium tracking-wide">Admin Control Centre</p>
      </div>

      <div class="glass-card p-8 shadow-2xl relative overflow-hidden group">
        <div class="relative z-10">
          <div class="flex items-center gap-2 mb-6">
            <ShieldAlert class="text-blue-500" :size="20" />
            <h2 class="text-lg font-bold">Internal Staff Portal</h2>
          </div>

          <p class="text-slate-400 text-sm mb-8 leading-relaxed">
            Authorized access for Cradle staff only. Gemini 3.1 AI monitoring is active for all session operations.
          </p>

          <div v-if="adminStore.accessDenied" class="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg animate-bounce">
            <p class="text-red-500 text-xs font-bold text-center uppercase tracking-wider">
              Access Denied — Cradle Staff Only
            </p>
            <button @click="adminStore.logout" class="mt-2 w-full text-center text-[10px] text-red-500 underline uppercase tracking-widest font-bold">
              Switch Account
            </button>
          </div>

          <button 
            @click="adminStore.login"
            class="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-3 shadow-lg shadow-blue-600/20"
          >
            <img src="https://www.google.com/favicon.ico" class="w-4 h-4 brightness-0 invert" />
            Sign in with Google
          </button>
        </div>

        <!-- Decorative elements -->
        <div class="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl transition-all group-hover:bg-blue-500/10"></div>
      </div>

      <p class="mt-8 text-center text-[10px] text-slate-600 uppercase tracking-[0.2em] font-bold">
        Powered by Gemini 3.1 · Built for Cradle Fund Sdn Bhd
      </p>
    </div>
  </div>
</template>
