import { useState, useRef, useEffect } from 'react'

const API_URL = 'http://localhost:8000'

export default function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState(null) // { type: 'success' | 'error', text }
  const [uploading, setUploading] = useState(false)
  const bottomRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage() {
    if (!input.trim() || loading) return

    const userMessage = { role: 'user', content: input }
    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          history: messages,
        }),
      })

      if (!res.ok) throw new Error(`Server error: ${res.status}`)

      const data = await res.json()
      setMessages([
        ...newMessages,
        { role: 'assistant', content: data.reply, sources: data.sources || [] },
      ])
    } catch (err) {
      setMessages([
        ...newMessages,
        { role: 'assistant', content: `Error: ${err.message}. Is the backend running on port 8000?` },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setUploadStatus(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.detail || `Server error: ${res.status}`)

      setUploadStatus({
        type: 'success',
        text: `${data.filename} indexed (${data.chunks_indexed} chunks)`,
      })
    } catch (err) {
      setUploadStatus({ type: 'error', text: err.message })
    } finally {
      setUploading(false)
      e.target.value = '' // allow re-uploading the same file
    }
  }

  return (
    <div className="flex flex-col h-screen bg-neutral-950 text-neutral-200">
      <header className="border-b border-neutral-800 px-6 py-4">
        <h1 className="text-lg font-semibold text-neutral-100">AI Knowledge Assistant</h1>
        <p className="text-xs text-neutral-500">Chat, with document-grounded answers</p>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 max-w-3xl w-full mx-auto">
        {messages.length === 0 && (
          <p className="text-neutral-600 text-center mt-20 text-sm">Ask a question, or upload a PDF to chat with it.</p>
        )}
        <div className="space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className="max-w-[80%]">
                <div
                  className={`px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-pink-600 text-white rounded-br-sm'
                      : 'bg-neutral-900 text-neutral-200 border border-neutral-800 rounded-bl-sm'
                  }`}
                >
                  {m.content}
                </div>
                {m.sources?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[...new Set(m.sources.map((s) => s.file_name))].map((name, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-500"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl rounded-bl-sm px-4 py-2 text-sm text-neutral-500">
                Thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </main>

      <footer className="border-t border-neutral-800 px-4 py-4">
        <div className="max-w-3xl mx-auto">
          {uploadStatus && (
            <div
              className={`text-xs mb-2 ${
                uploadStatus.type === 'error' ? 'text-pink-500' : 'text-neutral-500'
              }`}
            >
              {uploadStatus.text}
            </div>
          )}
          <div className="flex gap-2 items-end">
            <input
              type="file"
              accept="application/pdf"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Upload a PDF"
              className="shrink-0 h-9 w-9 flex items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900 text-neutral-400 hover:text-pink-500 hover:border-pink-600 disabled:opacity-50 transition-colors"
            >
              {uploading ? (
                <span className="text-xs">...</span>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0-12l-4 4m4-4l4 4M5 20h14" />
                </svg>
              )}
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="Type your question..."
              className="flex-1 resize-none rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2 text-sm text-neutral-200 placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-pink-600"
            />
            <button
              onClick={sendMessage}
              disabled={loading}
              className="bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white px-5 py-2 rounded-xl text-sm font-medium transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}