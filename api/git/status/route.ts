import { NextRequest, NextResponse } from 'next/server'
import { simpleGit } from 'simple-git'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const repoPath = searchParams.get('path') || process.cwd()

    const git = simpleGit(repoPath)

    // Check if we're in a git repository
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      return NextResponse.json({ error: 'Not a git repository' }, { status: 400 })
    }

    // Get git status
    const status = await git.status()

    return NextResponse.json({
      current: status.current,
      tracking: status.tracking,
      ahead: status.ahead,
      behind: status.behind,
      staged: status.staged,
      modified: status.modified,
      created: status.created,
      deleted: status.deleted,
      conflicted: status.conflicted,
      isClean: status.isClean(),
    })
  } catch (error) {
    console.error('Git status error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get git status' },
      { status: 500 }
    )
  }
}
