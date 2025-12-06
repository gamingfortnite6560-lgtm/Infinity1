import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const dirPath = searchParams.get('path') || process.cwd()
    const fileTypes = searchParams.get('types')?.split(',') || []
    const caseSensitive = searchParams.get('caseSensitive') === 'true'
    const regex = searchParams.get('regex') === 'true'

    if (!query) {
      return NextResponse.json({ error: 'Search query is required' }, { status: 400 })
    }

    const results = await searchFiles(dirPath, query, {
      fileTypes,
      caseSensitive,
      regex,
    })

    return NextResponse.json({
      query,
      results,
      count: results.length
    })
  } catch (error) {
    console.error('File search error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Search failed' },
      { status: 500 }
    )
  }
}

async function searchFiles(
  dirPath: string,
  query: string,
  options: {
    fileTypes: string[]
    caseSensitive: boolean
    regex: boolean
  }
): Promise<Array<{
  file: string
  line: number
  column: number
  match: string
  context: string
}>> {
  const results: Array<{
    file: string
    line: number
    column: number
    match: string
    context: string
  }> = []

  // Prepare search pattern
  let searchPattern: RegExp
  if (options.regex) {
    searchPattern = new RegExp(query, options.caseSensitive ? 'g' : 'gi')
  } else {
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    searchPattern = new RegExp(escapedQuery, options.caseSensitive ? 'g' : 'gi')
  }

  async function searchInDirectory(currentPath: string): Promise<void> {
    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name)

        // Skip hidden files and directories
        if (entry.name.startsWith('.')) {
          continue
        }

        if (entry.isDirectory()) {
          // Skip common directories that shouldn't be searched
          if (['node_modules', '.git', 'dist', 'build', '.next'].includes(entry.name)) {
            continue
          }
          await searchInDirectory(fullPath)
        } else if (entry.isFile()) {
          // Check file type filter
          if (options.fileTypes.length > 0) {
            const ext = path.extname(entry.name).toLowerCase()
            if (!options.fileTypes.some(type => ext === type || entry.name.endsWith(type))) {
              continue
            }
          }

          try {
            const content = await fs.readFile(fullPath, 'utf-8')
            const lines = content.split('\n')

            lines.forEach((line, lineIndex) => {
              let match
              while ((match = searchPattern.exec(line)) !== null) {
                // Get context around the match
                const contextStart = Math.max(0, lineIndex - 2)
                const contextEnd = Math.min(lines.length, lineIndex + 3)
                const contextLines = lines.slice(contextStart, contextEnd)
                const context = contextLines
                  .map((ctxLine, idx) => {
                    const lineNum = contextStart + idx + 1
                    const marker = lineNum === lineIndex + 1 ? '>' : ' '
                    return `${marker} ${lineNum}: ${ctxLine}`
                  })
                  .join('\n')

                results.push({
                  file: fullPath,
                  line: lineIndex + 1,
                  column: match.index + 1,
                  match: match[0],
                  context,
                })

                // Prevent infinite loop on zero-width matches
                if (match.index === searchPattern.lastIndex) {
                  searchPattern.lastIndex++
                }
              }
            }
          } catch (error) {
            // Skip files that can't be read (binary files, permission issues, etc.)
            continue
          }
        }
      }
    } catch (error) {
      // Skip directories that can't be read
      continue
    }
  }

  await searchInDirectory(dirPath)
  return results
}
