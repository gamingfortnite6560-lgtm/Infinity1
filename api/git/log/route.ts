import { NextRequest, NextResponse } from 'next/server'
import { simpleGit } from 'simple-git'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const repoPath = searchParams.get('path') || process.cwd()
    const limit = parseInt(searchParams.get('limit') || '20')
    const branch = searchParams.get('branch')
    const file = searchParams.get('file')

    const git = simpleGit(repoPath)

    // Check if we're in a git repository
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      return NextResponse.json({ error: 'Not a git repository' }, { status: 400 })
    }

    // Build log options
    const logOptions: any = {
      '--oneline': null,
      '--pretty': 'format:%H|%s|%an|%ae|%ad',
      '--date': 'iso',
      '-n': limit,
    }

    if (branch) {
      logOptions[branch] = null
    }

    if (file) {
      logOptions['--'] = [file]
    }

    // Get commit log
    const logResult = await git.log(logOptions)

    // Parse the log output
    const commits = logResult.all.map((commit: any) => ({
      hash: commit.hash,
      message: commit.message,
      author: commit.author_name,
      email: commit.author_email,
      date: new Date(commit.date),
      refs: commit.refs ? commit.refs.split(', ') : [],
    }))

    return NextResponse.json({
      commits,
      count: commits.length,
      total: logResult.total,
    })
  } catch (error) {
    console.error('Git log error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get git log' },
      { status: 500 }
    )
  }
}
