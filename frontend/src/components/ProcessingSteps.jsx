import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Loader, AlertTriangle, X, Search, Cpu, Layers, Eye, Sparkles, FileUp } from 'lucide-react'

const STEP_ICONS = {
  1: FileUp,
  2: Search,
  3: Cpu,
  4: Layers,
  5: Sparkles,
}

const STATUS_CONFIG = {
  ok:      { icon: Check,         color: '#00ff88', bg: 'rgba(0,255,136,0.1)',  border: 'rgba(0,255,136,0.3)',  label: 'DONE'       },
  warn:    { icon: AlertTriangle,  color: '#ffd700', bg: 'rgba(255,215,0,0.1)',  border: 'rgba(255,215,0,0.3)',  label: 'WARN'       },
  error:   { icon: X,              color: '#ff3366', bg: 'rgba(255,51,102,0.1)', border: 'rgba(255,51,102,0.3)', label: 'ERR'        },
  running: { icon: Loader,         color: '#06b6d4', bg: 'rgba(6,182,212,0.1)', border: 'rgba(6,182,212,0.5)', label: 'PROCESSING' },
  pending: { icon: null,           color: '#4b5563', bg: 'rgba(75,85,99,0.05)', border: 'rgba(75,85,99,0.2)',  label: 'PENDING'    },
}

function StepRow({ step, index, isActive, isComplete, isDone }) {
  const StepIcon = STEP_ICONS[step.step] || Eye
  const status = isDone
    ? step.status || 'ok'
    : isActive
    ? 'running'
    : isComplete
    ? 'ok'
    : 'pending'

  const cfg = STATUS_CONFIG[status]
  const StatusIcon = cfg.icon

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1,  x: 0  }}
      transition={{ delay: index * 0.1 }}
      className="relative flex items-start gap-4 p-4 rounded-xl overflow-hidden"
      style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
    >
      {/* Active pulse bg */}
      {status === 'running' && (
        <motion.div
          className="absolute inset-0 rounded-xl"
          style={{ background: 'rgba(6,182,212,0.05)' }}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}

      {/* Step number circle */}
      <div
        className="relative flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm"
        style={{ background: cfg.bg, border: `2px solid ${cfg.color}`, color: cfg.color,
                 boxShadow: `0 0 12px ${cfg.color}44` }}
      >
        {status === 'running' ? (
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
            <Loader size={16} />
          </motion.div>
        ) : (
          step.step
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <StepIcon size={14} style={{ color: cfg.color }} />
          <span className="font-display text-sm font-bold tracking-wider" style={{ color: cfg.color }}>
            {step.name}
          </span>
          <span
            className="ml-auto font-mono text-xs px-2 py-0.5 rounded"
            style={{ background: `${cfg.color}22`, color: cfg.color, border: `1px solid ${cfg.color}44` }}
          >
            {cfg.label}
          </span>
        </div>

        {/* Details */}
        {step.details && (
          <div className="mt-2 font-mono text-xs text-gray-400 space-y-0.5">
            {Object.entries(step.details).map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <span className="text-gray-600 min-w-[120px]">{k}:</span>
                <span className="text-gray-300 truncate">
                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Frame previews (video) */}
        {step.previews && step.previews.length > 0 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {step.previews.slice(0, 6).map((b64, i) => (
              <motion.img
                key={i}
                src={`data:image/png;base64,${b64}`}
                alt={`frame-${i}`}
                className="w-14 h-14 rounded object-cover flex-shrink-0"
                style={{ border: `1px solid ${cfg.color}44` }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              />
            ))}
          </div>
        )}

        {/* Image preview */}
        {step.preview && (
          <motion.img
            src={`data:image/png;base64,${step.preview}`}
            alt="preview"
            className="mt-3 w-20 h-20 rounded object-cover"
            style={{ border: `1px solid ${cfg.color}44` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          />
        )}
      </div>
    </motion.div>
  )
}

export default function ProcessingSteps({ steps, status }) {
  const isDone = status === 'done' || status === 'error'

  const stepsToShow = isDone
    ? steps
    : steps.map((s, i) => ({ ...s, _activeIndex: i }))

  // During processing, show completed + 1 active
  const activeIndex = isDone ? -1 : steps.length - 1

  return (
    <div className="w-full space-y-3">
      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="font-display text-xs text-gray-500 uppercase tracking-widest mb-4"
      >
        // Pipeline Stages
      </motion.h3>
      <AnimatePresence>
        {stepsToShow.map((step, i) => (
          <StepRow
            key={step.step}
            step={step}
            index={i}
            isActive={i === activeIndex && !isDone}
            isComplete={i < activeIndex}
            isDone={isDone}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
