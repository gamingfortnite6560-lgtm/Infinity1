import OpenAI from 'openai'
import { AIProvider } from '../modelRouter'

class OpenAIProvider implements AIProvider {
  name = 'OpenAI'
  supportsStreaming = true
  private client: OpenAI

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is required')
    }

    this.client = new OpenAI({
      apiKey: apiKey,
    })
  }

  async generate(prompt: string, options: any = {}): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: options.model || 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 4000,
        stream: false,
      })

      return response.choices[0]?.message?.content || ''
    } catch (error) {
      console.error('OpenAI API error:', error)
      throw new Error(`OpenAI API error: ${error}`)
    }
  }

  async *generateStream(prompt: string, options: any = {}): AsyncIterable<string> {
    try {
      const stream = await this.client.chat.completions.create({
        model: options.model || 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 4000,
        stream: true,
      })

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content
        if (content) {
          yield content
        }
      }
    } catch (error) {
      console.error('OpenAI streaming error:', error)
      throw new Error(`OpenAI streaming error: ${error}`)
    }
  }
}

export default OpenAIProvider
