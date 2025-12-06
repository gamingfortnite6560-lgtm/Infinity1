import OpenAIProvider from './providers/openai'
import AnthropicProvider from './providers/anthropic'
import LocalProvider from './providers/local'

export interface AIProvider {
  name: string
  generate: (prompt: string, options?: any) => Promise<string>
  generateStream?: (prompt: string, options?: any) => AsyncIterable<string>
  supportsStreaming: boolean
}

export type ProviderType = 'openai' | 'anthropic' | 'local'

class ModelRouter {
  private providers: Map<ProviderType, AIProvider> = new Map()
  private defaultProvider: ProviderType = 'openai'

  constructor() {
    // Initialize providers
    this.providers.set('openai', new OpenAIProvider())
    this.providers.set('anthropic', new AnthropicProvider())
    this.providers.set('local', new LocalProvider())
  }

  setDefaultProvider(provider: ProviderType) {
    if (!this.providers.has(provider)) {
      throw new Error(`Provider ${provider} not found`)
    }
    this.defaultProvider = provider
  }

  getProvider(provider?: ProviderType): AIProvider {
    const providerKey = provider || this.defaultProvider
    const selectedProvider = this.providers.get(providerKey)

    if (!selectedProvider) {
      throw new Error(`Provider ${providerKey} not available`)
    }

    return selectedProvider
  }

  async generate(prompt: string, options?: { provider?: ProviderType; stream?: boolean }) {
    const provider = this.getProvider(options?.provider)

    if (options?.stream && provider.generateStream) {
      return provider.generateStream(prompt, options)
    }

    return provider.generate(prompt, options)
  }

  getAvailableProviders(): ProviderType[] {
    return Array.from(this.providers.keys())
  }

  getProviderInfo(provider: ProviderType) {
    const p = this.providers.get(provider)
    return p ? {
      name: p.name,
      supportsStreaming: p.supportsStreaming
    } : null
  }
}

export const modelRouter = new ModelRouter()
export default modelRouter
