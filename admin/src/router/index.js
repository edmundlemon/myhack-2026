import { createRouter, createWebHistory } from 'vue-router'
import { useAdminStore } from '../stores/authStore'

const router = createRouter({
  history: createWebHistory('/admin/'),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { public: true }
    },
    {
      path: '/',
      name: 'dashboard',
      component: () => import('../views/DashboardView.vue')
    },
    {
      path: '/approvals',
      name: 'approvals',
      component: () => import('../views/ApprovalQueueView.vue')
    },
    {
      path: '/matches',
      name: 'matches',
      component: () => import('../views/MatchOversightView.vue')
    },
    {
      path: '/mentors',
      name: 'mentors',
      component: () => import('../views/MentorHubView.vue')
    },
    {
      path: '/programmes',
      name: 'programmes',
      component: () => import('../views/ProgrammeManagerView.vue')
    }
  ]
})

router.beforeEach((to, from, next) => {
  const adminStore = useAdminStore()
  
  if (!to.meta.public && !adminStore.isAuthenticated) {
    next({ name: 'login' })
  } else if (to.name === 'login' && adminStore.isAuthenticated) {
    next({ name: 'dashboard' })
  } else {
    next()
  }
})

export default router
