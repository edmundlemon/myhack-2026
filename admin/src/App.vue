<script setup>
import { onMounted, watch } from 'vue';
import { useAdminStore } from './stores/authStore';
import { useRoute, useRouter } from 'vue-router';
import AppNav from './components/AppNav.vue';

const adminStore = useAdminStore();
const route = useRoute();
const router = useRouter();

onMounted(() => {
  adminStore.init();
});

// Watch for auth changes to redirect if on login page
watch(() => adminStore.isAuthenticated, (newVal) => {
  if (newVal && route.name === 'login') {
    router.push('/');
  }
});
</script>

<template>
  <div class="min-h-screen bg-[#0A0A0B] text-white flex">
    <!-- Only show navigation if authenticated AND NOT on login page -->
    <AppNav v-if="adminStore.isAuthenticated && route.name !== 'login'" />
    
    <main class="flex-1 overflow-auto bg-[#0A0A0B]">
      <!-- Show global loader while checking auth -->
      <div v-if="adminStore.loading" class="fixed inset-0 bg-[#0A0A0B] z-[100] flex items-center justify-center">
        <div class="flex flex-col items-center gap-4">
          <div class="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
          <p class="text-[10px] font-bold text-blue-400 uppercase tracking-[0.2em]">Cradle Ecosystem Hub</p>
        </div>
      </div>

      <router-view v-else v-slot="{ Component }">
        <transition 
          enter-active-class="transform transition duration-300 ease-out"
          enter-from-class="opacity-0 translate-y-4"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transform transition duration-200 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 translate-y-4"
          mode="out-in"
        >
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
