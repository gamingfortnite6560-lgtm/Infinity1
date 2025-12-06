import { modelRouter } from '../ai/modelRouter'

export interface RewriteRequest {
  originalCode: string
  instruction: string
  context?: {
    filePath?: string
    language?: string
    surroundingCode?: string
    imports?: string
    functionSignature?: string
  }
}

export interface RewriteResult {
  newCode: string
  explanation: string
  confidence: number
  suggestions?: string[]
}

export class RewriteEngine {
  async generateRewrite(request: RewriteRequest): Promise<RewriteResult> {
    const prompt = this.buildRewritePrompt(request)

    try {
      const response = await modelRouter.generate(prompt, {
        model: 'gpt-4',
        temperature: 0.3, // Balanced temperature for code generation
        maxTokens: 4000,
      })

      return this.parseRewriteResponse(response, request)
    } catch (error) {
      console.error('Rewrite generation error:', error)
      throw new Error(`Failed to generate rewrite: ${error}`)
    }
  }

  async generateMultipleRewrites(request: RewriteRequest, count: number = 3): Promise<RewriteResult[]> {
    const results: RewriteResult[] = []

    for (let i = 0; i < count; i++) {
      try {
        const result = await this.generateRewrite({
          ...request,
          instruction: `${request.instruction} (Option ${i + 1})`
        })
        results.push(result)
      } catch (error) {
        console.error(`Failed to generate rewrite option ${i + 1}:`, error)
      }
    }

    return results
  }

  private buildRewritePrompt(request: RewriteRequest): string {
    const { originalCode, instruction, context = {} } = request

    return `You are an expert code rewriting assistant. Your task is to rewrite the given code according to the user's instruction.

ORIGINAL CODE:
\`\`\`
${originalCode}
\`\`\`

INSTRUCTION: ${instruction}

${context.filePath ? `FILE: ${context.filePath}` : ''}
${context.language ? `LANGUAGE: ${context.language}` : ''}
${context.surroundingCode ? `SURROUNDING CODE:\n\`\`\`\n${context.surroundingCode}\n\`\`\`` : ''}
${context.imports ? `IMPORTS:\n${context.imports}` : ''}
${context.functionSignature ? `FUNCTION SIGNATURE:\n${context.functionSignature}` : ''}

Please rewrite the code following these guidelines:
1. Maintain the same functionality unless explicitly asked to change it
2. Follow the programming language's best practices
3. Use appropriate naming conventions
4. Add comments where helpful
5. Ensure proper error handling if relevant
6. Maintain consistent code style

Provide your response in this exact JSON format:
{
  "newCode": "the rewritten code here",
  "explanation": "brief explanation of the changes made",
  "confidence": 0.95,
  "suggestions": ["optional improvement suggestions"]
}

IMPORTANT: Return only valid JSON. The newCode should be properly formatted and ready to use.`
  }

  private parseRewriteResponse(response: string, request: RewriteRequest): RewriteResult {
    try {
      const result = JSON.parse(response)

      if (!result.newCode) {
        throw new Error('Response missing newCode field')
      }

      return {
        newCode: result.newCode,
        explanation: result.explanation || 'Code rewritten',
        confidence: result.confidence || 0.8,
        suggestions: result.suggestions || [],
      }
    } catch (error) {
      console.error('Failed to parse rewrite response:', error)

      // Fallback: treat the entire response as code
      return {
        newCode: response,
        explanation: 'Generated rewrite (fallback parsing)',
        confidence: 0.5,
        suggestions: ['Review the generated code carefully'],
      }
    }
  }

  async validateRewrite(originalCode: string, newCode: string): Promise<{
    isValid: boolean
    issues: string[]
    suggestions: string[]
  }> {
    const prompt = `Please validate this code rewrite:

ORIGINAL:
\`\`\`
${originalCode}
\`\`\`

REWRITTEN:
\`\`\`
${newCode}
\`\`\`

Check for:
1. Syntax errors
2. Logic errors
3. Missing functionality
4. Best practices violations
5. Security issues

Respond with JSON:
{
  "isValid": true/false,
  "issues": ["list of problems found"],
  "suggestions": ["improvement suggestions"]
}`

    try {
      const response = await modelRouter.generate(prompt, {
        model: 'gpt-4',
        temperature: 0.1,
      })

      const validation = JSON.parse(response)
      return {
        isValid: validation.isValid !== false,
        issues: validation.issues || [],
        suggestions: validation.suggestions || [],
      }
    } catch (error) {
      console.error('Validation error:', error)
      return {
        isValid: false,
        issues: ['Validation failed'],
        suggestions: ['Manual review recommended'],
      }
    }
  }

  async optimizeCode(code: string, language: string): Promise<RewriteResult> {
    return this.generateRewrite({
      originalCode: code,
      instruction: `Optimize this ${language} code for performance, readability, and best practices.`,
      context: { language },
    })
  }
}
