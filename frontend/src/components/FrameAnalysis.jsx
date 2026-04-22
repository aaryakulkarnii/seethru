import React from 'react'
import { motion } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { Film } from 'lucide-react'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const val = payload[0].value
  return (
    <div className="glass rounded-lg px-3 py-2 font-mono text-xs border border-purple-800/30">
      <p className="text-gray-400">Frame {label}</p>
      <p style={{ color: val > 0.5 ? '#00ff88' : '#ff3366' }}>
        Score: {val.toFixed(4)}
      </p>
    </div>
  )
}

export default function FrameAnalysis({ frameScores = [], framePreviews = [] }) {
  if (!frameScores.length) return null

  const chartData = frameScores.map((score, i) => ({
    frame: i + 1,
    score: parseFloat(score.toFixed(4)),
  }))

  const avg   = frameScores.reduce((a, b) => a + b, 0) / frameScores.length
  const fakeFrames = frameScores.filter(s => s < 0.5).length
  const realFrames = frameScores.length - fakeFrames

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="glass rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-purple-800/20">
        <Film size={16} className="text-neon-cyan" />
        <span className="font-display text-sm font-bold text-neon-cyan tracking-wider">
          FRAME-WISE ANALYSIS
        </span>
        <div className="ml-auto flex gap-4 font-mono text-xs">
          <span className="text-neon-green">{realFrames} REAL</span>
          <span className="text-neon-red">{fakeFrames} FAKE</span>
        </div>
      </div>

      {/* Chart */}
      <div className="px-4 pt-4">
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#06b6d4" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="frame" tick={{ fill: '#4b5563', fontSize: 10, fontFamily: 'Share Tech Mono' }} />
            <YAxis domain={[0, 1]} tick={{ fill: '#4b5563', fontSize: 10, fontFamily: 'Share Tech Mono' }} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={0.5} stroke="#a855f755" strokeDasharray="4 4" />
            <Area
              type="monotone"
              dataKey="score"
              stroke="#06b6d4"
              strokeWidth={2}
              fill="url(#scoreGrad)"
              dot={{ fill: '#06b6d4', r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#a855f7' }}
            />
          </AreaChart>
        </ResponsiveContainer>
        <p className="font-mono text-xs text-gray-600 text-center mt-1 mb-3">
          avg feature score: {avg.toFixed(4)} · threshold: 0.5000
        </p>
      </div>

      {/* Frame thumbnails */}
      {framePreviews.length > 0 && (
        <div className="px-4 pb-4">
          <p className="font-mono text-xs text-gray-600 mb-2">// Face-cropped frames</p>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {framePreviews.map((b64, i) => (
              <motion.div
                key={i}
                className="relative flex-shrink-0"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
              >
                <img
                  src={`data:image/png;base64,${b64}`}
                  alt={`frame-${i}`}
                  className="w-16 h-16 rounded object-cover"
                  style={{
                    border: `2px solid ${frameScores[i] > 0.5 ? '#00ff8866' : '#ff336666'}`,
                  }}
                />
                <div
                  className="absolute bottom-0 left-0 right-0 text-center font-mono text-[8px] py-0.5 rounded-b"
                  style={{
                    background: frameScores[i] > 0.5 ? 'rgba(0,255,136,0.5)' : 'rgba(255,51,102,0.5)',
                    color: '#fff',
                  }}
                >
                  {(frameScores[i] * 100).toFixed(0)}%
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}
