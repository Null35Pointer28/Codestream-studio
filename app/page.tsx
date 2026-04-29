"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Play, Code2, LogIn, UserPlus, LogOut, User } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import AuthModal from '@/components/AuthModal';

export default function WelcomePage() {
  const [videoUrl, setVideoUrl] = useState('');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  // 1. Listen for user login/logout changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrl) return;
    const encodedUrl = encodeURIComponent(videoUrl);
    router.push(`/workspace?video=${encodedUrl}`);
  };

  // 2. Function to handle Sign Out
  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-900/20 blur-[120px] rounded-full pointer-events-none"></div>

      {/* Header with User Info and Logout */}
      <div className="absolute top-8 right-8 flex gap-4 z-10">
        {user ? (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-[#141414] px-4 py-2 rounded-xl border border-slate-800">
              <User size={16} className="text-emerald-400" />
              <span className="text-sm font-medium">{user.email}</span>
            </div>
            <button onClick={handleSignOut} className="flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors px-2">
              <LogOut size={18} /> Sign Out
            </button>
          </div>
        ) : (
          <>
            <button onClick={() => setIsAuthModalOpen(true)} className="flex items-center gap-2 text-slate-300 hover:text-emerald-400 font-medium px-4 py-2 transition-colors">
              <LogIn size={18} /> Sign In
            </button>
            <button onClick={() => setIsAuthModalOpen(true)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-xl font-semibold transition-all hover:-translate-y-1">
              <UserPlus size={18} /> Sign Up
            </button>
          </>
        )}
      </div>

      <div className="max-w-2xl w-full text-center space-y-10 z-10">
        <div className="space-y-6">
          <div className="flex justify-center">
            <div className="bg-[#141414] border border-slate-800 p-5 rounded-3xl shadow-2xl">
              <Code2 size={56} className="text-emerald-400" />
            </div>
          </div>
          <h1 className="text-6xl font-extrabold tracking-tight text-white">CodeStream <span className="text-emerald-400">Studio</span></h1>
          <p className="text-slate-400 text-lg max-w-lg mx-auto">Paste a YouTube link to start coding along with your favorite tutorials.</p>
        </div>

        <form onSubmit={handleLaunch} className="space-y-4 max-w-xl mx-auto mt-8">
          <input
            type="text" placeholder="Paste YouTube Video Link here..."
            className="w-full bg-[#141414] border border-slate-700 rounded-2xl px-6 py-5 text-lg text-white focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
            value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} required
          />
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-5 rounded-2xl text-lg flex items-center justify-center gap-3 transition-all hover:-translate-y-1 shadow-lg">
            <Play size={22} fill="currentColor" /> Launch Workspace
          </button>
        </form>
      </div>

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </div>
  );
}