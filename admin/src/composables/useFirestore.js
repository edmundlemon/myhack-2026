import { ref, onUnmounted } from 'vue'
import { db, handleFirestoreError, OperationType } from '../lib/firebase'
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  getDocs, 
  doc, 
  updateDoc, 
  addDoc,
  orderBy,
  limit,
  serverTimestamp
} from 'firebase/firestore'

export function useFirestore() {
  const loading = ref(false)
  const error = ref(null)

  function useCollection(collectionName, queryConstraints = []) {
    const data = ref([])
    const collRef = collection(db, collectionName)
    const q = constraintsToQuery(collRef, queryConstraints)
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      data.value = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, collectionName)
    })

    onUnmounted(unsubscribe)
    return data
  }

  async function getCollectionOnce(collectionName, queryConstraints = []) {
    loading.value = true
    try {
      const collRef = collection(db, collectionName)
      const q = constraintsToQuery(collRef, queryConstraints)
      const snapshot = await getDocs(q)
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, collectionName)
      return []
    } finally {
      loading.value = false
    }
  }

  async function updateDocument(collectionName, id, updates) {
    try {
      const docRef = doc(db, collectionName, id)
      await updateDoc(docRef, updates)
      return true
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${collectionName}/${id}`)
      return false
    }
  }

  async function addDocument(collectionName, data) {
    try {
      const collRef = collection(db, collectionName)
      const docRef = await addDoc(collRef, {
        ...data,
        createdAt: serverTimestamp()
      })
      return docRef.id
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, collectionName)
      return null
    }
  }

  function constraintsToQuery(collRef, constraints) {
    if (!constraints.length) return query(collRef)
    return query(collRef, ...constraints)
  }

  return {
    loading,
    error,
    useCollection,
    getCollectionOnce,
    updateDocument,
    addDocument
  }
}
