import { modelRouter } from '../ai/modelRouter'
import { TaskPlanner } from './TaskPlanner'
import { RewriteEngine } from './RewriteEngine'
import { DiffEngine } from './DiffEngine'
import { SafetyChecker } from './SafetyChecker'
import { FileContextCollector } from './FileContextCollector'

export interface AgentTask {
  id: string
  description: string
  type: 'code_edit' | 'file_operation' | 'search' | 'analysis' | 'custom'
  context: {
    filePath?: string
    lineRange?: [number, number]
    selection?: string
    projectRoot?: string
  }
  priority: 'low' | 'medium' | 'high' | 'urgent'
  dependencies?: string[]
  status: 'pending' | 'running' | 'completed' | 'failed'
  result?: any
  error?: string
}

export interface AgentConfig {
  maxConcurrentTasks: number
  enableSafetyChecks: boolean
  enableDiffPreview: boolean
  autoApplyChanges: boolean
  contextWindowSize: number
}

export class AgentManager {
  private taskPlanner: TaskPlanner
  private rewriteEngine: RewriteEngine
  private diffEngine: DiffEngine
  private safetyChecker: SafetyChecker
  private fileContextCollector: FileContextCollector

  private config: AgentConfig
  private activeTasks: Map<string, AgentTask> = new Map()
  private taskQueue: AgentTask[] = []
  private runningTasks: Set<string> = new Set()

  constructor(config: Partial<AgentConfig> = {}) {
    this.config = {
      maxConcurrentTasks: 3,
      enableSafetyChecks: true,
      enableDiffPreview: true,
      autoApplyChanges: false,
      contextWindowSize: 10000,
      ...config,
    }

    this.taskPlanner = new TaskPlanner()
    this.rewriteEngine = new RewriteEngine()
    this.diffEngine = new DiffEngine()
    this.safetyChecker = new SafetyChecker()
    this.fileContextCollector = new FileContextCollector()
  }

  async executeTask(task: AgentTask): Promise<AgentTask> {
    try {
      task.status = 'running'
      this.runningTasks.add(task.id)

      // Collect file context if needed
      if (task.context.filePath) {
        task.context = await this.fileContextCollector.collectContext(task.context)
      }

      // Safety check
      if (this.config.enableSafetyChecks) {
        const safetyResult = await this.safetyChecker.checkTask(task)
        if (!safetyResult.safe) {
          throw new Error(`Safety check failed: ${safetyResult.reason}`)
        }
      }

      // Execute based on task type
      switch (task.type) {
        case 'code_edit':
          task.result = await this.handleCodeEdit(task)
          break
        case 'file_operation':
          task.result = await this.handleFileOperation(task)
          break
        case 'search':
          task.result = await this.handleSearch(task)
          break
        case 'analysis':
          task.result = await this.handleAnalysis(task)
          break
        default:
          throw new Error(`Unknown task type: ${task.type}`)
      }

      task.status = 'completed'
      return task

    } catch (error) {
      task.status = 'failed'
      task.error = error instanceof Error ? error.message : 'Unknown error'
      throw error
    } finally {
      this.runningTasks.delete(task.id)
    }
  }

  async planAndExecute(description: string, context: any = {}): Promise<AgentTask[]> {
    const tasks = await this.taskPlanner.planTasks(description, context)
    const results: AgentTask[] = []

    for (const task of tasks) {
      this.activeTasks.set(task.id, task)
      this.taskQueue.push(task)
    }

    // Execute tasks respecting concurrency limits
    while (this.taskQueue.length > 0 || this.runningTasks.size > 0) {
      // Start new tasks if under concurrency limit
      while (this.runningTasks.size < this.config.maxConcurrentTasks && this.taskQueue.length > 0) {
        const task = this.taskQueue.shift()!
        this.executeTask(task).then(result => {
          results.push(result)
        }).catch(error => {
          console.error(`Task ${task.id} failed:`, error)
        })
      }

      // Wait a bit before checking again
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    return results
  }

  private async handleCodeEdit(task: AgentTask): Promise<any> {
    const { filePath, selection, lineRange } = task.context

    if (!filePath || !selection) {
      throw new Error('Code edit requires filePath and selection')
    }

    // Generate rewrite using AI
    const rewrite = await this.rewriteEngine.generateRewrite({
      originalCode: selection,
      instruction: task.description,
      context: task.context,
    })

    // Generate diff
    const diff = await this.diffEngine.generateDiff(selection, rewrite.newCode, {
      filePath,
      lineRange,
    })

    if (this.config.enableDiffPreview && !this.config.autoApplyChanges) {
      // Return diff for preview
      return { diff, preview: true }
    }

    // Apply changes
    const result = await this.diffEngine.applyDiff(diff)
    return { diff, applied: true, result }
  }

  private async handleFileOperation(task: AgentTask): Promise<any> {
    // File operations would be handled by the filesystem APIs
    // This is a placeholder for file creation, deletion, renaming, etc.
    return { message: 'File operation not yet implemented' }
  }

  private async handleSearch(task: AgentTask): Promise<any> {
    // Implement semantic search using vector store
    return { message: 'Search not yet implemented' }
  }

  private async handleAnalysis(task: AgentTask): Promise<any> {
    // Code analysis tasks
    return { message: 'Analysis not yet implemented' }
  }

  getActiveTasks(): AgentTask[] {
    return Array.from(this.activeTasks.values())
  }

  getRunningTasks(): AgentTask[] {
    return Array.from(this.runningTasks).map(id => this.activeTasks.get(id)!).filter(Boolean)
  }

  cancelTask(taskId: string): boolean {
    const task = this.activeTasks.get(taskId)
    if (!task) return false

    task.status = 'failed'
    task.error = 'Task cancelled by user'
    this.runningTasks.delete(taskId)
    return true
  }

  updateConfig(newConfig: Partial<AgentConfig>): void {
    this.config = { ...this.config, ...newConfig }
  }
}
