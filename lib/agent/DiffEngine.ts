import * as fs from 'fs/promises'
import * as path from 'path'

export interface DiffChange {
  type: 'add' | 'remove' | 'modify'
  lineNumber: number
  oldContent?: string
  newContent?: string
  context?: string[]
}

export interface DiffResult {
  filePath: string
  changes: DiffChange[]
  summary: {
    additions: number
    deletions: number
    modifications: number
  }
  originalContent: string
  newContent: string
}

export class DiffEngine {
  async generateDiff(
    originalCode: string,
    newCode: string,
    options: {
      filePath?: string
      lineRange?: [number, number]
      contextLines?: number
    } = {}
  ): Promise<DiffResult> {
    const { filePath, lineRange, contextLines = 3 } = options

    // Split into lines
    const originalLines = originalCode.split('\n')
    const newLines = newCode.split('\n')

    // Generate unified diff
    const changes = this.computeDiff(originalLines, newLines, contextLines)

    // Calculate summary
    const summary = {
      additions: changes.filter(c => c.type === 'add').length,
      deletions: changes.filter(c => c.type === 'remove').length,
      modifications: changes.filter(c => c.type === 'modify').length,
    }

    return {
      filePath: filePath || '',
      changes,
      summary,
      originalContent: originalCode,
      newContent: newCode,
    }
  }

  async applyDiff(diffResult: DiffResult): Promise<{ success: boolean; error?: string }> {
    try {
      if (!diffResult.filePath) {
        throw new Error('File path is required to apply diff')
      }

      // Read current file content
      const currentContent = await fs.readFile(diffResult.filePath, 'utf-8')

      // For now, simple replacement - in production, you'd want more sophisticated patching
      if (currentContent === diffResult.originalContent) {
        await fs.writeFile(diffResult.filePath, diffResult.newContent, 'utf-8')
        return { success: true }
      } else {
        // Content has changed, need to handle conflicts
        throw new Error('File content has changed since diff was generated')
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  async previewDiff(diffResult: DiffResult): Promise<string> {
    const { changes, filePath } = diffResult

    let output = `Diff for ${filePath || 'unnamed file'}:\n`
    output += `+${diffResult.summary.additions} -${diffResult.summary.deletions} ~${diffResult.summary.modifications}\n\n`

    for (const change of changes) {
      const prefix = change.type === 'add' ? '+' : change.type === 'remove' ? '-' : '~'
      const color = change.type === 'add' ? 'green' : change.type === 'remove' ? 'red' : 'yellow'

      output += `${change.lineNumber}: ${prefix} ${change.newContent || change.oldContent}\n`

      if (change.context && change.context.length > 0) {
        output += '  Context:\n'
        change.context.forEach(line => {
          output += `    ${line}\n`
        })
      }
    }

    return output
  }

  private computeDiff(
    originalLines: string[],
    newLines: string[],
    contextLines: number = 3
  ): DiffChange[] {
    const changes: DiffChange[] = []

    // Simple diff implementation - in production, use a proper diff library
    const maxLines = Math.max(originalLines.length, newLines.length)

    for (let i = 0; i < maxLines; i++) {
      const originalLine = originalLines[i]
      const newLine = newLines[i]

      if (originalLine === undefined && newLine !== undefined) {
        // Addition
        changes.push({
          type: 'add',
          lineNumber: i + 1,
          newContent: newLine,
          context: this.getContextLines(originalLines, i, contextLines),
        })
      } else if (originalLine !== undefined && newLine === undefined) {
        // Deletion
        changes.push({
          type: 'remove',
          lineNumber: i + 1,
          oldContent: originalLine,
          context: this.getContextLines(originalLines, i, contextLines),
        })
      } else if (originalLine !== newLine) {
        // Modification
        changes.push({
          type: 'modify',
          lineNumber: i + 1,
          oldContent: originalLine,
          newContent: newLine,
          context: this.getContextLines(originalLines, i, contextLines),
        })
      }
    }

    return changes
  }

  private getContextLines(lines: string[], centerIndex: number, contextCount: number): string[] {
    const start = Math.max(0, centerIndex - contextCount)
    const end = Math.min(lines.length, centerIndex + contextCount + 1)

    return lines.slice(start, end).map((line, index) => {
      const lineNum = start + index + 1
      return `${lineNum}: ${line}`
    })
  }

  async createPatch(diffResult: DiffResult): Promise<string> {
    const { filePath, changes, originalContent, newContent } = diffResult

    let patch = `--- a/${filePath}\n+++ b/${filePath}\n`

    // Generate unified diff format
    let currentLine = 0
    for (const change of changes) {
      if (change.type === 'add') {
        patch += `@@ -${change.lineNumber},0 +${change.lineNumber},1 @@\n`
        patch += `+${change.newContent}\n`
      } else if (change.type === 'remove') {
        patch += `@@ -${change.lineNumber},1 +${change.lineNumber},0 @@\n`
        patch += `-${change.oldContent}\n`
      } else if (change.type === 'modify') {
        patch += `@@ -${change.lineNumber},1 +${change.lineNumber},1 @@\n`
        patch += `-${change.oldContent}\n`
        patch += `+${change.newContent}\n`
      }
    }

    return patch
  }

  async applyPatch(patchContent: string, targetFile: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Simple patch application - in production, use proper patch tools
      const lines = patchContent.split('\n')
      let targetContent = await fs.readFile(targetFile, 'utf-8')
      let targetLines = targetContent.split('\n')

      // Parse and apply hunks
      let i = 0
      while (i < lines.length) {
        const line = lines[i]

        if (line.startsWith('@@')) {
          // Parse hunk header @@ -oldStart,oldCount +newStart,newCount @@
          const hunkMatch = line.match(/@@ -(\d+),?(\d*) \+(\d+),?(\d*) @@/)
          if (hunkMatch) {
            const oldStart = parseInt(hunkMatch[1]) - 1
            const newStart = parseInt(hunkMatch[3]) - 1

            i++ // Move to first change line

            // Apply changes in this hunk
            let targetIndex = newStart
            while (i < lines.length && !lines[i].startsWith('@@') && lines[i].trim() !== '') {
              const changeLine = lines[i]

              if (changeLine.startsWith('+')) {
                // Addition
                targetLines.splice(targetIndex, 0, changeLine.substring(1))
                targetIndex++
              } else if (changeLine.startsWith('-')) {
                // Deletion
                targetLines.splice(targetIndex, 1)
              } else if (changeLine.startsWith(' ')) {
                // Context line
                targetIndex++
              }

              i++
            }
          } else {
            i++
          }
        } else {
          i++
        }
      }

      // Write back the modified content
      const newContent = targetLines.join('\n')
      await fs.writeFile(targetFile, newContent, 'utf-8')

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Patch application failed'
      }
    }
  }
}
