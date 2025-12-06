'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Save, RefreshCw, TestTube, Palette, Code, Zap } from 'lucide-react'

interface SettingsData {
  // AI Settings
  defaultProvider: string
  enableStreaming: boolean
  maxTokens: number
  temperature: number

  // Editor Settings
  theme: string
  fontSize: number
  tabSize: number
  wordWrap: boolean
  minimap: boolean
  autoSave: boolean

  // Agent Settings
  enableSafetyChecks: boolean
  autoApplyChanges: boolean
  maxConcurrentTasks: number

  // Terminal Settings
  shell: string
  terminalTheme: string

  // Performance Settings
  enableVectorSearch: boolean
  cacheSize: number
}

export function Settings() {
  const [settings, setSettings] = useState<SettingsData>({
    defaultProvider: 'openai',
    enableStreaming: true,
    maxTokens: 4000,
    temperature: 0.7,

    theme: 'dark',
    fontSize: 14,
    tabSize: 2,
    wordWrap: true,
    minimap: true,
    autoSave: true,

    enableSafetyChecks: true,
    autoApplyChanges: false,
    maxConcurrentTasks: 3,

    shell: 'bash',
    terminalTheme: 'dark',

    enableVectorSearch: true,
    cacheSize: 100,
  })

  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)

  const updateSetting = <K extends keyof SettingsData>(
    key: K,
    value: SettingsData[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      // Save settings to localStorage or API
      localStorage.setItem('ide-settings', JSON.stringify(settings))

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Show success message
      console.log('Settings saved successfully')
    } catch (error) {
      console.error('Failed to save settings:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleTestConnection = async () => {
    setTesting(true)
    try {
      // Test AI provider connection
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Hello, this is a test message.',
        }),
      })

      if (response.ok) {
        alert('Connection test successful!')
      } else {
        alert('Connection test failed. Check your configuration.')
      }
    } catch (error) {
      alert('Connection test failed: ' + error)
    } finally {
      setTesting(false)
    }
  }

  const handleReset = () => {
    if (confirm('Reset all settings to defaults?')) {
      setSettings({
        defaultProvider: 'openai',
        enableStreaming: true,
        maxTokens: 4000,
        temperature: 0.7,

        theme: 'dark',
        fontSize: 14,
        tabSize: 2,
        wordWrap: true,
        minimap: true,
        autoSave: true,

        enableSafetyChecks: true,
        autoApplyChanges: false,
        maxConcurrentTasks: 3,

        shell: 'bash',
        terminalTheme: 'dark',

        enableVectorSearch: true,
        cacheSize: 100,
      })
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-border">
        <div className="flex items-center space-x-4">
          <Palette className="w-6 h-6" />
          <div>
            <h1 className="text-2xl font-bold">Settings</h1>
            <p className="text-muted-foreground">Configure your IDE preferences</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={handleReset}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Settings Tabs */}
      <div className="flex-1 overflow-auto">
        <Tabs defaultValue="ai" className="p-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="ai">AI</TabsTrigger>
            <TabsTrigger value="editor">Editor</TabsTrigger>
            <TabsTrigger value="agent">Agent</TabsTrigger>
            <TabsTrigger value="terminal">Terminal</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>

          {/* AI Settings */}
          <TabsContent value="ai" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Zap className="w-5 h-5 mr-2" />
                  AI Configuration
                </CardTitle>
                <CardDescription>
                  Configure AI providers and behavior
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="defaultProvider">Default Provider</Label>
                    <Select
                      value={settings.defaultProvider}
                      onValueChange={(value) => updateSetting('defaultProvider', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="anthropic">Anthropic</SelectItem>
                        <SelectItem value="local">Local LLM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maxTokens">Max Tokens</Label>
                    <Input
                      id="maxTokens"
                      type="number"
                      value={settings.maxTokens}
                      onChange={(e) => updateSetting('maxTokens', parseInt(e.target.value))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="temperature">Temperature</Label>
                    <Input
                      id="temperature"
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={settings.temperature}
                      onChange={(e) => updateSetting('temperature', parseFloat(e.target.value))}
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="enableStreaming"
                      checked={settings.enableStreaming}
                      onCheckedChange={(checked) => updateSetting('enableStreaming', checked)}
                    />
                    <Label htmlFor="enableStreaming">Enable Streaming</Label>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Connection Test</h4>
                    <p className="text-sm text-muted-foreground">
                      Test your AI provider connection
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={testing}
                  >
                    <TestTube className="w-4 h-4 mr-2" />
                    {testing ? 'Testing...' : 'Test Connection'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Editor Settings */}
          <TabsContent value="editor" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Code className="w-5 h-5 mr-2" />
                  Editor Configuration
                </CardTitle>
                <CardDescription>
                  Customize your code editing experience
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="theme">Theme</Label>
                    <Select
                      value={settings.theme}
                      onValueChange={(value) => updateSetting('theme', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="auto">Auto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fontSize">Font Size</Label>
                    <Input
                      id="fontSize"
                      type="number"
                      value={settings.fontSize}
                      onChange={(e) => updateSetting('fontSize', parseInt(e.target.value))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tabSize">Tab Size</Label>
                    <Input
                      id="tabSize"
                      type="number"
                      value={settings.tabSize}
                      onChange={(e) => updateSetting('tabSize', parseInt(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Features</Label>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="wordWrap"
                          checked={settings.wordWrap}
                          onCheckedChange={(checked) => updateSetting('wordWrap', checked)}
                        />
                        <Label htmlFor="wordWrap">Word Wrap</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="minimap"
                          checked={settings.minimap}
                          onCheckedChange={(checked) => updateSetting('minimap', checked)}
                        />
                        <Label htmlFor="minimap">Minimap</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="autoSave"
                          checked={settings.autoSave}
                          onCheckedChange={(checked) => updateSetting('autoSave', checked)}
                        />
                        <Label htmlFor="autoSave">Auto Save</Label>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Agent Settings */}
          <TabsContent value="agent" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>AI Agent Configuration</CardTitle>
                <CardDescription>
                  Configure AI agent behavior and safety settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="enableSafetyChecks"
                      checked={settings.enableSafetyChecks}
                      onCheckedChange={(checked) => updateSetting('enableSafetyChecks', checked)}
                    />
                    <div>
                      <Label htmlFor="enableSafetyChecks">Enable Safety Checks</Label>
                      <p className="text-sm text-muted-foreground">
                        Validate AI actions before execution
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="autoApplyChanges"
                      checked={settings.autoApplyChanges}
                      onCheckedChange={(checked) => updateSetting('autoApplyChanges', checked)}
                    />
                    <div>
                      <Label htmlFor="autoApplyChanges">Auto Apply Changes</Label>
                      <p className="text-sm text-muted-foreground">
                        Automatically apply AI-suggested code changes
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maxConcurrentTasks">Max Concurrent Tasks</Label>
                    <Input
                      id="maxConcurrentTasks"
                      type="number"
                      min="1"
                      max="10"
                      value={settings.maxConcurrentTasks}
                      onChange={(e) => updateSetting('maxConcurrentTasks', parseInt(e.target.value))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Terminal Settings */}
          <TabsContent value="terminal" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Terminal Configuration</CardTitle>
                <CardDescription>
                  Configure terminal appearance and behavior
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="shell">Default Shell</Label>
                    <Select
                      value={settings.shell}
                      onValueChange={(value) => updateSetting('shell', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bash">Bash</SelectItem>
                        <SelectItem value="zsh">Zsh</SelectItem>
                        <SelectItem value="fish">Fish</SelectItem>
                        <SelectItem value="powershell">PowerShell</SelectItem>
                        <SelectItem value="cmd">Command Prompt</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="terminalTheme">Theme</Label>
                    <Select
                      value={settings.terminalTheme}
                      onValueChange={(value) => updateSetting('terminalTheme', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="monokai">Monokai</SelectItem>
                        <SelectItem value="solarized">Solarized</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Performance Settings */}
          <TabsContent value="performance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Settings</CardTitle>
                <CardDescription>
                  Optimize performance and resource usage
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enableVectorSearch"
                    checked={settings.enableVectorSearch}
                    onCheckedChange={(checked) => updateSetting('enableVectorSearch', checked)}
                  />
                  <div>
                    <Label htmlFor="enableVectorSearch">Enable Vector Search</Label>
                    <p className="text-sm text-muted-foreground">
                      Use semantic search for better code understanding
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="cacheSize">Cache Size (MB)</Label>
                    <Input
                      id="cacheSize"
                      type="number"
                      value={settings.cacheSize}
                      onChange={(e) => updateSetting('cacheSize', parseInt(e.target.value))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
