import { Sparkles, User } from 'lucide-react'

function MessageBubble({ message }) {
  const isUser = message.role === 'user'

  return (
    <div className={'message-row ' + (isUser ? 'user-row' : 'assistant-row')}>
      <div className={'message-avatar ' + (isUser ? 'user-avatar' : 'ai-avatar')}>
        {isUser ? <User size={17} /> : <Sparkles size={17} />}
      </div>
      <div className="message-content">
        <div className="message-author">{isUser ? 'You' : 'XION'}</div>
        <div className="message-text">{message.text}</div>
        {message.preview && <div className="preview-label">PREVIEW RESPONSE</div>}
      </div>
    </div>
  )
}

export default MessageBubble
