import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filePath = searchParams.get('path')
    const encoding = searchParams.get('encoding') || 'utf-8'
    const offset = searchParams.get('offset')
    const limit = searchParams.get('limit')

    if (!filePath) {
      return NextResponse.json({ error: 'File path is required' }, { status: 400 })
    }

    // Security check - prevent access to sensitive files
    if (isSensitiveFile(filePath)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Read file content
    let content: string | Buffer

    if (offset || limit) {
      // Partial read
      const start = offset ? parseInt(offset) : 0
      const end = limit ? start + parseInt(limit) : undefined

      if (encoding === 'buffer') {
        content = await fs.readFile(filePath)
        content = content.slice(start, end)
      } else {
        const fullContent = await fs.readFile(filePath, encoding as BufferEncoding)
        content = fullContent.slice(start, end)
      }
    } else {
      // Full read
      content = await fs.readFile(filePath, encoding === 'buffer' ? undefined : (encoding as BufferEncoding))
    }

    // Get file stats
    const stats = await fs.stat(filePath)

    return NextResponse.json({
      content: encoding === 'buffer' ? content.toString('base64') : content,
      encoding,
      size: stats.size,
      modified: stats.mtime,
      created: stats.birthtime,
    })
  } catch (error) {
    console.error('File read error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to read file' },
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
