import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filePath = searchParams.get('path')
    const recursive = searchParams.get('recursive') === 'true'

    if (!filePath) {
      return NextResponse.json({ error: 'File path is required' }, { status: 400 })
    }

    // Security checks
    if (isSensitiveFile(filePath)) {
      return NextResponse.json({ error: 'Access denied to sensitive file' }, { status: 403 })
    }

    // Additional safety checks for dangerous operations
    if (isDangerousPath(filePath)) {
      return NextResponse.json({
        error: 'Operation blocked for safety reasons'
      }, { status: 403 })
    }

    // Check if file/directory exists
    let stats
    try {
      stats = await fs.stat(filePath)
    } catch (error) {
      return NextResponse.json({ error: 'File/directory does not exist' }, { status: 404 })
    }

    // Handle directory deletion
    if (stats.isDirectory()) {
      if (!recursive) {
        // Check if directory is empty
        const entries = await fs.readdir(filePath)
        if (entries.length > 0) {
          return NextResponse.json({
            error: 'Directory is not empty. Use recursive=true to delete non-empty directories'
          }, { status: 400 })
        }
      }
      await fs.rmdir(filePath, { recursive })
    } else {
      // Handle file deletion
      await fs.unlink(filePath)
    }

    return NextResponse.json({
      success: true,
      path: filePath,
      type: stats.isDirectory() ? 'directory' : 'file',
      recursive: recursive && stats.isDirectory(),
      message: `${stats.isDirectory() ? 'Directory' : 'File'} deleted successfully`
    })
  } catch (error) {
    console.error('File delete error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete file' },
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

function isDangerousPath(filePath: string): boolean {
  const dangerousPatterns = [
    /^\/$/,           // Root directory
    /^\/etc$/,        // System config
    /^\/usr$/,        // System programs
    /^\/bin$/,        // System binaries
    /^\/sbin$/,       // System admin binaries
    /^\/boot$/,       // Boot files
    /^\/sys$/,        // System files
    /^\/proc$/,       // Process info
    /^C:\\Windows$/,  // Windows system
    /^C:\\Program Files$/, // Program files
    /^C:\\System32$/, // System32
  ]

  const normalizedPath = path.resolve(filePath).toLowerCase()
  return dangerousPatterns.some(pattern => pattern.test(normalizedPath))
}
