import { useState } from 'react'
import { ArrowUp, Paperclip } from 'lucide-react'
import VoiceButton from './VoiceButton'

function ChatInput({ onSend, disabled = false }) {
  const [value, setValue] = useState('')

  function submit(event) {
    event.preventDefault()

    const text = value.trim()

    if (!text || disabled) return

    onSend(text)
    setValue('')
  }

  function handleTranscript(transcript) {
    if (disabled) return

    setValue(transcript)
  }

  return (
    <form className="chat-input-area" onSubmit={submit}>
      <div className="chat-input-box">
        <textarea
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              submit(event)
            }
          }}
          placeholder="Message XION..."
          rows={1}
        />

        <div className="chat-input-actions">
          <button
            type="button"
            className="attach-button"
            title="Attachments coming later"
            disabled={disabled}
          >
            <Paperclip size={18} />
          </button>

          <VoiceButton
            onTranscript={handleTranscript}
            disabled={disabled}
          />

          <button
            type="submit"
            className="send-button"
            disabled={!value.trim() || disabled}
            title="Send message"
          >
            <ArrowUp size={19} />
          </button>
        </div>
      </div>

      <p className="input-disclaimer">
        XION connected · Local assistant backend
      </p>
    </form>
  )
}

export default ChatInput
