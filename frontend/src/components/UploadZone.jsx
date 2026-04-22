import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Film, Image, Zap, AlertCircle } from 'lucide-react'

const MAX_IMAGE_MB = 10
const MAX_VIDEO_MB = 100

export default function UploadZone({ onFile, disabled }) {
  const [dragError, setDragError] = useState(null)

  const onDrop = useCallback((accepted, rejected) => {
    setDragError(null)
    if (rejected.length > 0) {
      setDragError(rejected[0].errors[0]?.message || 'Unsupported file')
      return
    }
    if (accepted.length > 0) onFile(accepted[0])
  }, [onFile])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    disabled,
    accept: {
      'image/jpeg': [], 'image/png': [], 'image/webp': [], 'image/bmp': [],
      'video/mp4': [], 'video/avi': [], 'video/quicktime': [], 'video/webm': [],
      'video/x-matroska': [],
    },
    maxFiles: 1,
    maxSize: MAX_VIDEO_MB * 1_000_000,
  })

  const borderColor = isDragReject
    ? 'rgba(255,51,102,0.8)'
    : isDragActive
    ? 'rgba(6,182,212,0.8)'
    : 'rgba(168,85,247,0.35)'

  const glowColor = isDragReject
    ? 'rgba(255,51,102,0.3)'
    : isDragActive
    ? 'rgba(6,182,212,0.3)'
    : 'rgba(168,85,247,0.1)'

  return (
    <div className="w-full max-w-2xl mx-auto">
      <motion.div
        {...getRootProps()}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative cursor-pointer rounded-2xl overflow-hidden"
        style={{
          border: `2px dashed ${borderColor}`,
          boxShadow: `0 0 40px ${glowColor}, inset 0 0 40px rgba(0,0,0,0.3)`,
          background: isDragActive
            ? 'rgba(6,182,212,0.05)'
            : 'rgba(10,10,31,0.7)',
          transition: 'all 0.3s ease',
        }}
        whileHover={{ scale: disabled ? 1 : 1.01 }}
        whileTap={disabled ? {} : { scale: 0.99 }}
      >
        <input {...getInputProps()} />

        {/* Animated corner brackets */}
        {['tl','tr','bl','br'].map(corner => (
          <motion.div
            key={corner}
            className="absolute w-5 h-5"
            style={{
              top:    corner.startsWith('t') ? 12 : 'auto',
              bottom: corner.startsWith('b') ? 12 : 'auto',
              left:   corner.endsWith('l')   ? 12 : 'auto',
              right:  corner.endsWith('r')   ? 12 : 'auto',
              borderTop:    corner.startsWith('t') ? '2px solid #06b6d4' : 'none',
              borderBottom: corner.startsWith('b') ? '2px solid #06b6d4' : 'none',
              borderLeft:   corner.endsWith('l')   ? '2px solid #06b6d4' : 'none',
              borderRight:  corner.endsWith('r')   ? '2px solid #06b6d4' : 'none',
            }}
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2, repeat: Infinity, delay: corner === 'tl' ? 0 : corner === 'tr' ? 0.5 : corner === 'bl' ? 1 : 1.5 }}
          />
        ))}

        <div className="flex flex-col items-center justify-center py-16 px-8 text-center gap-6">
          {/* Icon cluster */}
          <AnimatePresence mode="wait">
            {isDragActive ? (
              <motion.div
                key="active"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="relative"
              >
                <Zap size={56} className="text-neon-cyan" />
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.3), transparent)' }}
                  animate={{ scale: [1, 1.5, 1], opacity: [0.8, 0, 0.8] }}
                  transition={{ duration: 1, repeat: Infinity }}
                />
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="flex gap-4 items-center"
              >
                <Image size={40} className="text-cyber-purple opacity-70" />
                <Upload size={48} className="text-neon-cyan" />
                <Film size={40} className="text-cyber-pink opacity-70" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Text */}
          <div>
            <p className="font-display text-lg font-bold text-neon-cyan tracking-wider mb-2">
              {isDragActive ? 'RELEASE TO ANALYSE' : 'DROP FILE TO SCAN'}
            </p>
            <p className="font-body text-gray-400 text-sm leading-relaxed">
              Drag & drop an <span className="text-cyber-violet">image</span> or <span className="text-cyber-pink">video</span> — or click to browse
            </p>
            <p className="font-mono text-xs text-gray-600 mt-2">
              JPG · PNG · WEBP · MP4 · MOV · AVI · MKV · WEBM
            </p>
          </div>

          {/* Size limits */}
          <div className="flex gap-6 text-xs font-mono">
            <span className="flex items-center gap-1 text-gray-500">
              <Image size={12} /> max {MAX_IMAGE_MB} MB
            </span>
            <span className="flex items-center gap-1 text-gray-500">
              <Film size={12} /> max {MAX_VIDEO_MB} MB
            </span>
          </div>

          {/* Click button */}
          {!isDragActive && (
            <motion.button
              type="button"
              className="btn-cyber text-cyber-cyan"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              disabled={disabled}
            >
              Browse Files
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* Error message */}
      <AnimatePresence>
        {dragError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 flex items-center gap-2 text-cyber-red font-mono text-sm px-4 py-2 rounded-lg"
            style={{ background: 'rgba(255,51,102,0.1)', border: '1px solid rgba(255,51,102,0.3)' }}
          >
            <AlertCircle size={14} />
            {dragError}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
