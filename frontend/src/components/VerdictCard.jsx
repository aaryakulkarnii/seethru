import React from 'react'
import { motion } from 'framer-motion'
import { ShieldCheck, ShieldX, Clock, Layers } from 'lucide-react'

export default function VerdictCard({ result }) {
  const isFake = result.label === 'FAKE'
  const pct    = Math.round(result.confidence * 100)

  const color  = isFake ? '#ff3366' : '#00ff88'
  const color2 = isFake ? '#a855f7' : '#06b6d4'
  const Icon   = isFake ? ShieldX : ShieldCheck

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="relative rounded-2xl overflow-hidden p-8 text-center"
      style={{
        background: `radial-gradient(ellipse at center, ${color}11 0%, rgba(10,10,31,0.95) 70%)`,
        border: `2px solid ${color}55`,
        boxShadow: `0 0 40px ${color}33, 0 0 80px ${color}11`,
      }}
    >
      {/* Animated ring */}
      <motion.div
        className="absolute inset-0 rounded-2xl"
        style={{ border: `1px solid ${color}33` }}
        animate={{ opacity: [0.3, 0.8, 0.3] }}
        transition={{ duration: 2, repeat: Infinity }}
      />

      {/* Icon */}
      <motion.div
        className="flex justify-center mb-4"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.2 }}
      >
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: `${color}22`, border: `2px solid ${color}`, boxShadow: `0 0 30px ${color}55` }}
        >
          <Icon size={36} style={{ color }} />
        </div>
      </motion.div>

      {/* Label */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <p className="font-mono text-sm text-gray-500 mb-1 uppercase tracking-widest">
          {result.input_type} analysis complete
        </p>
        <h2
          className="font-display text-5xl font-black tracking-widest mb-2"
          style={{ color, textShadow: `0 0 20px ${color}99` }}
          data-text={result.label}
        >
          {result.label}
        </h2>
        <p className="font-body text-gray-400 text-lg">
          {isFake
            ? 'This content shows signs of AI manipulation.'
            : 'No deepfake signatures detected in this content.'}
        </p>
      </motion.div>

      {/* Confidence meter */}
      <motion.div
        className="mt-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <div className="flex justify-between font-mono text-xs mb-2">
          <span className="text-gray-500">CONFIDENCE</span>
          <span style={{ color }}>{pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${color2}, ${color})` }}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 1, delay: 0.6, ease: 'easeOut' }}
          />
        </div>
      </motion.div>

      {/* Meta */}
      <motion.div
        className="mt-4 flex justify-center gap-6 font-mono text-xs text-gray-500"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <span className="flex items-center gap-1">
          <Clock size={12} /> {result.elapsed_s}s
        </span>
        {result.frames_analysed && (
          <span className="flex items-center gap-1">
            <Layers size={12} /> {result.frames_analysed} frames
          </span>
        )}
        <span>
          P={result.probability?.toFixed(4)}
        </span>
      </motion.div>
    </motion.div>
  )
}
