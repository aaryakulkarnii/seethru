import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Cpu, Wifi, WifiOff } from 'lucide-react'
import { checkHealth } from '../services/api'

export default function StatusBar() {
  const [health, setHealth] = useState(null)

  useEffect(() => {
    const poll = async () => setHealth(await checkHealth())
    poll()
    const id = setInterval(poll, 15_000)
    return () => clearInterval(id)
  }, [])

  const online = health?.status === 'ok'

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 font-mono text-xs"
    >
      {/* Connection indicator */}
      <div className="flex items-center gap-1.5">
        {online
          ? <Wifi size={12} className="text-neon-green" />
          : <WifiOff size={12} className="text-neon-red" />}
        <span style={{ color: online ? '#00ff88' : '#ff3366' }}>
          {online ? 'BACKEND ONLINE' : 'BACKEND OFFLINE'}
        </span>
      </div>

      {/* Model indicators */}
      {online && health?.models && (
        <>
          <span className="text-gray-700">|</span>
          <div className="flex items-center gap-1">
            <Cpu size={10} className={health.models.cnn_loaded ? 'text-neon-cyan' : 'text-gray-600'} />
            <span className={health.models.cnn_loaded ? 'text-neon-cyan' : 'text-gray-600'}>CNN</span>
          </div>
          <div className="flex items-center gap-1">
            <Cpu size={10} className={health.models.video_loaded ? 'text-neon-purple' : 'text-gray-600'} />
            <span className={health.models.video_loaded ? 'text-neon-purple' : 'text-gray-600'}>VIDEO</span>
          </div>
        </>
      )}

      {/* Pulse dot */}
      <motion.div
        className="w-1.5 h-1.5 rounded-full ml-auto"
        style={{ background: online ? '#00ff88' : '#ff3366' }}
        animate={{ opacity: [1, 0.3, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />
    </motion.div>
  )
}
