import { useEffect, useRef, useState } from 'react'

import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react'

import RobotAvatar from '../components/RobotAvatar'

const API_URL = 'http' + '://' + '127.0.0.1:8000'

function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)

  function writeString(offset, value) {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, samples.length * 2, true)

  let offset = 44

  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]))
    const value = sample < 0 ? sample * 32768 : sample * 32767
    view.setInt16(offset, value, true)
    offset += 2
  }

  return new Blob([buffer], { type: 'audio/wav' })
}

function Dashboard() {
  const [status, setStatus] = useState('idle')
  const [sessionId, setSessionId] = useState(null)

  const [lastResponse, setLastResponse] = useState(
    'Click Start and talk to me.'
  )

  const [error, setError] = useState('')

  const listeningRef = useRef(false)
  const busyRef = useRef(false)
  const sessionRef = useRef(null)
  const mountedRef = useRef(true)

  const streamRef = useRef(null)
  const audioContextRef = useRef(null)
  const sourceRef = useRef(null)
  const processorRef = useRef(null)
  const muteRef = useRef(null)

  const audioBuffersRef = useRef([])
  const speechStartedRef = useRef(false)
  const silenceFramesRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      listeningRef.current = false
      busyRef.current = false

      stopMicrophone()
      window.speechSynthesis?.cancel()
    }
  }, [])

  function stopMicrophone() {
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null
      processorRef.current.disconnect()
      processorRef.current = null
    }

    sourceRef.current?.disconnect()
    sourceRef.current = null

    muteRef.current?.disconnect()
    muteRef.current = null

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    if (audioContextRef.current) {
      const context = audioContextRef.current
      audioContextRef.current = null

      if (context.state !== 'closed') {
        context.close().catch(console.error)
      }
    }

    audioBuffersRef.current = []
    speechStartedRef.current = false
    silenceFramesRef.current = 0
  }

  function stopVoiceMode() {
    listeningRef.current = false
    busyRef.current = false

    stopMicrophone()
    window.speechSynthesis?.cancel()

    if (mountedRef.current) {
      setStatus('idle')
      setError('')
      setLastResponse('Voice mode is off. Click Start to talk again.')
    }
  }

  function startListening() {
    if (!listeningRef.current || busyRef.current) return

    audioBuffersRef.current = []
    speechStartedRef.current = false
    silenceFramesRef.current = 0

    if (mountedRef.current) {
      setStatus('listening')
      setError('')
    }
  }

  function finishRecording() {
    if (
      !listeningRef.current ||
      busyRef.current ||
      !speechStartedRef.current
    ) {
      return
    }

    busyRef.current = true

    const buffers = audioBuffersRef.current
    const sampleRate = audioContextRef.current?.sampleRate || 16000

    audioBuffersRef.current = []
    speechStartedRef.current = false
    silenceFramesRef.current = 0

    const totalLength = buffers.reduce(
      (total, buffer) => total + buffer.length,
      0
    )

    if (totalLength < sampleRate * 0.25) {
      busyRef.current = false
      startListening()
      return
    }

    const samples = new Float32Array(totalLength)
    let offset = 0

    for (const buffer of buffers) {
      samples.set(buffer, offset)
      offset += buffer.length
    }

    if (mountedRef.current) {
      setStatus('thinking')
      setLastResponse('Processing your voice command...')
    }

    const wavBlob = encodeWav(samples, sampleRate)
    transcribeRecording(wavBlob)
  }

  async function transcribeRecording(wavBlob) {
    try {
      const formData = new FormData()

      formData.append('request', wavBlob, 'recording.wav')

      const response = await fetch(`${API_URL}/api/transcribe`, {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Audio transcription failed.')
      }

      const transcript = (data.transcript || '').trim()

      if (!transcript) {
        busyRef.current = false

        if (listeningRef.current) {
          startListening()
        }

        return
      }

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

        if (mountedRef.current) {
          setStatus('speaking')
          setLastResponse('Stopping voice mode.')
        }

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

      processVoiceMessage(transcript)

    } catch (err) {
      console.error('XION transcription error:', err)

      if (mountedRef.current) {
        setError(err.message || 'Unable to transcribe your voice.')
        setLastResponse('I could not process that recording.')
      }

      speakResponse(
        'I am having trouble understanding your voice. Please try again.'
      )
    }
  }

  function setupAudioProcessing(stream, audioContext) {
    const source = audioContext.createMediaStreamSource(stream)

    const processor = audioContext.createScriptProcessor(
      4096,
      1,
      1
    )

    const mute = audioContext.createGain()
    mute.gain.value = 0

    processor.onaudioprocess = (event) => {
      if (!listeningRef.current || busyRef.current) return

      const input = event.inputBuffer.getChannelData(0)
      const frame = new Float32Array(input)

      let sum = 0

      for (let i = 0; i < input.length; i++) {
        sum += input[i] * input[i]
      }

      const rms = Math.sqrt(sum / input.length)
      const speechThreshold = 0.015

      if (rms > speechThreshold) {
        speechStartedRef.current = true
        silenceFramesRef.current = 0
      } else if (speechStartedRef.current) {
        silenceFramesRef.current += input.length
      }

      if (speechStartedRef.current) {
        audioBuffersRef.current.push(frame)
      }

      const silenceLimit = audioContext.sampleRate * 1.1
      const recordingLimit = audioContext.sampleRate * 15

      const recordedLength = audioBuffersRef.current.reduce(
        (total, item) => total + item.length,
        0
      )

      if (
        speechStartedRef.current &&
        (
          silenceFramesRef.current >= silenceLimit ||
          recordedLength >= recordingLimit
        )
      ) {
        finishRecording()
      }
    }

    source.connect(processor)
    processor.connect(mute)
    mute.connect(audioContext.destination)

    sourceRef.current = source
    processorRef.current = processor
    muteRef.current = mute
  }

  async function toggleVoiceMode() {
    if (listeningRef.current) {
      stopVoiceMode()
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        'Microphone capture is unavailable. Check the desktop app permissions.'
      )
      setStatus('error')
      return
    }

    window.speechSynthesis?.cancel()

    sessionRef.current = null
    setSessionId(null)
    setError('')
    setLastResponse('Requesting microphone access...')

    busyRef.current = false
    listeningRef.current = true

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      })

      if (!listeningRef.current || !mountedRef.current) {
        stream.getTracks().forEach(track => track.stop())
        return
      }

      streamRef.current = stream

      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext

      if (!AudioContextClass) {
        throw new Error('Web Audio is not supported by this desktop runtime.')
      }

      const audioContext = new AudioContextClass()
      audioContextRef.current = audioContext

      await audioContext.resume()

      if (!listeningRef.current || !mountedRef.current) {
        stopMicrophone()
        return
      }

      setupAudioProcessing(stream, audioContext)

      if (mountedRef.current) {
        setLastResponse('Listening... Speak naturally.')
      }

      startListening()

    } catch (err) {
      console.error('XION microphone error:', err)

      listeningRef.current = false
      busyRef.current = false

      stopMicrophone()

      if (mountedRef.current) {
        setStatus('error')

        if (
          err.name === 'NotAllowedError' ||
          err.name === 'PermissionDeniedError'
        ) {
          setError(
            'Microphone permission denied. Allow XION microphone access in macOS System Settings.'
          )
        } else if (err.name === 'NotFoundError') {
          setError('No microphone was found on this device.')
        } else {
          setError(err.message || 'Could not initialize the microphone.')
        }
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

      speakResponse(
        'I am having trouble connecting to my assistant backend.'
      )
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
