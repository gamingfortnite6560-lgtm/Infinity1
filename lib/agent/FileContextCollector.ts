import * as fs from 'fs/promises'
import * as path from 'path'

export interface FileContext {
  filePath?: string
  lineRange?: [number, number]
  selection?: string
  projectRoot?: string
  language?: string
  imports?: string[]
  exports?: string[]
  functions?: Array<{
    name: string
    signature: string
    lineNumber: number
  }>
  classes?: Array<{
    name: string
    lineNumber: number
  }>
  surroundingCode?: string
  dependencies?: string[]
  relatedFiles?: string[]
}

export class FileContextCollector {
  async collectContext(context: Partial<FileContext>): Promise<FileContext> {
    const fullContext: FileContext = { ...context }

    if (!fullContext.filePath) {
      return fullContext
    }

    try {
      // Read file content
      const content = await fs.readFile(fullContext.filePath, 'utf-8')
      const lines = content.split('\n')

      // Detect language
      fullContext.language = this.detectLanguage(fullContext.filePath)

      // Extract basic info
      fullContext.imports = this.extractImports(content, fullContext.language)
      fullContext.exports = this.extractExports(content, fullContext.language)

      // Extract functions and classes
      if (fullContext.language === 'typescript' || fullContext.language === 'javascript') {
        fullContext.functions = this.extractJavaScriptFunctions(content)
        fullContext.classes = this.extractJavaScriptClasses(content)
      } else if (fullContext.language === 'python') {
        fullContext.functions = this.extractPythonFunctions(content)
        fullContext.classes = this.extractPythonClasses(content)
      }

      // Get surrounding code for selection
      if (fullContext.lineRange) {
        const [start, end] = fullContext.lineRange
        const contextLines = 5 // Lines of context around selection
        const contextStart = Math.max(0, start - contextLines)
        const contextEnd = Math.min(lines.length, end + contextLines)

        fullContext.surroundingCode = lines.slice(contextStart, contextEnd).join('\n')
      }

      // Find related files
      if (fullContext.projectRoot) {
        fullContext.relatedFiles = await this.findRelatedFiles(
          fullContext.filePath,
          fullContext.projectRoot,
          fullContext.imports || []
        )
      }

      // Extract dependencies
      fullContext.dependencies = await this.extractDependencies(fullContext.filePath)

    } catch (error) {
      console.error(`Failed to collect context for ${fullContext.filePath}:`, error)
      // Continue with partial context
    }

    return fullContext
  }

  private detectLanguage(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase()

    const languageMap: Record<string, string> = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.cs': 'csharp',
      '.php': 'php',
      '.rb': 'ruby',
      '.go': 'go',
      '.rs': 'rust',
      '.swift': 'swift',
      '.kt': 'kotlin',
      '.scala': 'scala',
      '.html': 'html',
      '.css': 'css',
      '.scss': 'scss',
      '.less': 'less',
      '.json': 'json',
      '.xml': 'xml',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.md': 'markdown',
      '.sql': 'sql',
    }

    return languageMap[ext] || 'text'
  }

  private extractImports(content: string, language: string): string[] {
    const imports: string[] = []

    if (language === 'javascript' || language === 'typescript') {
      // ES6 imports
      const es6ImportRegex = /import\s+.*?\s+from\s+['"]([^'"]+)['"]/g
      let match
      while ((match = es6ImportRegex.exec(content)) !== null) {
        imports.push(match[1])
      }

      // CommonJS require
      const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g
      while ((match = requireRegex.exec(content)) !== null) {
        imports.push(match[1])
      }
    } else if (language === 'python') {
      const importRegex = /^(?:from\s+(\S+)\s+import|import\s+(\S+))/gm
      let match
      while ((match = importRegex.exec(content)) !== null) {
        imports.push(match[1] || match[2])
      }
    }

    return imports
  }

  private extractExports(content: string, language: string): string[] {
    const exports: string[] = []

    if (language === 'javascript' || language === 'typescript') {
      // ES6 exports
      const exportRegex = /export\s+(?:const|let|var|function|class|default)?\s*(\w+)/g
      let match
      while ((match = exportRegex.exec(content)) !== null) {
        exports.push(match[1])
      }
    } else if (language === 'python') {
      // Python doesn't have explicit exports, but we can look for __all__
      const allRegex = /__all__\s*=\s*\[([^\]]+)\]/s
      const match = content.match(allRegex)
      if (match) {
        const allItems = match[1].split(',').map(item => item.trim().replace(/['"]/g, ''))
        exports.push(...allItems)
      }
    }

    return exports
  }

  private extractJavaScriptFunctions(content: string): Array<{ name: string; signature: string; lineNumber: number }> {
    const functions: Array<{ name: string; signature: string; lineNumber: number }> = []

    // Function declarations
    const funcDeclRegex = /function\s+(\w+)\s*\(([^)]*)\)/g
    let match
    while ((match = funcDeclRegex.exec(content)) !== null) {
      const name = match[1]
      const params = match[2]
      const lineNumber = content.substring(0, match.index).split('\n').length
      functions.push({
        name,
        signature: `function ${name}(${params})`,
        lineNumber,
      })
    }

    // Arrow functions and function expressions assigned to variables
    const arrowFuncRegex = /(?:const|let|var)\s+(\w+)\s*=\s*(?:\(([^)]*)\)\s*=>|function\s*\(([^)]*)\))/g
    while ((match = arrowFuncRegex.exec(content)) !== null) {
      const name = match[1]
      const params = match[2] || match[3] || ''
      const lineNumber = content.substring(0, match.index).split('\n').length
      functions.push({
        name,
        signature: `${name}(${params})`,
        lineNumber,
      })
    }

    return functions
  }

  private extractJavaScriptClasses(content: string): Array<{ name: string; lineNumber: number }> {
    const classes: Array<{ name: string; lineNumber: number }> = []

    const classRegex = /class\s+(\w+)/g
    let match
    while ((match = classRegex.exec(content)) !== null) {
      const name = match[1]
      const lineNumber = content.substring(0, match.index).split('\n').length
      classes.push({ name, lineNumber })
    }

    return classes
  }

  private extractPythonFunctions(content: string): Array<{ name: string; signature: string; lineNumber: number }> {
    const functions: Array<{ name: string; signature: string; lineNumber: number }> = []

    const funcRegex = /def\s+(\w+)\s*\(([^)]*)\)/g
    let match
    while ((match = funcRegex.exec(content)) !== null) {
      const name = match[1]
      const params = match[2]
      const lineNumber = content.substring(0, match.index).split('\n').length
      functions.push({
        name,
        signature: `def ${name}(${params})`,
        lineNumber,
      })
    }

    return functions
  }

  private extractPythonClasses(content: string): Array<{ name: string; lineNumber: number }> {
    const classes: Array<{ name: string; lineNumber: number }> = []

    const classRegex = /class\s+(\w+)/g
    let match
    while ((match = classRegex.exec(content)) !== null) {
      const name = match[1]
      const lineNumber = content.substring(0, match.index).split('\n').length
      classes.push({ name, lineNumber })
    }

    return classes
  }

  private async findRelatedFiles(filePath: string, projectRoot: string, imports: string[]): Promise<string[]> {
    const relatedFiles: string[] = []

    try {
      // Find files that import this file
      const allFiles = await this.getAllSourceFiles(projectRoot)
      const targetFileName = path.basename(filePath, path.extname(filePath))

      for (const file of allFiles) {
        if (file === filePath) continue

        try {
          const content = await fs.readFile(file, 'utf-8')
          const fileImports = this.extractImports(content, this.detectLanguage(file))

          // Check if this file imports our target file
          if (fileImports.some(imp => imp.includes(targetFileName))) {
            relatedFiles.push(file)
          }
        } catch (error) {
          // Skip files that can't be read
          continue
        }
      }

      // Limit to top 5 related files
      return relatedFiles.slice(0, 5)
    } catch (error) {
      console.error('Failed to find related files:', error)
      return []
    }
  }

  private async getAllSourceFiles(rootDir: string): Promise<string[]> {
    const files: string[] = []
    const extensions = ['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c', '.cs', '.php', '.rb', '.go']

    const walk = async (dir: string): Promise<void> => {
      const entries = await fs.readdir(dir, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name)

        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          await walk(fullPath)
        } else if (entry.isFile() && extensions.some(ext => entry.name.endsWith(ext))) {
          files.push(fullPath)
        }
      }
    }

    await walk(rootDir)
    return files
  }

  private async extractDependencies(filePath: string): Promise<string[]> {
    const dependencies: string[] = []

    try {
      // Check for package.json if it's a JavaScript/TypeScript project
      const dir = path.dirname(filePath)
      const packageJsonPath = path.join(dir, 'package.json')

      try {
        const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'))
        const deps = { ...packageJson.dependencies, ...packageJson.devDependencies }
        dependencies.push(...Object.keys(deps))
      } catch (error) {
        // Not a Node.js project or package.json not found
      }

      // Check for requirements.txt if it's a Python project
      const requirementsPath = path.join(dir, 'requirements.txt')
      try {
        const requirements = await fs.readFile(requirementsPath, 'utf-8')
        const reqLines = requirements.split('\n').filter(line => line.trim() && !line.startsWith('#'))
        dependencies.push(...reqLines.map(line => line.split('==')[0].trim()))
      } catch (error) {
        // Not a Python project or requirements.txt not found
      }
    } catch (error) {
      // Failed to extract dependencies
    }

    return dependencies
  }
}
