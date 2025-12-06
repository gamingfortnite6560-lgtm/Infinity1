import { NextRequest, NextResponse } from 'next/server'
import { DiffEngine } from '@/lib/agent/DiffEngine'

const diffEngine = new DiffEngine()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { diffResult, confirm = false } = body

    if (!diffResult) {
      return NextResponse.json({ error: 'Diff result is required' }, { status: 400 })
    }

    if (!confirm) {
      // Preview mode - just return what would be changed
      const preview = await diffEngine.previewDiff(diffResult)
      return NextResponse.json({
        preview,
        requiresConfirmation: true,
        message: 'Review the changes above and set confirm=true to apply'
      })
    }

    // Apply the diff
    const result = await diffEngine.applyDiff(diffResult)

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Changes applied successfully',
        ...result
      })
    } else {
      return NextResponse.json({
        error: result.error || 'Failed to apply changes'
      }, { status: 500 })
    }
  } catch (error) {
    console.error('Apply diff error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to apply diff' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { originalCode, newCode, options = {} } = body

    if (!originalCode || !newCode) {
      return NextResponse.json(
        { error: 'Both originalCode and newCode are required' },
        { status: 400 }
      )
    }

    // Generate diff
    const diffResult = await diffEngine.generateDiff(originalCode, newCode, options)

    return NextResponse.json({
      diffResult,
      summary: diffResult.summary,
    })
  } catch (error) {
    console.error('Generate diff error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate diff' },
      { status: 500 }
    )
  }
}
