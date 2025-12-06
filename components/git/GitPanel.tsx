'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { GitBranch, GitCommit, GitMerge, History, Plus, Trash2 } from 'lucide-react'

interface GitStatus {
  current: string
  tracking?: string
  ahead: number
  behind: number
  staged: string[]
  modified: string[]
  created: string[]
  deleted: string[]
  conflicted: string[]
}

interface Commit {
  hash: string
  message: string
  author: string
  date: Date
  refs?: string[]
}

export function GitPanel() {
  const [status, setStatus] = useState<GitStatus | null>(null)
  const [commits, setCommits] = useState<Commit[]>([])
  const [branches, setBranches] = useState<string[]>([])
  const [currentBranch, setCurrentBranch] = useState('')
  const [commitMessage, setCommitMessage] = useState('')
  const [newBranchName, setNewBranchName] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadGitData()
  }, [])

  const loadGitData = async () => {
    try {
      setLoading(true)

      // Load status
      const statusResponse = await fetch('/api/git/status')
      if (statusResponse.ok) {
        const statusData = await statusResponse.json()
        setStatus(statusData)
        setCurrentBranch(statusData.current)
      }

      // Load branches
      const branchesResponse = await fetch('/api/git/branches')
      if (branchesResponse.ok) {
        const branchesData = await branchesResponse.json()
        setBranches(branchesData.branches || [])
      }

      // Load recent commits
      const commitsResponse = await fetch('/api/git/log?limit=10')
      if (commitsResponse.ok) {
        const commitsData = await commitsResponse.json()
        setCommits(commitsData.commits || [])
      }
    } catch (error) {
      console.error('Failed to load git data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCommit = async () => {
    if (!commitMessage.trim()) return

    try {
      setLoading(true)
      const response = await fetch('/api/git/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: commitMessage,
          all: true, // Commit all changes
        }),
      })

      if (response.ok) {
        setCommitMessage('')
        await loadGitData()
      } else {
        const error = await response.json()
        alert('Commit failed: ' + error.error)
      }
    } catch (error) {
      console.error('Commit error:', error)
      alert('Commit failed')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateBranch = async () => {
    if (!newBranchName.trim()) return

    try {
      setLoading(true)
      const response = await fetch('/api/git/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBranchName,
          checkout: true,
        }),
      })

      if (response.ok) {
        setNewBranchName('')
        await loadGitData()
      } else {
        const error = await response.json()
        alert('Create branch failed: ' + error.error)
      }
    } catch (error) {
      console.error('Create branch error:', error)
      alert('Create branch failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSwitchBranch = async (branchName: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/git/checkout?branch=${encodeURIComponent(branchName)}`)

      if (response.ok) {
        await loadGitData()
      } else {
        const error = await response.json()
        alert('Switch branch failed: ' + error.error)
      }
    } catch (error) {
      console.error('Switch branch error:', error)
      alert('Switch branch failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center space-x-4">
          <GitBranch className="w-5 h-5" />
          <h2 className="font-semibold">Git</h2>
          {currentBranch && (
            <Badge variant="outline">{currentBranch}</Badge>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={loadGitData} disabled={loading}>
          Refresh
        </Button>
      </div>

      {/* Git Status */}
      {status && (
        <div className="p-4 border-b border-border">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-2">Changes</h4>
              <div className="space-y-1 text-sm">
                {status.staged.length > 0 && (
                  <div className="text-green-600">+{status.staged.length} staged</div>
                )}
                {status.modified.length > 0 && (
                  <div className="text-yellow-600">~{status.modified.length} modified</div>
                )}
                {status.created.length > 0 && (
                  <div className="text-blue-600">+{status.created.length} created</div>
                )}
                {status.deleted.length > 0 && (
                  <div className="text-red-600">-{status.deleted.length} deleted</div>
                )}
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-2">Remote</h4>
              <div className="space-y-1 text-sm">
                {status.ahead > 0 && (
                  <div className="text-blue-600">↑{status.ahead} ahead</div>
                )}
                {status.behind > 0 && (
                  <div className="text-orange-600">↓{status.behind} behind</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <Tabs defaultValue="commit" className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="commit">Commit</TabsTrigger>
          <TabsTrigger value="branches">Branches</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="commit" className="flex-1 p-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <GitCommit className="w-5 h-5 mr-2" />
                Commit Changes
              </CardTitle>
              <CardDescription>
                Create a new commit with your changes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Commit Message</label>
                <Input
                  placeholder="Enter commit message..."
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                />
              </div>
              <Button
                onClick={handleCommit}
                disabled={!commitMessage.trim() || loading}
                className="w-full"
              >
                <GitCommit className="w-4 h-4 mr-2" />
                Commit
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="branches" className="flex-1 p-4">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Plus className="w-5 h-5 mr-2" />
                  Create Branch
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  placeholder="Branch name..."
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                />
                <Button
                  onClick={handleCreateBranch}
                  disabled={!newBranchName.trim() || loading}
                  className="w-full"
                >
                  Create Branch
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <GitBranch className="w-5 h-5 mr-2" />
                  Branches
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-48">
                  <div className="space-y-2">
                    {branches.map((branch) => (
                      <div
                        key={branch}
                        className={`flex items-center justify-between p-2 rounded cursor-pointer ${
                          branch === currentBranch ? 'bg-muted' : 'hover:bg-muted/50'
                        }`}
                        onClick={() => branch !== currentBranch && handleSwitchBranch(branch)}
                      >
                        <div className="flex items-center space-x-2">
                          <GitBranch className="w-4 h-4" />
                          <span className="text-sm">{branch}</span>
                          {branch === currentBranch && (
                            <Badge variant="secondary" className="text-xs">Current</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="flex-1 p-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <History className="w-5 h-5 mr-2" />
                Commit History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-4">
                  {commits.map((commit) => (
                    <div key={commit.hash} className="border-l-2 border-muted pl-4 pb-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{commit.message}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {commit.author} • {commit.date.toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-xs font-mono text-muted-foreground">
                          {commit.hash.substring(0, 7)}
                        </div>
                      </div>
                      {commit.refs && commit.refs.length > 0 && (
                        <div className="flex space-x-1 mt-2">
                          {commit.refs.map((ref) => (
                            <Badge key={ref} variant="outline" className="text-xs">
                              {ref}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
