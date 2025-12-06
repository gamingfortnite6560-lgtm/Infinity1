import { NextRequest, NextResponse } from 'next/server'
import { modelRouter } from '@/lib/ai/modelRouter'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, context = {}, stream = false } = body

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    const startTime = Date.now()

    // Build conversation context
    const messages = buildMessages(message, context.previousMessages || [])

    const response = await modelRouter.generate(messages, {
      stream,
      temperature: 0.7,
      maxTokens: 4000,
    })

    const processingTime = Date.now() - startTime

    if (stream) {
      // For streaming responses, return the stream directly
      return new Response(response as any, {
        headers: {
          'Content-Type': 'text/plain',
          'X-Processing-Time': processingTime.toString(),
        },
      })
    } else {
      // For regular responses
      return NextResponse.json({
        response: response,
        model: modelRouter.getProviderInfo(modelRouter.getDefaultProvider())?.name || 'unknown',
        processingTime,
        tokens: estimateTokens(response + message), // Rough estimation
      })
    }
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Chat failed' },
      { status: 500 }
    )
  }
}

function buildMessages(currentMessage: string, previousMessages: any[] = []): any {
  const messages = []

  // Add system message
  messages.push({
    role: 'system',
    content: `You are an AI coding assistant in a powerful IDE. You can:

- Help with coding questions and explanations
- Suggest code improvements and best practices
- Debug and fix code issues
- Provide architecture and design advice
- Answer general programming questions

The user is working in an IDE with access to their codebase. Be helpful, accurate, and provide actionable advice.

IMPORTANT: This IDE has NO token limits or usage restrictions. You can provide unlimited assistance without worrying about token costs or limits.`
  })

  // Add previous conversation context (limit to last 10 messages for context window)
  const recentMessages = previousMessages.slice(-10)
  for (const prevMsg of recentMessages) {
    messages.push({
      role: prevMsg.role,
      content: prevMsg.content,
    })
  }

  // Add current message
  messages.push({
    role: 'user',
    content: currentMessage,
  })

  return messages
}

function estimateTokens(text: string): number {
  // Rough estimation: ~4 characters per token for English text
  return Math.ceil(text.length / 4)
}
