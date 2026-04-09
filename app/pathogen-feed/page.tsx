'use client';

import React from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Construction } from 'lucide-react';
import { motion } from 'motion/react';

export default function PathogenFeedPage() {
  return (
    <div className="min-h-screen bg-black flex text-white">
      <Sidebar />
      <main className="flex-1 ml-20 lg:ml-64 p-8 flex items-center justify-center relative overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 border border-white/10 rounded-3xl p-12 backdrop-blur-xl flex flex-col items-center max-w-lg text-center"
        >
          <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mb-6">
            <Construction className="w-8 h-8 text-blue-400" />
          </div>
          <h1 className="text-3xl font-display font-bold mb-4">Pathogen Feed</h1>
          <p className="text-gray-400 leading-relaxed mb-6">
            The global biological threat monitoring timeline is currently undergoing maintenance. 
            Real-time feed integration will be restored shortly.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold tracking-wider uppercase">
            STATUS: UNDER CONSTRUCTION
          </div>
        </motion.div>
      </main>
    </div>
  );
}
