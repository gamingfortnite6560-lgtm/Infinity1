'use client'

import { useState } from 'react'
import { Editor } from '@/components/editor/Editor'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { FileExplorer } from '@/components/file-explorer/FileExplorer'
import { Terminal } from '@/components/terminal/Terminal'
import { GitPanel } from '@/components/git/GitPanel'
import { Settings } from '@/components/settings/Settings'
import { AgentIndicator } from '@/components/AgentIndicator'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Split, FileText, Terminal as TerminalIcon, GitBranch, Settings as SettingsIcon } from 'lucide-react'

export default function Home() {
  const [activeTab, setActiveTab] = useState('editor')

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-bold">AI Cursor IDE</h1>
          <AgentIndicator />
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant={activeTab === 'editor' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('editor')}
          >
            <FileText className="w-4 h-4 mr-2" />
            Editor
          </Button>
          <Button
            variant={activeTab === 'chat' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('chat')}
          >
            <Split className="w-4 h-4 mr-2" />
            Chat
          </Button>
          <Button
            variant={activeTab === 'terminal' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('terminal')}
          >
            <TerminalIcon className="w-4 h-4 mr-2" />
            Terminal
          </Button>
          <Button
            variant={activeTab === 'git' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('git')}
          >
            <GitBranch className="w-4 h-4 mr-2" />
            Git
          </Button>
          <Button
            variant={activeTab === 'settings' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('settings')}
          >
            <SettingsIcon className="w-4 h-4 mr-2" />
            Settings
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* File Explorer Sidebar */}
        <div className="w-64 border-r border-border">
          <FileExplorer />
        </div>

        {/* Main Panel */}
        <div className="flex-1 flex flex-col">
          {activeTab === 'editor' && <Editor />}
          {activeTab === 'chat' && <ChatPanel />}
          {activeTab === 'terminal' && <Terminal />}
          {activeTab === 'git' && <GitPanel />}
          {activeTab === 'settings' && <Settings />}
        </div>
      </div>
    </div>
  )
}
