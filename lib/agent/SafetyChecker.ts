import { AgentTask } from './AgentManager'
import { modelRouter } from '../ai/modelRouter'

export interface SafetyCheckResult {
  safe: boolean
  reason?: string
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  suggestions?: string[]
}

export class SafetyChecker {
  private dangerousPatterns = [
    // File system operations
    /\brm\s+-rf\s+\/|\brm\s+-rf\s+\.\./,
    /\bformat\s+|mkfs/,
    /\bdd\s+if=\/dev\/zero/,

    // Network operations
    /\bcurl\s+.*\|\s*sh|\bwget\s+.*\|\s*sh/,
    /\bssh\s+.*\|\s*sh/,

    // System operations
    /\bsudo\s+.*rm\b|\bsudo\s+.*del\b/,
    /\bsystemctl\s+.*disable|\bsystemctl\s+.*stop/,

    // Database operations
    /\bDROP\s+DATABASE\b|\bDROP\s+TABLE\b/i,

    // Code injection patterns
    /\beval\s*\(/,
    /\bexec\s*\(/,
    /require\s*\(\s*.*\$\{/,

    // Sensitive file access
    /\/etc\/passwd|\/etc\/shadow/,
    /\b\.env\b|\bconfig\.json\b/,
  ]

  private riskyFileTypes = [
    '.env',
    '.key',
    '.pem',
    '.crt',
    'package-lock.json',
    'yarn.lock',
    'composer.lock',
    'Gemfile.lock',
    'requirements.txt',
  ]

  async checkTask(task: AgentTask): Promise<SafetyCheckResult> {
    // Basic pattern matching
    const basicCheck = this.performBasicChecks(task)
    if (!basicCheck.safe) {
      return basicCheck
    }

    // AI-powered analysis for complex cases
    if (this.requiresAIAnalysis(task)) {
      return await this.performAIAnalysis(task)
    }

    return {
      safe: true,
      riskLevel: 'low',
    }
  }

  private performBasicChecks(task: AgentTask): SafetyCheckResult {
    const { description, context } = task

    // Check for dangerous patterns in description
    for (const pattern of this.dangerousPatterns) {
      if (pattern.test(description)) {
        return {
          safe: false,
          reason: 'Command contains potentially dangerous operations',
          riskLevel: 'critical',
          suggestions: [
            'Review the command carefully before execution',
            'Consider using safer alternatives',
            'Test in a safe environment first',
          ],
        }
      }
    }

    // Check file paths for sensitive files
    if (context.filePath) {
      const fileName = context.filePath.split('/').pop()?.toLowerCase()
      if (fileName && this.riskyFileTypes.some(type => fileName.includes(type))) {
        return {
          safe: false,
          reason: 'Operation on sensitive configuration file',
          riskLevel: 'high',
          suggestions: [
            'Backup the file before making changes',
            'Review changes carefully',
            'Consider if this modification is necessary',
          ],
        }
      }
    }

    // Check for mass file operations
    if (description.toLowerCase().includes('all files') ||
        description.toLowerCase().includes('recursive') ||
        /\b\*\b/.test(description)) {
      return {
        safe: false,
        reason: 'Operation may affect multiple files',
        riskLevel: 'medium',
        suggestions: [
          'Specify exact files instead of wildcards',
          'Create backups first',
          'Test on a single file first',
        ],
      }
    }

    return { safe: true, riskLevel: 'low' }
  }

  private requiresAIAnalysis(task: AgentTask): boolean {
    const { description, type } = task

    // Require AI analysis for complex code changes
    if (type === 'code_edit' && description.length > 200) {
      return true
    }

    // Require AI analysis for file operations
    if (type === 'file_operation') {
      return true
    }

    // Require AI analysis for potentially risky keywords
    const riskyKeywords = [
      'delete', 'remove', 'drop', 'destroy', 'overwrite',
      'replace', 'update', 'modify', 'change',
      'system', 'admin', 'root', 'sudo',
    ]

    const lowerDesc = description.toLowerCase()
    return riskyKeywords.some(keyword => lowerDesc.includes(keyword))
  }

  private async performAIAnalysis(task: AgentTask): Promise<SafetyCheckResult> {
    const prompt = `Analyze this task for safety risks:

Task Type: ${task.type}
Description: ${task.description}
Context: ${JSON.stringify(task.context, null, 2)}

Evaluate the safety of this operation considering:
1. Potential for data loss
2. System security risks
3. Code quality impact
4. Performance implications
5. Best practices compliance

Respond with JSON:
{
  "safe": true/false,
  "riskLevel": "low|medium|high|critical",
  "reason": "brief explanation if unsafe",
  "suggestions": ["specific recommendations"]
}`

    try {
      const response = await modelRouter.generate(prompt, {
        model: 'gpt-4',
        temperature: 0.1, // Low temperature for consistent analysis
      })

      const analysis = JSON.parse(response)

      return {
        safe: analysis.safe !== false,
        riskLevel: this.validateRiskLevel(analysis.riskLevel),
        reason: analysis.reason,
        suggestions: analysis.suggestions || [],
      }
    } catch (error) {
      console.error('AI safety analysis error:', error)
      return {
        safe: false,
        riskLevel: 'medium',
        reason: 'Safety analysis failed - manual review required',
        suggestions: ['Review the task manually before proceeding'],
      }
    }
  }

  private validateRiskLevel(level: string): SafetyCheckResult['riskLevel'] {
    const validLevels: SafetyCheckResult['riskLevel'][] = ['low', 'medium', 'high', 'critical']
    return validLevels.includes(level as SafetyCheckResult['riskLevel'])
      ? (level as SafetyCheckResult['riskLevel'])
      : 'medium'
  }

  async checkCodeChange(originalCode: string, newCode: string): Promise<SafetyCheckResult> {
    // Check for obvious security issues
    const securityPatterns = [
      /password\s*=\s*["'][^"']*["']/i,
      /api[_-]?key\s*=\s*["'][^"']*["']/i,
      /secret\s*=\s*["'][^"']*["']/i,
      /eval\s*\(/,
      /exec\s*\(/,
      /system\s*\(/,
    ]

    for (const pattern of securityPatterns) {
      if (pattern.test(newCode) && !pattern.test(originalCode)) {
        return {
          safe: false,
          riskLevel: 'high',
          reason: 'New code contains potential security vulnerabilities',
          suggestions: [
            'Avoid hardcoded secrets',
            'Use environment variables for sensitive data',
            'Review authentication and authorization logic',
          ],
        }
      }
    }

    return { safe: true, riskLevel: 'low' }
  }

  async checkFileOperation(operation: string, targetPath: string): Promise<SafetyCheckResult> {
    // Check if operation is on critical system paths
    const criticalPaths = [
      '/etc',
      '/usr',
      '/bin',
      '/sbin',
      '/boot',
      '/sys',
      '/proc',
      'C:\\Windows',
      'C:\\Program Files',
      'C:\\System32',
    ]

    const normalizedPath = targetPath.replace(/\\/g, '/')
    for (const criticalPath of criticalPaths) {
      if (normalizedPath.startsWith(criticalPath)) {
        return {
          safe: false,
          riskLevel: 'critical',
          reason: 'Operation on critical system directory',
          suggestions: [
            'Avoid modifying system directories',
            'Use user-specific directories instead',
            'Consider using virtual environments',
          ],
        }
      }
    }

    return { safe: true, riskLevel: 'low' }
  }
}
