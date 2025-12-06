import { modelRouter } from '../ai/modelRouter'
import { AgentTask } from './AgentManager'

export class TaskPlanner {
  async planTasks(description: string, context: any = {}): Promise<AgentTask[]> {
    const prompt = this.buildPlanningPrompt(description, context)

    try {
      const response = await modelRouter.generate(prompt, {
        model: 'gpt-4',
        temperature: 0.1, // Low temperature for consistent planning
      })

      const tasks = this.parseTaskPlan(response, context)
      return tasks
    } catch (error) {
      console.error('Task planning error:', error)
      // Fallback to simple single task
      return [{
        id: this.generateTaskId(),
        description,
        type: this.inferTaskType(description),
        context,
        priority: 'medium',
        status: 'pending',
      }]
    }
  }

  private buildPlanningPrompt(description: string, context: any): string {
    return `You are an AI task planner for a code editing IDE. Your job is to break down user requests into specific, actionable tasks.

User Request: "${description}"

Context:
${JSON.stringify(context, null, 2)}

Based on the request, create a detailed task plan. For each task, specify:
- Task type (code_edit, file_operation, search, analysis, custom)
- Description of what to do
- Priority (low, medium, high, urgent)
- Dependencies on other tasks (if any)
- Required context (file paths, line ranges, etc.)

Respond with a JSON array of tasks. Each task should have:
{
  "type": "code_edit|file_operation|search|analysis|custom",
  "description": "Detailed description",
  "priority": "low|medium|high|urgent",
  "dependencies": ["task_id_1", "task_id_2"],
  "context": {
    "filePath": "path/to/file",
    "lineRange": [start, end],
    "selection": "selected code"
  }
}

Example for "Add error handling to login function":
[
  {
    "type": "analysis",
    "description": "Analyze the login function to understand current error handling",
    "priority": "high",
    "dependencies": [],
    "context": {
      "filePath": "auth/login.js"
    }
  },
  {
    "type": "code_edit",
    "description": "Add try-catch blocks and proper error messages",
    "priority": "high",
    "dependencies": ["analysis_task_id"],
    "context": {
      "filePath": "auth/login.js",
      "lineRange": [10, 50]
    }
  }
]

Return only the JSON array, no additional text.`
  }

  private parseTaskPlan(response: string, context: any): AgentTask[] {
    try {
      const taskPlans = JSON.parse(response)

      if (!Array.isArray(taskPlans)) {
        throw new Error('Response is not an array')
      }

      const tasks: AgentTask[] = []
      const taskMap = new Map<string, AgentTask>()

      taskPlans.forEach((plan: any, index: number) => {
        const task: AgentTask = {
          id: this.generateTaskId(),
          description: plan.description || '',
          type: this.validateTaskType(plan.type),
          context: { ...context, ...plan.context },
          priority: this.validatePriority(plan.priority),
          dependencies: plan.dependencies || [],
          status: 'pending',
        }

        tasks.push(task)
        taskMap.set(task.id, task)

        // Update dependencies to use actual task IDs
        if (plan.dependencies && plan.dependencies.length > 0) {
          task.dependencies = plan.dependencies.map((depIndex: number) => {
            return tasks[depIndex]?.id || ''
          }).filter(Boolean)
        }
      })

      // Resolve dependencies
      tasks.forEach(task => {
        task.dependencies = task.dependencies?.map(depId => {
          // If depId is a number, it refers to array index
          if (typeof depId === 'number' && depId < tasks.length) {
            return tasks[depId].id
          }
          return depId
        }).filter(Boolean) || []
      })

      return tasks
    } catch (error) {
      console.error('Failed to parse task plan:', error)
      // Fallback to single task
      return [{
        id: this.generateTaskId(),
        description: response,
        type: 'code_edit',
        context,
        priority: 'medium',
        status: 'pending',
      }]
    }
  }

  private inferTaskType(description: string): AgentTask['type'] {
    const lowerDesc = description.toLowerCase()

    if (lowerDesc.includes('search') || lowerDesc.includes('find')) {
      return 'search'
    }
    if (lowerDesc.includes('analyze') || lowerDesc.includes('review')) {
      return 'analysis'
    }
    if (lowerDesc.includes('create') || lowerDesc.includes('delete') ||
        lowerDesc.includes('rename') || lowerDesc.includes('move')) {
      return 'file_operation'
    }

    return 'code_edit'
  }

  private validateTaskType(type: string): AgentTask['type'] {
    const validTypes: AgentTask['type'][] = ['code_edit', 'file_operation', 'search', 'analysis', 'custom']
    return validTypes.includes(type as AgentTask['type']) ? (type as AgentTask['type']) : 'code_edit'
  }

  private validatePriority(priority: string): AgentTask['priority'] {
    const validPriorities: AgentTask['priority'][] = ['low', 'medium', 'high', 'urgent']
    return validPriorities.includes(priority as AgentTask['priority']) ? (priority as AgentTask['priority']) : 'medium'
  }

  private generateTaskId(): string {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}
