import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { auth } from '../lib/firebase'
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from 'firebase/auth'
import router from '../router'

const ALLOWLIST = [
  'admin@cradle.com.my',
  'staff@cradle.com.my',
  'vinothnaidu155@gmail.com' // Current user for testing
]

export const useAdminStore = defineStore('admin', () => {
  const user = ref(null)
  const loading = ref(true)
  const accessDenied = ref(false)

  const isAuthenticated = computed(() => !!user.value && !accessDenied.value)

  function init() {
    onAuthStateChanged(auth, (firebaseUser) => {
      loading.value = false
      if (firebaseUser) {
        if (ALLOWLIST.includes(firebaseUser.email)) {
          user.value = firebaseUser
          accessDenied.value = false
        } else {
          user.value = firebaseUser
          accessDenied.value = true
          // Wait a bit to show error before redirecting to login if we were at dashboard
          // or just stay on login with error
        }
      } else {
        user.value = null
        accessDenied.value = false
      }
    })
  }

  async function login() {
    const provider = new GoogleAuthProvider()
    try {
      const result = await signInWithPopup(auth, provider)
      if (ALLOWLIST.includes(result.user.email)) {
        router.push('/')
      } else {
        accessDenied.value = true
      }
    } catch (error) {
      console.error('Login failed:', error)
    }
  }

  async function logout() {
    await signOut(auth)
    user.value = null
    accessDenied.value = false
    router.push('/login')
  }

  return {
    user,
    loading,
    accessDenied,
    isAuthenticated,
    init,
    login,
    logout
  }
})
