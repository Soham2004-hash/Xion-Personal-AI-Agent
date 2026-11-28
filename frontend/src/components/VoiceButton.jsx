import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff } from 'lucide-react'

function VoiceButton({ onTranscript, disabled = false }) {
  const [isListening, setIsListening] = useState(false)
  const [error, setError] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
        recognitionRef.current = null
      }
    }
  }, [])

  function toggleListening() {
    if (disabled) return

    if (isListening) {
      recognitionRef.current?.stop()
      return
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setError('Speech recognition is not supported. Please use Chrome.')
      return
    }

    setError('')

    try {
      const recognition = new SpeechRecognition()

      recognition.lang = 'en-IN'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        setIsListening(true)
      }

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.trim()

        if (transcript) {
          onTranscript(transcript)
        }
      }

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setError('Microphone permission denied. Allow microphone access.')
        } else if (event.error === 'no-speech') {
          setError('No speech detected. Please try again.')
        } else {
          setError(`Voice recognition error: ${event.error}`)
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (err) {
      setIsListening(false)
      setError(err.message || 'Could not start microphone.')
      recognitionRef.current = null
    }
  }

  return (
    <div className="voice-control">
      <button
        type="button"
        className={`voice-button ${isListening ? 'listening' : ''}`}
        onClick={toggleListening}
        disabled={disabled}
        title={isListening ? 'Stop listening' : 'Speak to XION'}
        aria-label={isListening ? 'Stop listening' : 'Start voice input'}
      >
        {isListening ? <MicOff size={19} /> : <Mic size={19} />}
      </button>

      {error && (
        <span className="voice-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

export default VoiceButton
