import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { oldPath, newPath } = body

    if (!oldPath || !newPath) {
      return NextResponse.json(
        { error: 'Both oldPath and newPath are required' },
        { status: 400 }
      )
    }

    // Security checks
    if (isSensitiveFile(oldPath) || isSensitiveFile(newPath)) {
      return NextResponse.json({ error: 'Access denied to sensitive file' }, { status: 403 })
    }

    // Check if source exists
    try {
      await fs.access(oldPath)
    } catch (error) {
      return NextResponse.json({ error: 'Source file/directory does not exist' }, { status: 404 })
    }

    // Check if destination already exists
    try {
      await fs.access(newPath)
      return NextResponse.json({ error: 'Destination already exists' }, { status: 409 })
    } catch (error) {
      // Good, destination doesn't exist
    }

    // Perform rename/move
    await fs.rename(oldPath, newPath)

    // Get stats of the renamed item
    const stats = await fs.stat(newPath)

    return NextResponse.json({
      success: true,
      oldPath,
      newPath,
      type: stats.isDirectory() ? 'directory' : 'file',
      size: stats.size,
      modified: stats.mtime,
      message: 'File/directory renamed successfully'
    })
  } catch (error) {
    console.error('File rename error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to rename file' },
      { status: 500 }
    )
  }
}

function isSensitiveFile(filePath: string): boolean {
  const sensitivePatterns = [
    /\.env$/,
    /\.key$/,
    /\.pem$/,
    /\.crt$/,
    /config\.json$/,
    /secrets\./,
    /\/etc\/passwd$/,
    /\/etc\/shadow$/,
  ]

  const normalizedPath = path.resolve(filePath).toLowerCase()
  return sensitivePatterns.some(pattern => pattern.test(normalizedPath))
}
