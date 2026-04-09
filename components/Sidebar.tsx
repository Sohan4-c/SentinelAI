'use client';

import React from 'react';
import { motion } from 'motion/react';
import { usePathname } from 'next/navigation';
import { 
  Activity, 
  Shield, 
  Globe as GlobeIcon, 
  AlertTriangle, 
  Settings, 
  BarChart3,
  Search,
  LogIn,
  LogOut,
  LayoutDashboard
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { auth, googleProvider, signInWithPopup, signOut } from '@/lib/firebase';
import Image from 'next/image';
import Link from 'next/link';

const navItems = [
  { icon: GlobeIcon, label: 'Global Monitor', href: '/' },
  { icon: Activity, label: 'Pathogen Feed', href: '/pathogen-feed' },
  { icon: Shield, label: 'Bio-Security', href: '/bio-security' },
  { icon: AlertTriangle, label: 'Risk Analysis', href: '/risk-analysis' },
  { icon: BarChart3, label: 'Analytics', href: '/analytics' },
];

export function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <motion.aside 
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="fixed left-0 top-0 h-screen w-20 lg:w-64 flex flex-col bg-black/40 backdrop-blur-xl border-r border-white/10 z-50"
    >
      <div className="p-6 flex items-center gap-3">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(37,99,235,0.4)]">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight hidden lg:block">
            Sentinel<span className="text-blue-500">AI</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-8 space-y-2">
        {navItems.map((item, index) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.label} href={item.href}>
              <motion.div
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center gap-4 p-3 rounded-xl transition-colors cursor-pointer ${
                  isActive 
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium hidden lg:block">{item.label}</span>
              </motion.div>
            </Link>
          );
        })}
        
        {user && (
          <Link href="/admin">
            <motion.div
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center gap-4 p-3 rounded-xl text-orange-400 hover:text-orange-300 hover:bg-orange-500/5 transition-colors cursor-pointer border border-transparent hover:border-orange-500/20"
            >
              <LayoutDashboard className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium hidden lg:block">Admin Panel</span>
            </motion.div>
          </Link>
        )}
      </nav>

      <div className="p-4 mt-auto border-t border-white/5 space-y-2">
        {user ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3 p-2 rounded-xl bg-white/5 border border-white/10">
              {user.photoURL && (
                <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/20">
                  <Image 
                    src={user.photoURL} 
                    alt={user.displayName || 'User'} 
                    fill 
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
              <div className="hidden lg:block overflow-hidden">
                <div className="text-xs font-bold truncate">{user.displayName}</div>
                <div className="text-[10px] text-gray-500 truncate">{user.email}</div>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-4 p-3 rounded-xl text-gray-400 hover:text-red-400 hover:bg-red-500/5 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium hidden lg:block">Logout</span>
            </button>
          </div>
        ) : (
          <button 
            onClick={handleLogin}
            className="w-full flex items-center gap-4 p-3 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/20 hover:bg-blue-600/20 transition-colors"
          >
            <LogIn className="w-5 h-5" />
            <span className="font-medium hidden lg:block">Login</span>
          </button>
        )}
        <button className="w-full flex items-center gap-4 p-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
          <Search className="w-5 h-5" />
          <span className="font-medium hidden lg:block">Search</span>
        </button>
        <button className="w-full flex items-center gap-4 p-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
          <Settings className="w-5 h-5" />
          <span className="font-medium hidden lg:block">Settings</span>
        </button>
      </div>
    </motion.aside>
  );
}
