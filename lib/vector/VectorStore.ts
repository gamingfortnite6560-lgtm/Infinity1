import * as faiss from 'faiss-node'
import { Embedding, embedder } from './Embedder'

export interface SearchResult {
  text: string
  score: number
  metadata?: Record<string, any>
}

export class VectorStore {
  private index: any = null
  private embeddings: Embedding[] = []
  private isInitialized: boolean = false

  async initialize(): Promise<void> {
    if (this.isInitialized) return

    try {
      // Initialize FAISS index
      const dimension = 1536 // OpenAI ada-002 embedding dimension
      this.index = new faiss.IndexFlatIP(dimension)
      this.isInitialized = true
    } catch (error) {
      console.error('Failed to initialize FAISS index:', error)
      throw new Error('Vector store initialization failed')
    }
  }

  async addEmbeddings(embeddings: Embedding[]): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize()
    }

    // Store embeddings for metadata lookup
    this.embeddings.push(...embeddings)

    // Convert embeddings to FAISS format
    const vectors = embeddings.map(e => e.vector)
    const vectorArray = new Float32Array(vectors.flat())

    // Add to FAISS index
    this.index.add(vectorArray)
  }

  async search(query: string, topK: number = 5): Promise<SearchResult[]> {
    if (!this.isInitialized) {
      await this.initialize()
    }

    try {
      // Generate embedding for query
      const queryEmbedding = await embedder.generateEmbedding(query)

      // Search FAISS index
      const searchVector = new Float32Array(queryEmbedding.vector)
      const { distances, labels } = this.index.search(searchVector, topK)

      // Convert results back to SearchResult format
      const results: SearchResult[] = []
      for (let i = 0; i < labels.length; i++) {
        const label = labels[i]
        if (label >= 0 && label < this.embeddings.length) {
          results.push({
            text: this.embeddings[label].text,
            score: distances[i],
            metadata: this.embeddings[label].metadata,
          })
        }
      }

      return results
    } catch (error) {
      console.error('Vector search error:', error)
      throw new Error(`Vector search failed: ${error}`)
    }
  }

  async saveIndex(filePath: string): Promise<void> {
    if (!this.isInitialized) return

    try {
      // Save FAISS index
      faiss.writeIndex(this.index, filePath + '.faiss')

      // Save embeddings metadata
      const metadata = this.embeddings.map(e => ({
        text: e.text,
        metadata: e.metadata,
      }))

      await require('fs').promises.writeFile(
        filePath + '.metadata.json',
        JSON.stringify(metadata, null, 2)
      )
    } catch (error) {
      console.error('Failed to save vector store:', error)
      throw new Error(`Save failed: ${error}`)
    }
  }

  async loadIndex(filePath: string): Promise<void> {
    try {
      // Load FAISS index
      this.index = faiss.readIndex(filePath + '.faiss')

      // Load embeddings metadata
      const metadataContent = await require('fs').promises.readFile(
        filePath + '.metadata.json',
        'utf-8'
      )
      const metadata = JSON.parse(metadataContent)

      this.embeddings = metadata.map((m: any) => ({
        text: m.text,
        vector: [], // Vectors are stored in FAISS index
        metadata: m.metadata,
      }))

      this.isInitialized = true
    } catch (error) {
      console.error('Failed to load vector store:', error)
      throw new Error(`Load failed: ${error}`)
    }
  }

  getStats(): { totalEmbeddings: number; dimension: number } {
    return {
      totalEmbeddings: this.embeddings.length,
      dimension: this.index ? this.index.d : 1536,
    }
  }

  clear(): void {
    this.index = null
    this.embeddings = []
    this.isInitialized = false
  }
}

export const vectorStore = new VectorStore()
