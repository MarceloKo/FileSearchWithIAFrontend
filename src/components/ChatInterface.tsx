import React, { useState, useRef, useEffect } from 'react'
import { Send, FileText, Loader2, Bot, User } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { cn } from '../lib/utils'

interface ChatInterfaceProps {
  className?: string
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{
    filename: string
    fileUrl: string
    relevance: number
    excerpt: string
  }>
}

export function ChatInterface({ className }: ChatInterfaceProps) {
  const [pathFilter, setPathFilter] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    const assistantMessageId = (Date.now() + 1).toString()
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      sources: undefined,
    }
    setMessages((prev) => [...prev, assistantMessage])

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: input,
          pathFileExternal: pathFilter || undefined,
          stream: true,
          useHybridSearch: true,
          alpha: 0.5
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to get response')
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('No response body')
      }

      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()

        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))

              if (data.type === 'chunk') {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, content: msg.content + data.content }
                      : msg
                  )
                )
              } else if (data.type === 'done' && data.sources) {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, sources: data.sources }
                      : msg
                  )
                )
              } else if (data.type === 'error') {
                throw new Error(data.error)
              }
            } catch (parseError) {
              console.error('Error parsing SSE data:', parseError)
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error)
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? { ...msg, content: 'Desculpe, ocorreu um erro ao processar sua mensagem.' }
            : msg
        )
      )
    } finally {
      setIsLoading(false)
    }
  }

  const renderMessage = (message: Message) => {
    const isUser = message.role === 'user'

    return (
      <div
        key={message.id}
        className={cn(
          "flex gap-3 p-4 rounded-lg",
          isUser ? "bg-blue-50" : "bg-gray-50"
        )}
      >
        <div className="flex-shrink-0">
          {isUser ? (
            <User className="h-6 w-6 text-blue-600" />
          ) : (
            <Bot className="h-6 w-6 text-gray-600" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <p className="text-sm font-medium">
            {isUser ? 'Você' : 'Assistente'}
          </p>
          <div className="text-sm text-gray-700 whitespace-pre-wrap">
            {message.content}
          </div>
          {!isUser && message.sources && message.sources.length > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-medium text-gray-500">Fontes:</p>
              {message.sources.map((source, idx) => (
                <div key={idx} className="bg-white p-2 rounded border border-gray-200">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="h-3 w-3 text-gray-400" />
                    <span className="text-xs font-medium">{source.filename}</span>
                    <span className="text-xs text-gray-500">
                      (Relevância: {(source.relevance * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 line-clamp-2">
                    {source.excerpt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <Card className={cn("w-full h-[600px] flex flex-col", className)}>
      <CardHeader className="border-b">
        <CardTitle>Chat com IA</CardTitle>
        <div className="mt-3">
          <Label htmlFor="path-filter" className="text-sm">
            Filtrar por caminho (opcional)
          </Label>
          <Input
            id="path-filter"
            type="text"
            placeholder="/docs/exemplo"
            value={pathFilter}
            onChange={(e) => setPathFilter(e.target.value)}
            className="mt-1"
          />
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0 flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <Bot className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">Faça uma pergunta sobre seus documentos</p>
              </div>
            </div>
          ) : (
            <>
              {messages.map(renderMessage)}
              {isLoading && (
                <div className="flex gap-3 p-4 rounded-lg bg-gray-50">
                  <Bot className="h-6 w-6 text-gray-600" />
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm text-gray-500">Pensando...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <form onSubmit={handleSubmit} className="border-t p-4">
          <div className="flex gap-2">
            <Input
              type="text"
              placeholder="Digite sua pergunta..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" disabled={isLoading || !input.trim()}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}