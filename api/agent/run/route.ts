import { NextRequest, NextResponse } from 'next/server'
import { AgentManager } from '@/lib/agent/AgentManager'

let agentManager: AgentManager | null = null

function getAgentManager(): AgentManager {
  if (!agentManager) {
    agentManager = new AgentManager({
      maxConcurrentTasks: 3,
      enableSafetyChecks: true,
      enableDiffPreview: true,
      autoApplyChanges: false,
      contextWindowSize: 10000,
    })
  }
  return agentManager
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { description, context = {}, config = {} } = body

    if (!description) {
      return NextResponse.json({ error: 'Description is required' }, { status: 400 })
    }

    const manager = getAgentManager()

    // Update config if provided
    if (Object.keys(config).length > 0) {
      manager.updateConfig(config)
    }

    // Execute the task
    const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    // Start execution asynchronously
    const executionPromise = manager.planAndExecute(description, {
      ...context,
      taskId,
    })

    // Return immediately with task ID for tracking
    return NextResponse.json({
      taskId,
      status: 'running',
      message: 'Agent task started'
    })

  } catch (error) {
    console.error('Agent run error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Agent execution failed' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const taskId = searchParams.get('taskId')

    if (!taskId) {
      // Return all active tasks
      const manager = getAgentManager()
      const tasks = manager.getActiveTasks()
      const runningTasks = manager.getRunningTasks()

      return NextResponse.json({
        tasks,
        runningTasks,
        count: tasks.length,
        runningCount: runningTasks.length,
      })
    }

    // Specific task status (not implemented yet - would need task storage)
    return NextResponse.json({
      error: 'Task status lookup not implemented'
    }, { status: 501 })

  } catch (error) {
    console.error('Agent status error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get agent status' },
      { status: 500 }
    )
  }
}
