import Anthropic from '@anthropic-ai/sdk'
import { AIProvider } from '../modelRouter'

class AnthropicProvider implements AIProvider {
  name = 'Anthropic'
  supportsStreaming = true
  private client: Anthropic

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is required')
    }

    this.client = new Anthropic({
      apiKey: apiKey,
    })
  }

  async generate(prompt: string, options: any = {}): Promise<string> {
    try {
      const response = await this.client.messages.create({
        model: options.model || 'claude-3-sonnet-20240229',
        max_tokens: options.maxTokens || 4000,
        temperature: options.temperature || 0.7,
        messages: [{ role: 'user', content: prompt }],
      })

      return response.content[0]?.type === 'text' ? response.content[0].text : ''
    } catch (error) {
      console.error('Anthropic API error:', error)
      throw new Error(`Anthropic API error: ${error}`)
    }
  }

  async *generateStream(prompt: string, options: any = {}): AsyncIterable<string> {
    try {
      const stream = await this.client.messages.create({
        model: options.model || 'claude-3-sonnet-20240229',
        max_tokens: options.maxTokens || 4000,
        temperature: options.temperature || 0.7,
        messages: [{ role: 'user', content: prompt }],
        stream: true,
      })

      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
          yield chunk.delta.text
        }
      }
    } catch (error) {
      console.error('Anthropic streaming error:', error)
      throw new Error(`Anthropic streaming error: ${error}`)
    }
  }
}

export default AnthropicProvider
