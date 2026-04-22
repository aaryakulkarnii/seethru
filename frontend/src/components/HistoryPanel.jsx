import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { History, RefreshCw, ShieldCheck, ShieldX, Clock } from 'lucide-react'
import { fetchHistory, supabaseEnabled } from '../services/supabase'

export default function HistoryPanel() {
  const [records, setRecords]   = useState([])
  const [loading, setLoading]   = useState(false)
  const [open,    setOpen]      = useState(false)

  const load = async () => {
    setLoading(true)
    const data = await fetchHistory(20)
    setRecords(data)
    setLoading(false)
  }

  useEffect(() => { if (open) load() }, [open])

  if (!supabaseEnabled) return null

  return (
    <div className="w-full max-w-2xl mx-auto">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 font-mono text-xs text-gray-500 hover:text-neon-cyan transition-colors mb-3"
      >
        <History size={14} />
        {open ? 'Hide' : 'Show'} detection history
        {records.length > 0 && (
          <span className="px-1.5 py-0.5 rounded bg-purple-900/50 text-purple-400 border border-purple-700/30 text-[10px]">
            {records.length}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass rounded-xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-purple-800/20">
              <span className="font-display text-xs text-neon-purple tracking-wider">SCAN HISTORY</span>
              <button
                onClick={load}
                className="text-gray-500 hover:text-neon-cyan transition-colors"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>

            <div className="divide-y divide-purple-900/20 max-h-64 overflow-y-auto">
              {records.length === 0 ? (
                <p className="px-5 py-4 font-mono text-xs text-gray-600 text-center">
                  No records yet
                </p>
              ) : (
                records.map(r => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-3 px-5 py-3"
                  >
                    {r.label === 'REAL'
                      ? <ShieldCheck size={14} className="text-neon-green flex-shrink-0" />
                      : <ShieldX     size={14} className="text-neon-red flex-shrink-0"   />}
                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-xs text-gray-300 truncate">{r.filename}</p>
                      <p className="font-mono text-[10px] text-gray-600">
                        {r.input_type} · conf {(r.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div className="flex items-center gap-1 font-mono text-[10px] text-gray-600">
                      <Clock size={10} />
                      {new Date(r.created_at).toLocaleDateString()}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
