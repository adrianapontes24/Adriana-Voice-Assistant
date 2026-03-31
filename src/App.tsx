/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Phone, PhoneOff, User, GraduationCap, Briefcase, Languages, Globe, Linkedin, Mail, MapPin } from 'lucide-react';
import { useLiveAPI } from './hooks/useLiveAPI';
import { ADRIANA_RESUME } from './constants';
import ReactMarkdown from 'react-markdown';

export default function App() {
  const { isConnected, isConnecting, transcript, userTranscript, error, connect, disconnect } = useLiveAPI();
  const [showResume, setShowResume] = useState(false);

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-ink selection:text-paper">
      {/* Navigation */}
      <nav className="border-b border-ink/10 px-6 py-4 flex justify-between items-center sticky top-0 bg-paper/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-ink rounded-full flex items-center justify-center text-paper font-serif italic text-xl">A</div>
          <span className="font-serif text-xl tracking-tight uppercase font-medium">Adriana Pontes</span>
        </div>
        <div className="flex gap-6 text-xs uppercase tracking-widest font-semibold">
          <button onClick={() => setShowResume(false)} className={`hover:opacity-50 transition-opacity ${!showResume ? 'border-b border-ink' : ''}`}>Agent</button>
          <button onClick={() => setShowResume(true)} className={`hover:opacity-50 transition-opacity ${showResume ? 'border-b border-ink' : ''}`}>Resume</button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-12 md:py-20">
        <AnimatePresence mode="wait">
          {!showResume ? (
            <motion.div
              key="agent"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center text-center space-y-12"
            >
              <div className="space-y-4 max-w-2xl">
                <h1 className="serif text-5xl md:text-7xl font-light leading-tight tracking-tight">
                  Meet Adriana's <br />
                  <span className="italic">Voice Agent</span>
                </h1>
                <p className="text-ink/60 text-lg font-light max-w-md mx-auto">
                  Experience a real-time conversation about Adriana's background in fashion business, marketing, and communication.
                </p>
              </div>

              {/* Voice Interface */}
              <div className="relative flex flex-col items-center justify-center p-12 rounded-3xl bg-white/50 border border-ink/5 shadow-sm w-full max-w-lg">
                <div className={`voice-indicator ${isConnected ? 'voice-indicator-active' : ''}`}>
                  <div className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 ${isConnected ? 'bg-ink text-paper scale-110' : 'bg-ink/5 text-ink'}`}>
                    {isConnected ? <Mic size={40} /> : <MicOff size={40} className="opacity-30" />}
                  </div>
                </div>

                <div className="mt-12 space-y-6 w-full">
                  {!isConnected ? (
                    <button
                      onClick={connect}
                      disabled={isConnecting}
                      className="w-full py-4 bg-ink text-paper rounded-full font-semibold tracking-widest uppercase text-sm hover:opacity-90 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                      {isConnecting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-paper/30 border-t-paper rounded-full animate-spin" />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <Phone size={18} />
                          Start Conversation
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={disconnect}
                      className="w-full py-4 border border-ink text-ink rounded-full font-semibold tracking-widest uppercase text-sm hover:bg-ink hover:text-paper transition-all flex items-center justify-center gap-3"
                    >
                      <PhoneOff size={18} />
                      End Call
                    </button>
                  )}

                  {error && (
                    <p className="text-red-500 text-xs font-medium bg-red-50 p-3 rounded-lg border border-red-100">
                      {error}
                    </p>
                  )}
                </div>

                {/* Transcripts */}
                <div className="mt-8 w-full space-y-4 text-left overflow-hidden">
                  {userTranscript && (
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase tracking-widest font-bold text-ink/30">You</span>
                      <p className="text-sm font-light italic text-ink/70 line-clamp-2">{userTranscript}</p>
                    </div>
                  )}
                  {transcript && (
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase tracking-widest font-bold text-ink/30">Adriana's Agent</span>
                      <p className="text-sm font-medium leading-relaxed line-clamp-3">{transcript}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 w-full pt-12 border-t border-ink/5">
                <div className="space-y-2">
                  <Languages size={20} className="mx-auto opacity-40" />
                  <p className="text-[10px] uppercase tracking-widest font-bold opacity-40">Languages</p>
                  <p className="text-xs font-medium">PT, EN, FR, ES</p>
                </div>
                <div className="space-y-2">
                  <GraduationCap size={20} className="mx-auto opacity-40" />
                  <p className="text-[10px] uppercase tracking-widest font-bold opacity-40">Education</p>
                  <p className="text-xs font-medium">ESMOD Paris</p>
                </div>
                <div className="space-y-2">
                  <Briefcase size={20} className="mx-auto opacity-40" />
                  <p className="text-[10px] uppercase tracking-widest font-bold opacity-40">Experience</p>
                  <p className="text-xs font-medium">Fashion Business</p>
                </div>
                <div className="space-y-2">
                  <Globe size={20} className="mx-auto opacity-40" />
                  <p className="text-[10px] uppercase tracking-widest font-bold opacity-40">Availability</p>
                  <p className="text-xs font-medium">Open to roles</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="resume"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid md:grid-cols-3 gap-12"
            >
              {/* Sidebar Info */}
              <div className="md:col-span-1 space-y-12">
                <div className="space-y-6">
                  <div className="w-32 h-32 bg-ink/5 rounded-2xl flex items-center justify-center">
                    <User size={64} className="opacity-10" />
                  </div>
                  <div>
                    <h2 className="serif text-4xl font-light tracking-tight">Adriana <br />Pontes</h2>
                    <p className="text-ink/50 text-sm mt-2">Fashion Business Student</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-[10px] uppercase tracking-[0.2em] font-bold text-ink/40">Contact</h3>
                    <ul className="space-y-3 text-sm font-light">
                      <li className="flex items-center gap-3"><MapPin size={14} className="opacity-40" /> Thorigny-sur-Marne, FR</li>
                      <li className="flex items-center gap-3"><Mail size={14} className="opacity-40" /> adrianaribeiro...</li>
                      <li className="flex items-center gap-3"><Linkedin size={14} className="opacity-40" /> LinkedIn Profile</li>
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-[10px] uppercase tracking-[0.2em] font-bold text-ink/40">Languages</h3>
                    <ul className="space-y-2 text-sm font-light">
                      <li className="flex justify-between"><span>Portuguese</span> <span className="font-bold">C2+</span></li>
                      <li className="flex justify-between"><span>English</span> <span className="font-bold">C2</span></li>
                      <li className="flex justify-between"><span>French</span> <span className="font-bold">A2</span></li>
                      <li className="flex justify-between"><span>Spanish</span> <span className="font-bold">A2</span></li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Main Content */}
              <div className="md:col-span-2 prose prose-ink max-w-none">
                <div className="markdown-body">
                  <ReactMarkdown>{ADRIANA_RESUME}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-ink/5 px-6 py-12 mt-20 text-center">
        <p className="text-[10px] uppercase tracking-[0.3em] font-bold opacity-20">
          Powered by Gemini Live API & AI Studio
        </p>
      </footer>
    </div>
  );
}
