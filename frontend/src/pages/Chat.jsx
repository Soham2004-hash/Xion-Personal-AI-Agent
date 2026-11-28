import { useState } from 'react'

import {
  Sparkles,
  MessageSquare,
  Plus,
  PanelRightClose,
  Loader2
} from 'lucide-react'

import MessageBubble from '../components/MessageBubble'
import ChatInput from '../components/ChatInput'
import RobotAvatar from '../components/RobotAvatar'

const API_URL = 'http' + '://' + '127.0.0.1:8000'

function Chat() {
  const [messages, setMessages] = useState([])
  const [sessionId, setSessionId] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [error, setError] = useState('')

  async function sendMessage(text) {
    if (isLoading || !text.trim()) return

    setError('')

    setMessages(previous => [
      ...previous,
      { role: 'user', text }
    ])

    setIsLoading(true)

    try {
      const payload = {
        message: text
      }

      if (sessionId !== null) {
        payload.session_id = sessionId
      }

      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail || 'XION could not process your request.'
        )
      }

      setSessionId(data.session_id)

      setMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          text: data.response,
          intent: data.intent
        }
      ])

    } catch (err) {
      console.error('XION API error:', err)

      setError(err.message || 'Unable to connect to XION.')

      setMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          text: 'I could not process that message. Please check that the XION backend is running and try again.',
          error: true
        }
      ])

    } finally {
      setIsLoading(false)
    }
  }

  function newChat() {
    if (isLoading) return

    setMessages([])
    setSessionId(null)
    setError('')
  }

  return (
    <section className="chat-page">

      <header className="chat-header">
        <div>
          <div className="eyebrow">YOUR AI WORKSPACE</div>
          <h2>Chat with XION</h2>
          <p>Your personal space to think, plan and get things done.</p>
        </div>

        <button
          className="new-chat-button"
          onClick={newChat}
          disabled={isLoading}
        >
          <Plus size={16} /> New chat
        </button>
      </header>

      <div className="chat-workspace">

        <main className="chat-main">

          <div className="chat-mode-banner">
            <div className="chat-mode-icon">
              {isLoading
                ? <Loader2 size={17} className="spin-icon" />
                : <Sparkles size={17} />
              }
            </div>

            <div>
              <strong>{isLoading ? 'XION is thinking...' : 'XION is connected'}</strong>
              <span>
                {isLoading
                  ? 'Processing your message...'
                  : 'Connected to your local XION assistant backend.'
                }
              </span>
            </div>
          </div>

          <div className="chat-messages">

            {messages.length === 0 ? (

              <div className="chat-empty">

                <RobotAvatar
                  status={isSpeaking ? 'speaking' : 'idle'}
                  size="large"
                />

                <h3>What can I help you with?</h3>

                <p>
                  Start a conversation with your personal XION assistant.
                </p>

                <button
                  className="robot-preview-button"
                  onClick={() => setIsSpeaking(current => !current)}
                >
                  <Sparkles size={15} />
                  {isSpeaking
                    ? 'Stop animation'
                    : 'Preview speaking animation'
                  }
                </button>

                <div className="suggestion-list">

                  <button
                    onClick={() => sendMessage('Help me plan my day')}
                    disabled={isLoading}
                  >
                    <MessageSquare size={15} />
                    Help me plan my day
                  </button>

                  <button
                    onClick={() => sendMessage('Show my tasks')}
                    disabled={isLoading}
                  >
                    <PanelRightClose size={15} />
                    Show my tasks
                  </button>

                </div>

              </div>

            ) : (

              <div className="message-list">

                {messages.map((message, index) => (
                  <MessageBubble
                    key={index}
                    message={message}
                  />
                ))}

                {isLoading && (
                  <div className="message-row assistant-row">
                    <div className="message-avatar ai-avatar">
                      <Sparkles size={17} />
                    </div>

                    <div className="message-content">
                      <div className="message-author">XION</div>
                      <div className="message-text">
                        <Loader2 size={16} className="spin-icon" />
                        {' '}Thinking...
                      </div>
                    </div>
                  </div>
                )}

              </div>

            )}

          </div>

          {error && (
            <p className="input-disclaimer" role="alert">
              Connection error: {error}
            </p>
          )}

          <ChatInput
            onSend={sendMessage}
            disabled={isLoading}
          />

        </main>

      </div>

    </section>
  )
}

export default Chat
