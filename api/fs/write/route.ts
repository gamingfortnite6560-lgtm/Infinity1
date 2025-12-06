import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { filePath, content, encoding = 'utf-8', createDirs = false } = body

    if (!filePath) {
      return NextResponse.json({ error: 'File path is required' }, { status: 400 })
    }

    if (content === undefined) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 })
    }

    // Security check
    if (isSensitiveFile(filePath)) {
      return NextResponse.json({ error: 'Access denied to sensitive file' }, { status: 403 })
    }

    // Create directories if requested
    if (createDirs) {
      const dir = path.dirname(filePath)
      await fs.mkdir(dir, { recursive: true })
    }

    // Decode content if it's base64
    let writeContent: string | Buffer = content
    if (encoding === 'base64') {
      writeContent = Buffer.from(content, 'base64')
    }

    // Write file
    await fs.writeFile(filePath, writeContent, encoding === 'buffer' ? undefined : (encoding as BufferEncoding))

    // Get updated file stats
    const stats = await fs.stat(filePath)

    return NextResponse.json({
      success: true,
      size: stats.size,
      modified: stats.mtime,
      message: 'File written successfully'
    })
  } catch (error) {
    console.error('File write error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to write file' },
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
