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

    // Get branches
    const branches = await git.branch()

    return NextResponse.json({
      current: branches.current,
      branches: branches.all,
      local: branches.branches,
    })
  } catch (error) {
    console.error('Git branches error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get branches' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, checkout = false, repoPath = process.cwd() } = body

    if (!name) {
      return NextResponse.json({ error: 'Branch name is required' }, { status: 400 })
    }

    const git = simpleGit(repoPath)

    // Check if we're in a git repository
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      return NextResponse.json({ error: 'Not a git repository' }, { status: 400 })
    }

    // Create branch
    await git.checkoutBranch(name, 'HEAD')

    let result = { branch: name }

    if (checkout) {
      // Already on the new branch after checkoutBranch
      result = { ...result, checkedOut: true }
    } else {
      // Switch back to previous branch
      const status = await git.status()
      await git.checkout(status.current)
    }

    return NextResponse.json({
      success: true,
      ...result,
      message: `Branch '${name}' created successfully`
    })
  } catch (error) {
    console.error('Git create branch error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create branch' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const branchName = searchParams.get('name')
    const force = searchParams.get('force') === 'true'
    const repoPath = searchParams.get('path') || process.cwd()

    if (!branchName) {
      return NextResponse.json({ error: 'Branch name is required' }, { status: 400 })
    }

    const git = simpleGit(repoPath)

    // Check if we're in a git repository
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      return NextResponse.json({ error: 'Not a git repository' }, { status: 400 })
    }

    // Check current branch
    const status = await git.status()
    if (status.current === branchName) {
      return NextResponse.json({ error: 'Cannot delete current branch' }, { status: 400 })
    }

    // Delete branch
    await git.deleteLocalBranch(branchName, force)

    return NextResponse.json({
      success: true,
      branch: branchName,
      message: `Branch '${branchName}' deleted successfully`
    })
  } catch (error) {
    console.error('Git delete branch error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete branch' },
      { status: 500 }
    )
  }
}
