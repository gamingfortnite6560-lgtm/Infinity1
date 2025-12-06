import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dirPath = searchParams.get('path')
    const recursive = searchParams.get('recursive') === 'true'
    const includeHidden = searchParams.get('includeHidden') === 'true'

    if (!dirPath) {
      return NextResponse.json({ error: 'Directory path is required' }, { status: 400 })
    }

    const items = await listDirectory(dirPath, recursive, includeHidden)

    return NextResponse.json({
      path: dirPath,
      items,
      count: items.length
    })
  } catch (error) {
    console.error('Directory list error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to list directory' },
      { status: 500 }
    )
  }
}

async function listDirectory(
  dirPath: string,
  recursive: boolean = false,
  includeHidden: boolean = false
): Promise<Array<{
  name: string
  path: string
  type: 'file' | 'directory'
  size?: number
  modified?: Date
  created?: Date
}>> {
  const items: Array<{
    name: string
    path: string
    type: 'file' | 'directory'
    size?: number
    modified?: Date
    created?: Date
  }> = []

  async function readDir(currentPath: string): Promise<void> {
    const entries = await fs.readdir(currentPath, { withFileTypes: true })

    for (const entry of entries) {
      // Skip hidden files unless requested
      if (!includeHidden && entry.name.startsWith('.')) {
        continue
      }

      const fullPath = path.join(currentPath, entry.name)
      let stats

      try {
        stats = await fs.stat(fullPath)
      } catch (error) {
        // Skip files that can't be accessed
        continue
      }

      const item = {
        name: entry.name,
        path: fullPath,
        type: entry.isDirectory() ? 'directory' : 'file',
        size: entry.isFile() ? stats.size : undefined,
        modified: stats.mtime,
        created: stats.birthtime,
      }

      items.push(item)

      // Recursively read subdirectories if requested
      if (recursive && entry.isDirectory()) {
        await readDir(fullPath)
      }
    }
  }

  await readDir(dirPath)
  return items
}
