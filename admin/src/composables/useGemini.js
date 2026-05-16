import { ref } from 'vue'

export function useGemini() {
  const loading = ref(false)
  const error = ref(null)

  const logApi = (fnName, text) => {
    console.log(`[Gemini 3.1 Proxy] ${new Date().toISOString()} | ${fnName} | Tokens: ~${Math.ceil(text.length / 4)}`)
  }

  async function callGemini(fnName, prompt, systemInstruction = "") {
    loading.value = true
    error.value = null
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fnName, prompt, systemInstruction })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        if (response.status === 429) {
          throw new Error(errorData.message || "Gemini API Quota Exceeded. The AI advisor is resting. Please try again tomorrow.")
        }
        throw new Error(errorData.error || `Server returned ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      const text = data.text

      logApi(fnName, prompt + (text || ''))
      
      if (!text) return null

      // Clean JSON if needed
      if (text.includes('{')) {
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) return JSON.parse(jsonMatch[0])
      }
      return text
    } catch (err) {
      console.error(`Gemini Proxy Error (${fnName}):`, err)
      error.value = err.message || `Failed to generate ${fnName}. Please check server logs.`
      return null
    } finally {
      loading.value = false
    }
  }

  async function analyzeEcosystemHealth(stats) {
    const prompt = `Analyze ecosystem health based on these stats: ${JSON.stringify(stats)}. Return JSON: { healthScore: 0-100, risks: [], actions: [], summary: string }`
    return await callGemini('analyzeEcosystemHealth', prompt, "You are a professional innovation ecosystem consultant for Cradle Fund Malaysia.")
  }

  async function screenCandidate(profile) {
    const prompt = `Evaluate candidate profile: ${JSON.stringify(profile)}. Return JSON: { score: 0-100, verdict: 'approved'|'review'|'rejected', reasons: [], redFlags: [] }`
    return await callGemini('screenCandidate', prompt, "You are an expert startup screener. Flag inconsistencies or lack of scalability.")
  }

  async function enhanceLinkageBrief(partyA, partyB, existingReasoning) {
    const prompt = `Enhance this linkage brief between ${partyA.name} and ${partyB.name}. Current reasoning: ${existingReasoning}. Provide deeper strategic justification.`
    return await callGemini('enhanceLinkageBrief', prompt)
  }

  async function suggestNewMatches(users) {
    const prompt = `Suggest top 3 potential matches from these users: ${JSON.stringify(users)}. Return JSON: [{ personAUid, personBUid, matchScore, justification, suggestedOutcomes }]`
    return await callGemini('suggestNewMatches', prompt)
  }

  async function generateMentorOutreach(mentor, cohortHistory) {
    const prompt = `Generate personal re-engagement message for mentor ${mentor.name} (Expertise: ${mentor.expertise}, Cohort: ${mentor.cohortName}). Reference their specific background.`
    return await callGemini('generateMentorOutreach', prompt)
  }

  async function generateRetentionStrategy(stats) {
    const prompt = `Generate mentor retention strategy based on these stats: ${JSON.stringify(stats)}. Return JSON: { rootCauses: [], fixes: [], priorityAction: string }`
    return await callGemini('generateRetentionStrategy', prompt)
  }

  async function generateProgrammeSummary(programme, enrolledUsers) {
    const prompt = `Generate summary for programme ${programme.name}. Enrolled users: ${JSON.stringify(enrolledUsers)}. Return JSON: { breakdown: string, predictedOutcomes: [], mentorProfilesNeeded: [] }`
    return await callGemini('generateProgrammeSummary', prompt)
  }

  return {
    loading,
    error,
    analyzeEcosystemHealth,
    screenCandidate,
    enhanceLinkageBrief,
    suggestNewMatches,
    generateMentorOutreach,
    generateRetentionStrategy,
    generateProgrammeSummary
  }
}
