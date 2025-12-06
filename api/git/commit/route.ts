import { NextRequest, NextResponse } from 'next/server'
import { simpleGit } from 'simple-git'
import * as path from 'path'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, files = [], all = false, repoPath = process.cwd() } = body

    if (!message) {
      return NextResponse.json({ error: 'Commit message is required' }, { status: 400 })
    }

    const git = simpleGit(repoPath)

    // Check if we're in a git repository
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      return NextResponse.json({ error: 'Not a git repository' }, { status: 400 })
    }

    // Add files to staging
    if (all) {
      await git.add('.')
    } else if (files.length > 0) {
      await git.add(files)
    } else {
      // Add all modified files
      await git.add('.')
    }

    // Check if there are changes to commit
    const status = await git.status()
    if (status.staged.length === 0 && status.modified.length === 0 && status.created.length === 0) {
      return NextResponse.json({ error: 'No changes to commit' }, { status: 400 })
    }

    // Create commit
    const result = await git.commit(message)

    return NextResponse.json({
      success: true,
      commit: result.commit || '',
      summary: result.summary,
      branch: status.current,
      message: 'Commit created successfully'
    })
  } catch (error) {
    console.error('Git commit error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to commit' },
      { status: 500 }
    )
  }
}
