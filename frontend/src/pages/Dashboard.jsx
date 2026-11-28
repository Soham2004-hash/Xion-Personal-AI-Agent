import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react'
import RobotAvatar from '../components/RobotAvatar'

const API_URL = 'http' + '://' + '127.0.0.1:8000'

function Dashboard() {
  const [status, setStatus] = useState('idle')
  const [sessionId, setSessionId] = useState(null)
  const [lastResponse, setLastResponse] = useState(
    'Click Start and talk to me.'
  )
  const [error, setError] = useState('')

  const recognitionRef = useRef(null)
  const listeningRef = useRef(false)
  const busyRef = useRef(false)
  const sessionRef = useRef(null)
  const restartTimerRef = useRef(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      listeningRef.current = false
      busyRef.current = false

      clearTimeout(restartTimerRef.current)

      if (recognitionRef.current) {
        recognitionRef.current.onend = null
        recognitionRef.current.abort()
        recognitionRef.current = null
      }

      window.speechSynthesis?.cancel()
    }
  }, [])

  function stopRecognition() {
    clearTimeout(restartTimerRef.current)

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Recognition may already have stopped.
      }
    }
  }

  function stopVoiceMode() {
    listeningRef.current = false
    busyRef.current = false

    stopRecognition()
    window.speechSynthesis?.cancel()

    if (mountedRef.current) {
      setStatus('idle')
      setError('')
      setLastResponse('Voice mode is off. Click Start to talk again.')
    }
  }

  function startListening() {
    if (!listeningRef.current || busyRef.current) return

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setError('Speech recognition is unavailable. Please use Chrome.')
      setStatus('error')
      listeningRef.current = false
      return
    }

    try {
      const recognition = new SpeechRecognition()

      recognition.lang = 'en-IN'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        if (mountedRef.current) {
          setStatus('listening')
          setError('')
        }
      }

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.trim()

        if (!transcript || busyRef.current) return

        const command = transcript
          .toLowerCase()
          .replace(/[.!?,]/g, '')
          .trim()

        const stopCommands = [
          'stop',
          'stop listening',
          'xion stop',
          'xion stop listening',
          'stop voice',
          'stop voice mode',
          'xion stop voice mode',
          'go to sleep',
          'xion go to sleep',
          'sleep xion',
          'turn off listening',
          'turn off voice',
          'turn off voice mode',
          'disable voice mode',
          'switch off voice mode'
        ]

        if (stopCommands.includes(command)) {
          listeningRef.current = false
          busyRef.current = true

          setStatus('speaking')
          setLastResponse('Stopping voice mode.')

          const utterance = new SpeechSynthesisUtterance(
            'Okay. I am stopping voice mode.'
          )

          utterance.lang = 'en-IN'
          utterance.onend = stopVoiceMode
          utterance.onerror = stopVoiceMode

          window.speechSynthesis.cancel()
          window.speechSynthesis.speak(utterance)
          return
        }

        busyRef.current = true
        stopRecognition()
        processVoiceMessage(transcript)
      }

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          listeningRef.current = false

          if (mountedRef.current) {
            setStatus('error')
            setError('Microphone access denied. Allow microphone access in Chrome.')
          }
        }
      }

      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null
        }

        if (
          listeningRef.current &&
          !busyRef.current &&
          mountedRef.current
        ) {
          restartTimerRef.current = setTimeout(() => {
            startListening()
          }, 500)
        }
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (err) {
      if (mountedRef.current) {
        setError(err.message || 'Could not start microphone.')
        setStatus('error')
      }
    }
  }

  async function processVoiceMessage(message) {
    if (mountedRef.current) {
      setStatus('thinking')
      setLastResponse(`You said: "${message}"`)
      setError('')
    }

    try {
      const payload = { message }

      if (sessionRef.current !== null) {
        payload.session_id = sessionRef.current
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
        throw new Error(data.detail || 'XION could not process your request.')
      }

      sessionRef.current = data.session_id

      if (mountedRef.current) {
        setSessionId(data.session_id)
        setLastResponse(data.response)
      }

      speakResponse(data.response)
    } catch (err) {
      console.error('XION voice error:', err)

      const message =
        err.message || 'Unable to connect to the XION backend.'

      if (mountedRef.current) {
        setError(message)
        setLastResponse(message)
      }

      speakResponse('I am having trouble connecting to my assistant backend.')
    }
  }

  function speakResponse(text) {
    if (!('speechSynthesis' in window)) {
      busyRef.current = false

      if (listeningRef.current) {
        startListening()
      }

      return
    }

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-IN'
    utterance.rate = 1
    utterance.pitch = 1

    utterance.onstart = () => {
      if (mountedRef.current) {
        setStatus('speaking')
      }
    }

    utterance.onend = () => {
      busyRef.current = false

      if (listeningRef.current && mountedRef.current) {
        startListening()
      } else if (mountedRef.current) {
        setStatus('idle')
      }
    }

    utterance.onerror = () => {
      busyRef.current = false

      if (listeningRef.current && mountedRef.current) {
        startListening()
      } else if (mountedRef.current) {
        setStatus('idle')
      }
    }

    window.speechSynthesis.speak(utterance)
  }

  function toggleVoiceMode() {
    if (listeningRef.current) {
      stopVoiceMode()
      return
    }

    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
      setError('Please use Google Chrome for voice recognition.')
      setStatus('error')
      return
    }

    window.speechSynthesis?.cancel()

    sessionRef.current = null
    setSessionId(null)
    setError('')
    setLastResponse('Listening...')

    busyRef.current = false
    listeningRef.current = true

    startListening()
  }

  const isSpeaking = status === 'speaking'

  const statusText = {
    idle: 'VOICE MODE OFF',
    listening: 'LISTENING TO YOU',
    thinking: 'XION IS THINKING',
    speaking: 'XION IS SPEAKING',
    error: 'VOICE SYSTEM ERROR'
  }[status]

  return (
    <section className="xion-home voice-dashboard">
      <div className="xion-animation-background">
        <video
          className="xion-animation-video"
          src="/animation.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
      </div>

      <div className="xion-animation-overlay" />

      <div className="voice-dashboard-content">
        <div className="voice-robot">
          <RobotAvatar
            status={status}
            size="large"
          />
        </div>

        <div className={`voice-status status-${status}`}>
          <span className="xion-live-dot" />
          {statusText}
        </div>

        <h1>I'm XION.</h1>

        <p className="voice-response" aria-live="polite">
          {status === 'thinking'
            ? 'Let me think about that...'
            : lastResponse}
        </p>

        {error && (
          <p className="voice-error-message" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          className={`voice-main-button ${listeningRef.current ? 'active' : ''}`}
          onClick={toggleVoiceMode}
        >
          {listeningRef.current ? (
            <>
              <MicOff size={20} />
              Stop voice mode
            </>
          ) : (
            <>
              <Mic size={20} />
              Start talking to XION
            </>
          )}
        </button>

        <div className="voice-hint">
          {status === 'listening' && (
            <>
              <Volume2 size={14} />
              Speak naturally. I'll listen and respond.
            </>
          )}

          {status === 'thinking' && (
            <>
              <Loader2 size={14} className="spin-icon" />
              Processing your request
            </>
          )}

          {status === 'speaking' && (
            <>
              <Volume2 size={14} />
              Please wait for my response.
            </>
          )}

          {status === 'idle' && (
            <>Say "XION, stop listening" to turn voice mode off.</>
          )}
        </div>
      </div>
    </section>
  )
}

export default Dashboard
