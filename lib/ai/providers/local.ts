import { AIProvider } from '../modelRouter'

class LocalProvider implements AIProvider {
  name = 'Local LLM'
  supportsStreaming = false
  private baseUrl: string

  constructor() {
    this.baseUrl = process.env.LOCAL_LLM_URL || 'http://localhost:11434'
  }

  async generate(prompt: string, options: any = {}): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options.model || 'llama2',
          prompt: prompt,
          stream: false,
          options: {
            temperature: options.temperature || 0.7,
            num_predict: options.maxTokens || 4000,
          },
        }),
      })

      if (!response.ok) {
        throw new Error(`Local LLM API returned ${response.status}`)
      }

      const data = await response.json()
      return data.response || ''
    } catch (error) {
      console.error('Local LLM API error:', error)
      throw new Error(`Local LLM API error: ${error}`)
    }
  }

  // Streaming not implemented for local provider yet
  async *generateStream(prompt: string, options: any = {}): AsyncIterable<string> {
    // For now, just yield the full response
    const response = await this.generate(prompt, options)
    yield response
  }
}

export default LocalProvider
