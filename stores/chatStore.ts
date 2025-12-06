import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  metadata?: {
    model?: string
    tokens?: number
    processingTime?: number
  }
}

interface ChatState {
  messages: ChatMessage[]
  currentConversation: string | null
  conversations: Array<{
    id: string
    title: string
    messages: ChatMessage[]
    createdAt: Date
    updatedAt: Date
  }>

  // Actions
  addMessage: (message: ChatMessage) => void
  clearMessages: () => void
  setCurrentConversation: (id: string | null) => void
  createConversation: (title?: string) => string
  deleteConversation: (id: string) => void
  loadConversation: (id: string) => void
  saveConversation: (id: string, title: string) => void
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      messages: [],
      currentConversation: null,
      conversations: [],

      addMessage: (message: ChatMessage) => {
        set((state) => {
          const newMessages = [...state.messages, message]

          // Update current conversation if it exists
          if (state.currentConversation) {
            const updatedConversations = state.conversations.map(conv =>
              conv.id === state.currentConversation
                ? {
                    ...conv,
                    messages: newMessages,
                    updatedAt: new Date(),
                    title: conv.title || generateTitleFromMessages(newMessages)
                  }
                : conv
            )
            return {
              messages: newMessages,
              conversations: updatedConversations,
            }
          }

          return { messages: newMessages }
        })
      },

      clearMessages: () => {
        set({ messages: [] })
      },

      setCurrentConversation: (id: string | null) => {
        set({ currentConversation: id })
      },

      createConversation: (title?: string) => {
        const id = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        const now = new Date()

        set((state) => ({
          conversations: [
            ...state.conversations,
            {
              id,
              title: title || 'New Conversation',
              messages: [],
              createdAt: now,
              updatedAt: now,
            },
          ],
          currentConversation: id,
          messages: [],
        }))

        return id
      },

      deleteConversation: (id: string) => {
        set((state) => {
          const newConversations = state.conversations.filter(conv => conv.id !== id)
          const newCurrentConversation = state.currentConversation === id
            ? (newConversations.length > 0 ? newConversations[0].id : null)
            : state.currentConversation

          return {
            conversations: newConversations,
            currentConversation: newCurrentConversation,
            messages: newCurrentConversation
              ? state.conversations.find(c => c.id === newCurrentConversation)?.messages || []
              : [],
          }
        })
      },

      loadConversation: (id: string) => {
        const conversation = get().conversations.find(conv => conv.id === id)
        if (conversation) {
          set({
            currentConversation: id,
            messages: conversation.messages,
          })
        }
      },

      saveConversation: (id: string, title: string) => {
        set((state) => ({
          conversations: state.conversations.map(conv =>
            conv.id === id
              ? { ...conv, title, updatedAt: new Date() }
              : conv
          ),
        }))
      },
    }),
    {
      name: 'chat-store',
      partialize: (state) => ({
        conversations: state.conversations,
        currentConversation: state.currentConversation,
      }),
    }
  )
)

function generateTitleFromMessages(messages: ChatMessage[]): string {
  const firstUserMessage = messages.find(m => m.role === 'user')
  if (firstUserMessage) {
    // Take first 50 characters of the first user message
    return firstUserMessage.content.slice(0, 50) +
           (firstUserMessage.content.length > 50 ? '...' : '')
  }
  return 'Conversation'
}
