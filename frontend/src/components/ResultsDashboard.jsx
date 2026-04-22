import React from 'react'
import { motion } from 'framer-motion'
import VerdictCard      from './VerdictCard'
import HeatmapDisplay   from './HeatmapDisplay'
import FrameAnalysis    from './FrameAnalysis'
import ProcessingSteps  from './ProcessingSteps'

export default function ResultsDashboard({ result, status }) {
  if (!result) return null

  const isVideo = result.input_type === 'video'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full space-y-6"
    >
      {/* Main verdict */}
      <VerdictCard result={result} />

      {/* Two-column layout for details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Pipeline steps */}
        <div className="glass rounded-xl p-5">
          <ProcessingSteps steps={result.steps || []} status={status} />
        </div>

        {/* Right: Explainability */}
        <div className="space-y-4">
          {/* Grad-CAM (images only) */}
          {!isVideo && (
            <HeatmapDisplay
              gradcam={result.gradcam}
              faceInfo={result.face_info}
            />
          )}

          {/* Frame-by-frame (videos only) */}
          {isVideo && (
            <FrameAnalysis
              frameScores={result.frame_scores   || []}
              framePreviews={result.frame_previews || []}
            />
          )}

          {/* Raw JSON (collapsible) */}
          <RawOutput result={result} />
        </div>
      </div>
    </motion.div>
  )
}

function RawOutput({ result }) {
  const [open, setOpen] = React.useState(false)
  const slim = { ...result }
  delete slim.steps
  delete slim.frame_previews
  delete slim.gradcam

  return (
    <motion.div
      className="glass rounded-xl overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.4 }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-3 font-mono text-xs text-gray-500 hover:text-gray-300 transition-colors"
      >
        <span>// Raw JSON output</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <motion.pre
          initial={{ height: 0 }}
          animate={{ height: 'auto' }}
          className="px-5 pb-4 text-xs font-mono text-green-400 overflow-x-auto max-h-64 overflow-y-auto leading-relaxed"
          style={{ background: 'rgba(0,255,136,0.02)' }}
        >
          {JSON.stringify(slim, null, 2)}
        </motion.pre>
      )}
    </motion.div>
  )
}
