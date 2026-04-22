import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, Layers, Info } from 'lucide-react'

const BASE = import.meta.env.VITE_API_URL || ''

export default function HeatmapDisplay({ gradcam, faceInfo }) {
  const [activeTab, setActiveTab] = useState('overlay')

  if (!gradcam || (!gradcam.overlay_url && !gradcam.heatmap_url)) {
    return (
      <div className="glass rounded-xl p-6 text-center text-gray-500 font-mono text-sm">
        <Eye size={24} className="mx-auto mb-2 opacity-40" />
        Grad-CAM not available for this analysis
      </div>
    )
  }

  const tabs = [
    { id: 'overlay',  label: 'Overlay',  url: gradcam.overlay_url  },
    { id: 'heatmap',  label: 'Heatmap',  url: gradcam.heatmap_url  },
  ].filter(t => t.url)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-purple rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-purple-800/30">
        <Layers size={16} className="text-neon-purple" />
        <span className="font-display text-sm font-bold text-neon-purple tracking-wider">
          GRAD-CAM EXPLAINABILITY
        </span>
        <div className="ml-auto group relative">
          <Info size={14} className="text-gray-500 cursor-help" />
          <div className="absolute right-0 top-6 w-56 p-3 rounded-lg bg-gray-900 border border-purple-800/30 text-xs text-gray-400 font-body leading-relaxed opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
            Gradient-weighted Class Activation Maps highlight image regions most influential to the model's decision.
          </div>
        </div>
      </div>

      {/* Tab switcher */}
      {tabs.length > 1 && (
        <div className="flex border-b border-purple-800/20">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 py-2 font-mono text-xs uppercase tracking-wider transition-all"
              style={{
                color: activeTab === tab.id ? '#a855f7' : '#4b5563',
                background: activeTab === tab.id ? 'rgba(168,85,247,0.1)' : 'transparent',
                borderBottom: activeTab === tab.id ? '2px solid #a855f7' : '2px solid transparent',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Image */}
      <div className="p-4">
        {tabs.map(tab => (
          tab.id === activeTab && (
            <motion.div key={tab.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <img
                src={`${BASE}${tab.url}`}
                alt={tab.label}
                className="w-full rounded-lg object-contain max-h-72"
                style={{ border: '1px solid rgba(168,85,247,0.3)' }}
              />
            </motion.div>
          )
        ))}
      </div>

      {/* Face info */}
      {faceInfo && (
        <div className="px-5 pb-4 font-mono text-xs text-gray-500 space-y-1">
          <p className="text-gray-600">// Face detection metadata</p>
          <p>confidence: <span className="text-neon-purple">{faceInfo.confidence}</span></p>
          <p>box: <span className="text-gray-400">[{faceInfo.box?.join(', ')}]</span></p>
        </div>
      )}
    </motion.div>
  )
}
