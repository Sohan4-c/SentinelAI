'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { motion } from 'motion/react';
import { 
  Plus, 
  Database, 
  ShieldCheck, 
  History,
  Loader2,
  Trash2
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc, Timestamp } from 'firebase/firestore';

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [observations, setObservations] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    pathogen: '',
    location: '',
    risk: 'Low',
    trend: 'Stable'
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'observations'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setObservations(docs);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `Pathogen: ${formData.pathogen}, Note: patient names or data could be PII`,
          city_name: formData.location,
          pathogen: formData.pathogen,
          location: formData.location,
          risk: formData.risk,
          trend: formData.trend,
          authorUid: user.uid,
          authorName: user.displayName,
          lat: 0, // Placeholder
          lng: 0, // Placeholder
        }),
      });
      if (response.ok) {
        const { cleanText } = await response.json();
        
        await addDoc(collection(db, 'observations'), {
          ...formData,
          text: cleanText,
          timestamp: Timestamp.now(),
          authorUid: user.uid,
          authorName: user.displayName
        });

        setFormData({ pathogen: '', location: '', risk: 'Low', trend: 'Stable' });
      }
    } catch (error) {
      console.error('Error adding observation:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'observations', id));
    } catch (error) {
      console.error('Error deleting observation:', error);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex">
      <Sidebar />

      <main className="flex-1 ml-20 lg:ml-64 p-8">
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-2">
            <ShieldCheck className="w-6 h-6 text-orange-500" />
            <h1 className="text-3xl font-display font-bold">Admin Intelligence Terminal</h1>
          </div>
          <p className="text-gray-500 font-mono text-xs tracking-widest uppercase">
            SECURE_ACCESS_GRANTED // UID: {user.uid.slice(0, 8)}...
          </p>
        </header>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Form Section */}
          <section>
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
              <div className="flex items-center gap-3 mb-8">
                <Plus className="w-5 h-5 text-blue-500" />
                <h2 className="text-xl font-bold">New Observation</h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Pathogen Name</label>
                  <input 
                    required
                    value={formData.pathogen}
                    onChange={e => setFormData({...formData, pathogen: e.target.value})}
                    placeholder="e.g. H5N1 Avian Flu"
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-4 focus:border-blue-500 outline-none transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Location</label>
                  <input 
                    required
                    value={formData.location}
                    onChange={e => setFormData({...formData, location: e.target.value})}
                    placeholder="e.g. Geneva, Switzerland"
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-4 focus:border-blue-500 outline-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Risk Level</label>
                    <select 
                      value={formData.risk}
                      onChange={e => setFormData({...formData, risk: e.target.value})}
                      className="w-full bg-black/50 border border-white/10 rounded-xl p-4 focus:border-blue-500 outline-none transition-colors appearance-none"
                    >
                      <option value="Low">Low</option>
                      <option value="Moderate">Moderate</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Trend</label>
                    <select 
                      value={formData.trend}
                      onChange={e => setFormData({...formData, trend: e.target.value})}
                      className="w-full bg-black/50 border border-white/10 rounded-xl p-4 focus:border-blue-500 outline-none transition-colors appearance-none"
                    >
                      <option value="Stable">Stable</option>
                      <option value="Increasing">Increasing</option>
                      <option value="Decreasing">Decreasing</option>
                    </select>
                  </div>
                </div>

                <button 
                  disabled={isSubmitting}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-2xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Database className="w-5 h-5" />}
                  Commit to Database
                </button>
              </form>
            </div>
          </section>

          {/* List Section */}
          <section>
            <div className="flex items-center gap-3 mb-8">
              <History className="w-5 h-5 text-orange-500" />
              <h2 className="text-xl font-bold">Recent Submissions</h2>
            </div>

            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-4 custom-scrollbar">
              {observations.map((obs) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={obs.id}
                  className="p-4 bg-white/5 border border-white/10 rounded-2xl flex justify-between items-center group"
                >
                  <div>
                    <div className="font-bold">{obs.pathogen}</div>
                    <div className="text-xs text-gray-500">{obs.location} • {obs.risk} Risk</div>
                  </div>
                  <button 
                    onClick={() => handleDelete(obs.id)}
                    className="p-2 text-gray-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
              {observations.length === 0 && (
                <div className="text-center py-12 text-gray-600 font-mono text-sm">
                  NO_RECORDS_FOUND
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
