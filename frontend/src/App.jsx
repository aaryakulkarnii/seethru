import React, { useCallback, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RotateCcw, Scan, Loader2 } from 'lucide-react'

import UploadZone       from './components/UploadZone'
import ProcessingSteps  from './components/ProcessingSteps'
import ResultsDashboard from './components/ResultsDashboard'
import HistoryPanel     from './components/HistoryPanel'
import StatusBar        from './components/StatusBar'
import { useDetection } from './hooks/useDetection'

// ── Animated background particles ─────────────────────────────────────────────
const Particles = () => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden">
    {[...Array(20)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute rounded-full"
        style={{
          width:  Math.random() * 3 + 1,
          height: Math.random() * 3 + 1,
          left:   `${Math.random() * 100}%`,
          top:    `${Math.random() * 100}%`,
          background: ['#06b6d4', '#a855f7', '#ec4899'][i % 3],
          opacity: 0.4,
        }}
        animate={{
          y:       [0, -30, 0],
          opacity: [0.1, 0.5, 0.1],
        }}
        transition={{
          duration: Math.random() * 6 + 4,
          repeat:   Infinity,
          delay:    Math.random() * 4,
        }}
      />
    ))}
  </div>
)

// ── Processing overlay ─────────────────────────────────────────────────────────
function ProcessingOverlay({ status, progress, steps }) {
  const isActive = status === 'uploading' || status === 'processing'
  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="w-full space-y-6"
        >
          {/* Status bar */}
          <div className="glass-cyan rounded-xl px-6 py-4">
            <div className="flex items-center gap-3 mb-3">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <Loader2 size={18} className="text-neon-cyan" />
              </motion.div>
              <span className="font-display text-sm font-bold text-neon-cyan tracking-wider cursor-blink">
                {status === 'uploading' ? 'UPLOADING FILE' : 'ANALYSING CONTENT'}
              </span>
              <span className="ml-auto font-mono text-xs text-gray-500">{progress}%</span>
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full progress-cyber"
                animate={{ width: `${progress || 5}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          {/* Live step log */}
          {steps.length > 0 && (
            <ProcessingSteps steps={steps} status={status} />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── File preview strip ─────────────────────────────────────────────────────────
function FilePreview({ file, onClear }) {
  const isVideo = file.type.startsWith('video/')
  const sizeMB  = (file.size / 1e6).toFixed(1)
  const preview = !isVideo && URL.createObjectURL(file)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-4 glass rounded-xl px-5 py-4 mb-4"
    >
      {preview ? (
        <img src={preview} alt="preview" className="w-14 h-14 rounded object-cover border border-purple-800/30" />
      ) : (
        <div className="w-14 h-14 rounded flex items-center justify-center bg-purple-900/20 border border-purple-800/30">
          <span className="font-mono text-xs text-gray-500">VIDEO</span>
        </div>
      )}
      <div className="flex-1">
        <p className="font-body font-semibold text-gray-200 truncate">{file.name}</p>
        <p className="font-mono text-xs text-gray-500">
          {isVideo ? 'video' : 'image'} · {sizeMB} MB · {file.type}
        </p>
      </div>
      <button onClick={onClear} className="text-gray-600 hover:text-neon-red transition-colors p-2 rounded-lg hover:bg-red-900/10">
        <RotateCcw size={14} />
      </button>
    </motion.div>
  )
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const { status, progress, result, error, run, reset } = useDetection()
  const [file, setFile] = useState(null)

  // Synthetic steps for live display during processing
  const liveSteps = file?.type.startsWith('video/')
    ? [
        { step: 1, name: 'File Received',               details: { filename: file?.name } },
        { step: 2, name: 'Frame Extraction',             details: {} },
        { step: 3, name: 'Face Detection',               details: {} },
        { step: 4, name: 'ResNet50 Feature Extraction',  details: {} },
        { step: 5, name: 'BiLSTM Sequence Prediction',   details: {} },
      ]
    : [
        { step: 1, name: 'File Decoded',                 details: { filename: file?.name } },
        { step: 2, name: 'Face Detection',               details: {} },
        { step: 3, name: 'Preprocessing',                details: {} },
        { step: 4, name: 'CNN Prediction',               details: {} },
        { step: 5, name: 'Grad-CAM Explainability',      details: {} },
      ]

  const handleFile = useCallback((f) => {
    setFile(f)
  }, [])

  const handleRun = useCallback(() => {
    if (file) run(file)
  }, [file, run])

  const handleReset = useCallback(() => {
    reset()
    setFile(null)
  }, [reset])

  const isIdle       = status === 'idle'
  const isProcessing = status === 'uploading' || status === 'processing'
  const isDone       = status === 'done'
  const isError      = status === 'error'

  return (
    <div className="min-h-screen bg-gradient-main bg-grid dot-matrix relative">
      <Particles />

      {/* Scan line */}
      <div className="fixed top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent pointer-events-none z-50" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-8">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="flex items-start justify-between mb-2">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <motion.div
                  className="w-2 h-8 rounded-sm"
                  style={{ background: 'linear-gradient(180deg, #06b6d4, #a855f7)' }}
                  animate={{ scaleY: [1, 0.6, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <h1
                  className="font-display text-4xl font-black tracking-widest"
                  style={{
                    background:    'linear-gradient(135deg, #06b6d4 0%, #a855f7 50%, #ec4899 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  NEXUS
                </h1>
              </div>
              <p className="font-mono text-xs text-gray-500 ml-5 tracking-widest">
                // DEEPFAKE DETECTION SYSTEM v1.0
              </p>
            </div>

            {/* Status bar */}
            <div className="glass rounded-lg px-4 py-2">
              <StatusBar />
            </div>
          </div>

          {/* Subtitle */}
          <p className="font-body text-gray-400 ml-5 text-sm mt-3">
            Unified <span className="text-neon-cyan">image</span> &amp; <span className="text-neon-purple">video</span> analysis pipeline ·
            CNN · ResNet50 · BiLSTM · Grad-CAM
          </p>
        </motion.header>

        {/* ── Upload zone ─────────────────────────────────────────────────── */}
        <AnimatePresence>
          {isIdle && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mb-6"
            >
              <UploadZone onFile={handleFile} disabled={false} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── File selected — ready to scan ──────────────────────────────── */}
        <AnimatePresence>
          {file && isIdle && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 space-y-3"
            >
              <FilePreview file={file} onClear={handleReset} />
              <div className="flex justify-center">
                <motion.button
                  onClick={handleRun}
                  className="btn-cyber text-neon-cyan flex items-center gap-3 text-base"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <Scan size={18} />
                  INITIATE DEEP SCAN
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Processing ─────────────────────────────────────────────────── */}
        <ProcessingOverlay
          status={status}
          progress={progress}
          steps={liveSteps}
        />

        {/* ── Error ──────────────────────────────────────────────────────── */}
        <AnimatePresence>
          {isError && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="mb-6 rounded-xl p-6 text-center"
              style={{
                background: 'rgba(255,51,102,0.07)',
                border:     '1px solid rgba(255,51,102,0.3)',
                boxShadow:  '0 0 20px rgba(255,51,102,0.1)',
              }}
            >
              <p className="font-display text-neon-red text-lg font-bold mb-2">ANALYSIS FAILED</p>
              <p className="font-mono text-sm text-gray-400 mb-5">{error}</p>
              <button onClick={handleReset} className="btn-cyber text-neon-red">
                <RotateCcw size={14} className="inline mr-2" />
                TRY AGAIN
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Results ────────────────────────────────────────────────────── */}
        <AnimatePresence>
          {isDone && result && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ResultsDashboard result={result} status={status} />

              {/* Scan again button */}
              <motion.div
                className="flex justify-center mt-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
              >
                <button onClick={handleReset} className="btn-cyber text-gray-400 flex items-center gap-2">
                  <RotateCcw size={14} />
                  SCAN ANOTHER FILE
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── History (Supabase) ──────────────────────────────────────────── */}
        <div className="mt-12">
          <HistoryPanel />
        </div>

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-center font-mono text-xs text-gray-700 space-y-1"
        >
          <p>NEXUS DEEPFAKE DETECTOR · CNN + ResNet50/BiLSTM PIPELINE</p>
          <p className="text-gray-800">
            All processing is performed server-side. Files are not stored permanently.
          </p>
        </motion.footer>
      </div>
    </div>
  )
}
