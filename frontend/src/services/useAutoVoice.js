// useAutoVoice.js — Auto mic: khud on, silence pe khud submit
import { useRef, useCallback, useState } from 'react'

const SILENCE_MS = 2500 // 2.5 sec khamoshi = jawab complete

export default function useAutoVoice({ onSilenceSubmit }) {
  const [recording, setRecording] = useState(false)
  const recognitionRef = useRef(null)
  const silenceTimer   = useRef(null)
  const finalText      = useRef('')

  const stopVoice = useCallback(() => {
    clearTimeout(silenceTimer.current)
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setRecording(false)
  }, [])

  const startVoice = useCallback((onTextUpdate) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { alert('Please use Chrome browser — voice recognition not supported'); return }

    finalText.current = ''
    const r = new SR()
    r.lang = 'en-US'
    r.continuous = true
    r.interimResults = true
    r.maxAlternatives = 1

    r.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) finalText.current += t + ' '
        else interim = t
      }
      const full = (finalText.current + interim).trim()
      onTextUpdate?.(full)

      // Silence detect: agar final text hai aur ruk gaya
      clearTimeout(silenceTimer.current)
      if (finalText.current.trim()) {
        silenceTimer.current = setTimeout(() => {
          const text = finalText.current.trim()
          stopVoice()
          onSilenceSubmit?.(text)
        }, SILENCE_MS)
      }
    }

    r.onerror = (e) => {
      if (e.error !== 'no-speech') setRecording(false)
    }

    r.onend = () => {
      // Continuous fix: restart agar abhi bhi recording mode mein hai
      if (recognitionRef.current === r) {
        try { r.start() } catch {}
      }
    }

    r.start()
    recognitionRef.current = r
    setRecording(true)
  }, [onSilenceSubmit, stopVoice])

  // TTS khatam hone ka estimate (130 wpm avg)
  const estimateTTSDuration = (text) => {
    const words = text.trim().split(/\s+/).length
    return Math.max(1500, (words / 130) * 60000 + 500)
  }

  return { recording, startVoice, stopVoice, estimateTTSDuration, silenceMs: SILENCE_MS }
}
