import { modelRouter } from '../ai/modelRouter'

export interface Embedding {
  vector: number[]
  text: string
  metadata?: Record<string, any>
}

export class Embedder {
  private cache: Map<string, Embedding> = new Map()

  async generateEmbedding(text: string): Promise<Embedding> {
    // Check cache first
    if (this.cache.has(text)) {
      return this.cache.get(text)!
    }

    try {
      // Use OpenAI's embedding API (or could be extended for other providers)
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: text,
          model: 'text-embedding-ada-002',
        }),
      })

      if (!response.ok) {
        throw new Error(`Embedding API returned ${response.status}`)
      }

      const data = await response.json()
      const embedding: Embedding = {
        vector: data.data[0].embedding,
        text: text,
      }

      // Cache the result
      this.cache.set(text, embedding)

      return embedding
    } catch (error) {
      console.error('Embedding generation error:', error)
      throw new Error(`Failed to generate embedding: ${error}`)
    }
  }

  async generateEmbeddings(texts: string[]): Promise<Embedding[]> {
    const embeddings: Embedding[] = []

    // Process in batches to avoid rate limits
    const batchSize = 10
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize)
      const batchPromises = batch.map(text => this.generateEmbedding(text))
      const batchResults = await Promise.all(batchPromises)
      embeddings.push(...batchResults)
    }

    return embeddings
  }

  cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
      throw new Error('Vectors must have the same length')
    }

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i]
      normA += vecA[i] * vecA[i]
      normB += vecB[i] * vecB[i]
    }

    normA = Math.sqrt(normA)
    normB = Math.sqrt(normB)

    if (normA === 0 || normB === 0) {
      return 0
    }

    return dotProduct / (normA * normB)
  }

  clearCache(): void {
    this.cache.clear()
  }
}

export const embedder = new Embedder()
