import { NextRequest, NextResponse } from 'next/server'
import { modelRouter } from '@/lib/ai/modelRouter'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      code,
      cursorPosition,
      language,
      context,
      maxSuggestions = 5,
      includeDocstring = true,
      includeImports = true
    } = body

    if (!code || !cursorPosition) {
      return NextResponse.json(
        { error: 'Code and cursor position are required' },
        { status: 400 }
      )
    }

    const suggestions = await generateAutocompleteSuggestions({
      code,
      cursorPosition,
      language: language || 'javascript',
      context,
      maxSuggestions,
      includeDocstring,
      includeImports,
    })

    return NextResponse.json({
      suggestions,
      count: suggestions.length,
    })
  } catch (error) {
    console.error('Autocomplete error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Autocomplete failed' },
      { status: 500 }
    )
  }
}

async function generateAutocompleteSuggestions(options: {
  code: string
  cursorPosition: { line: number; column: number }
  language: string
  context?: any
  maxSuggestions: number
  includeDocstring: boolean
  includeImports: boolean
}): Promise<Array<{
  text: string
  displayText: string
  kind: string
  detail?: string
  documentation?: string
  sortText?: string
}>> {
  const { code, cursorPosition, language, context, maxSuggestions, includeDocstring, includeImports } = options

  // Extract the current line and preceding context
  const lines = code.split('\n')
  const currentLine = lines[cursorPosition.line] || ''
  const beforeCursor = currentLine.substring(0, cursorPosition.column)
  const afterCursor = currentLine.substring(cursorPosition.column)

  // Get context lines
  const contextStart = Math.max(0, cursorPosition.line - 10)
  const contextEnd = Math.min(lines.length, cursorPosition.line + 5)
  const contextLines = lines.slice(contextStart, contextEnd)

  // Build prompt for AI
  const prompt = buildAutocompletePrompt({
    beforeCursor,
    afterCursor,
    contextLines,
    language,
    context,
    includeDocstring,
    includeImports,
  })

  try {
    const response = await modelRouter.generate(prompt, {
      model: 'gpt-4',
      temperature: 0.1, // Low temperature for consistent completions
      maxTokens: 500,
    })

    const suggestions = parseAutocompleteResponse(response, maxSuggestions)
    return suggestions
  } catch (error) {
    console.error('AI autocomplete error:', error)
    // Fallback to basic suggestions
    return generateBasicSuggestions(beforeCursor, language, maxSuggestions)
  }
}

function buildAutocompletePrompt(options: {
  beforeCursor: string
  afterCursor: string
  contextLines: string[]
  language: string
  context?: any
  includeDocstring: boolean
  includeImports: boolean
}): string {
  const { beforeCursor, afterCursor, contextLines, language, context, includeDocstring, includeImports } = options

  return `You are an expert code autocomplete assistant for ${language}. Provide intelligent code completions.

CODE CONTEXT:
${contextLines.map((line, idx) => `${idx + 1}: ${line}`).join('\n')}

CURRENT LINE (cursor at |):
${beforeCursor}|${afterCursor}

${context ? `ADDITIONAL CONTEXT:\n${JSON.stringify(context, null, 2)}\n` : ''}

INSTRUCTIONS:
- Complete the code at the cursor position
- Provide ${includeDocstring ? 'docstrings' : 'no docstrings'}
- ${includeImports ? 'Include import suggestions if needed' : 'Do not suggest imports'}
- Return completions as a JSON array
- Each completion should be a valid code snippet

RESPONSE FORMAT:
[
  {
    "text": "completion code here",
    "displayText": "readable completion",
    "kind": "function|variable|class|method|property|keyword",
    "detail": "additional info",
    "documentation": "optional documentation"
  }
]

Return only the JSON array, no other text.`
}

function parseAutocompleteResponse(response: string, maxSuggestions: number): Array<{
  text: string
  displayText: string
  kind: string
  detail?: string
  documentation?: string
  sortText?: string
}> {
  try {
    const suggestions = JSON.parse(response)

    if (!Array.isArray(suggestions)) {
      throw new Error('Response is not an array')
    }

    return suggestions.slice(0, maxSuggestions).map(suggestion => ({
      text: suggestion.text || '',
      displayText: suggestion.displayText || suggestion.text || '',
      kind: suggestion.kind || 'text',
      detail: suggestion.detail,
      documentation: suggestion.documentation,
      sortText: suggestion.sortText,
    }))
  } catch (error) {
    console.error('Failed to parse autocomplete response:', error)
    return []
  }
}

function generateBasicSuggestions(beforeCursor: string, language: string, maxSuggestions: number): Array<{
  text: string
  displayText: string
  kind: string
  detail?: string
  documentation?: string
}> {
  const suggestions: Array<{
    text: string
    displayText: string
    kind: string
    detail?: string
    documentation?: string
  }> = []

  // Basic keyword suggestions based on language
  const keywords: Record<string, string[]> = {
    javascript: ['const', 'let', 'var', 'function', 'if', 'else', 'for', 'while', 'return', 'import', 'export'],
    typescript: ['const', 'let', 'var', 'function', 'if', 'else', 'for', 'while', 'return', 'import', 'export', 'interface', 'type'],
    python: ['def', 'if', 'else', 'for', 'while', 'return', 'import', 'class', 'try', 'except'],
  }

  const langKeywords = keywords[language] || keywords.javascript

  // Check what the user is typing
  const lastWord = beforeCursor.split(/\s+/).pop() || ''

  for (const keyword of langKeywords) {
    if (keyword.startsWith(lastWord) && keyword !== lastWord) {
      suggestions.push({
        text: keyword,
        displayText: keyword,
        kind: 'keyword',
        detail: `${language} keyword`,
      })
    }
  }

  return suggestions.slice(0, maxSuggestions)
}
