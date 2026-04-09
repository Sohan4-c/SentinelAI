'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sidebar } from '@/components/Sidebar';
import Globe from '@/components/Globe';
import { Map2D } from '@/components/Map2D';
import { 
  AlertCircle, 
  TrendingUp, 
  Users, 
  MapPin,
  ChevronRight,
  Info
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.3,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.8, ease: "easeOut" as const },
  },
};

export default function Dashboard() {
  const [showRisks, setShowRisks] = useState(false);
  const [observations, setObservations] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [targetCoords, setTargetCoords] = useState<{lat: number, lng: number} | undefined>(undefined);

  useEffect(() => {
    const handleViewSwitch = (e: any) => {
      setTargetCoords(e.detail.coords);
      setViewMode('2d');
    };
    window.addEventListener('hindsight-view-switch', handleViewSwitch);
    return () => window.removeEventListener('hindsight-view-switch', handleViewSwitch);
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'observations'), orderBy('timestamp', 'desc'), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setObservations(docs);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-black overflow-hidden flex">
      <Sidebar />

      <main className="flex-1 ml-20 lg:ml-64 relative flex flex-col">
        {/* Header */}
        <motion.header 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-8 flex justify-between items-center border-b border-white/5 bg-black/50 backdrop-blur-md z-10"
        >
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Geo-Intelligence Terminal</h1>
            <p className="text-gray-500 text-sm font-mono text-[10px] tracking-widest">SYSTEM_STATUS: ACTIVE // ENCRYPTION: AES-256</p>
          </div>
          <div className="flex gap-4 items-center">
            <input 
              type="text" 
              placeholder="Search City (e.g. Bangalore, New York)" 
              className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500 transition-colors w-64"
              onKeyDown={async (e) => {
                if (e.key === 'Enter') {
                  const city = e.currentTarget.value;
                  if (city) {
                    try {
                      const res = await fetch(`/api/hindsight/recall?city=${encodeURIComponent(city)}`);
                      const data = await res.json();
                      // We will dispatch a custom event to Globe
                      window.dispatchEvent(new CustomEvent('hindsight-region-update', { detail: { city, memories: data.items || [] } }));
                    } catch(err) {}
                  }
                }
              }}
            />
            <div className="px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-xs font-bold text-red-500 uppercase tracking-widest">3 Active Outbreaks</span>
            </div>
          </div>
        </motion.header>


        {/* Hero Section */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex-1 relative flex flex-col lg:flex-row items-center justify-center p-8 gap-12"
        >
          {/* Globe Container */}
          <motion.div 
            layout
            className={`relative transition-all duration-1000 ease-[0.16,1,0.3,1] ${
              showRisks ? 'w-full lg:w-1/2' : 'w-full lg:w-2/3'
            }`}
          >
            <motion.div variants={itemVariants} className="relative z-0 h-[500px]">
              {viewMode === '3d' ? (
                <Globe />
              ) : (
                <div className="relative w-full h-full min-h-[500px]">
                  <Map2D center={targetCoords} />
                  <button 
                    onClick={() => setViewMode('3d')}
                    className="absolute top-4 right-4 bg-black/80 border border-white/10 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg hover:bg-white/10 transition-colors z-[10]"
                  >
                    Return to Orbit
                  </button>
                </div>
              )}
            </motion.div>
            
            {/* Floating Stats */}
            {!showRisks && (
              <motion.div 
                variants={itemVariants}
                className="absolute bottom-0 left-0 right-0 flex justify-center gap-8 pb-12 pointer-events-none"
              >
                {[
                  { label: 'SENSORS', value: '14,202', icon: MapPin },
                  { label: 'POPULATION', value: '7.9B', icon: Users },
                  { label: 'THREAT_LVL', value: 'ELEVATED', icon: TrendingUp },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl min-w-[140px]">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <stat.icon className="w-3 h-3" />
                      <span className="text-[10px] font-bold tracking-widest uppercase">{stat.label}</span>
                    </div>
                    <div className="text-xl font-display font-bold">{stat.value}</div>
                  </div>
                ))}
              </motion.div>
            )}
          </motion.div>

          {/* Content / Risk List */}
          <div className={`flex flex-col transition-all duration-1000 ${
            showRisks ? 'w-full lg:w-1/2 opacity-100 translate-x-0' : 'w-full lg:w-1/3 opacity-100'
          }`}>
            <AnimatePresence mode="wait">
              {!showRisks ? (
                <motion.div
                  key="hero-text"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-wider uppercase">
                    <Info className="w-3 h-3" />
                    Global Pathogen Surveillance
                  </motion.div>
                  <motion.h2 variants={itemVariants} className="text-5xl lg:text-7xl font-display font-bold leading-tight tracking-tighter">
                    Predicting the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-orange-400">Invisible Threat.</span>
                  </motion.h2>
                  <motion.p variants={itemVariants} className="text-gray-400 text-lg max-w-md leading-relaxed">
                    SentinelAI leverages decentralized Geo-AI to monitor biological anomalies in real-time, providing early warning systems for global health security.
                  </motion.p>
                  <motion.div variants={itemVariants} className="pt-4 flex gap-4">
                    <button 
                      onClick={() => setShowRisks(true)}
                      className="group relative px-8 py-4 bg-blue-600 rounded-2xl font-bold overflow-hidden transition-all hover:shadow-[0_0_30px_rgba(37,99,235,0.4)]"
                    >
                      <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform" />
                      <span className="relative flex items-center gap-2">
                        Analyze Local Risks <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                    <button className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold hover:bg-white/10 transition-all">
                      Documentation
                    </button>
                  </motion.div>
                </motion.div>
              ) : (
                <motion.div
                  key="risk-list"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 50 }}
                  className="space-y-6"
                >
                  <div className="flex justify-between items-end mb-8">
                    <div>
                      <h2 className="text-3xl font-display font-bold">Regional Risk Assessment</h2>
                      <p className="text-gray-500 font-mono text-[10px] tracking-widest mt-1">FILTER: HIGH_PRIORITY // SORT: RECENT</p>
                    </div>
                    <button 
                      onClick={() => setShowRisks(false)}
                      className="text-gray-500 hover:text-white text-sm font-bold uppercase tracking-widest"
                    >
                      Close [Esc]
                    </button>
                  </div>

                  <div className="grid gap-4">
                    {observations.map((risk, i) => (
                      <motion.div
                        key={risk.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="group p-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                              risk.risk === 'High' ? 'bg-red-500/20 text-red-500' : 
                              risk.risk === 'Moderate' ? 'bg-orange-500/20 text-orange-500' : 
                              'bg-green-500/20 text-green-500'
                            }`}>
                              <AlertCircle className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="font-bold text-lg">{risk.pathogen}</div>
                              <div className="text-gray-500 text-sm flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {risk.location}
                              </div>
                            </div>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase border ${
                            risk.risk === 'High' ? 'border-red-500/30 text-red-500 bg-red-500/5' : 
                            risk.risk === 'Moderate' ? 'border-orange-500/30 text-orange-500 bg-orange-500/5' : 
                            'border-green-500/30 text-green-500 bg-green-500/5'
                          }`}>
                            {risk.risk} Risk
                          </div>
                        </div>
                        <div className="flex justify-between items-center pt-3 border-t border-white/5">
                          <div className="text-xs text-gray-500 uppercase tracking-wider">Trend: <span className={
                            risk.trend === 'Increasing' ? 'text-red-400' : 
                            risk.trend === 'Decreasing' ? 'text-green-400' : 
                            'text-orange-400'
                          }>{risk.trend}</span></div>
                          <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-white transition-colors" />
                        </div>
                      </motion.div>
                    ))}
                    {observations.length === 0 && (
                      <div className="text-center py-12 text-gray-600 font-mono text-sm">
                        NO_RECORDS_FOUND
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Footer / Status Bar */}
        <motion.footer 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-4 bg-black/80 border-t border-white/5 flex justify-between items-center text-[10px] font-mono text-gray-600 tracking-widest uppercase"
        >
          <div className="flex gap-6">
            <span>Lat: 51.5074° N</span>
            <span>Lon: 0.1278° W</span>
            <span className="text-blue-500/50">Connection: Secure</span>
          </div>
          <div className="flex gap-6">
            <span>v1.0.4-stable</span>
            <span>© 2026 SentinelAI Systems</span>
          </div>
        </motion.footer>
      </main>

      {/* Background Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-orange-600/10 blur-[120px] rounded-full" />
      </div>
    </div>
  );
}
