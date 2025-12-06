import { NextRequest, NextResponse } from 'next/server'
import { TaskPlanner } from '@/lib/agent/TaskPlanner'

const taskPlanner = new TaskPlanner()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { description, context = {} } = body

    if (!description) {
      return NextResponse.json({ error: 'Description is required' }, { status: 400 })
    }

    // Generate task plan
    const tasks = await taskPlanner.planTasks(description, context)

    return NextResponse.json({
      tasks,
      count: tasks.length,
      description,
      context,
    })
  } catch (error) {
    console.error('Task planning error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Task planning failed' },
      { status: 500 }
    )
  }
}
