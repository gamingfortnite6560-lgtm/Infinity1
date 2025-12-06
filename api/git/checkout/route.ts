import { NextRequest, NextResponse } from 'next/server'
import { simpleGit } from 'simple-git'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { branch, create = false, repoPath = process.cwd() } = body

    if (!branch) {
      return NextResponse.json({ error: 'Branch name is required' }, { status: 400 })
    }

    const git = simpleGit(repoPath)

    // Check if we're in a git repository
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      return NextResponse.json({ error: 'Not a git repository' }, { status: 400 })
    }

    // Checkout branch
    if (create) {
      await git.checkoutBranch(branch, 'HEAD')
    } else {
      await git.checkout(branch)
    }

    // Get updated status
    const status = await git.status()

    return NextResponse.json({
      success: true,
      branch: status.current,
      message: `Switched to branch '${status.current}'`
    })
  } catch (error) {
    console.error('Git checkout error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to checkout branch' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const branch = searchParams.get('branch')
    const create = searchParams.get('create') === 'true'
    const repoPath = searchParams.get('path') || process.cwd()

    if (!branch) {
      return NextResponse.json({ error: 'Branch name is required' }, { status: 400 })
    }

    const git = simpleGit(repoPath)

    // Check if we're in a git repository
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      return NextResponse.json({ error: 'Not a git repository' }, { status: 400 })
    }

    // Checkout branch
    if (create) {
      await git.checkoutBranch(branch, 'HEAD')
    } else {
      await git.checkout(branch)
    }

    // Get updated status
    const status = await git.status()

    return NextResponse.json({
      success: true,
      branch: status.current,
      message: `Switched to branch '${status.current}'`
    })
  } catch (error) {
    console.error('Git checkout error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to checkout branch' },
      { status: 500 }
    )
  }
}
