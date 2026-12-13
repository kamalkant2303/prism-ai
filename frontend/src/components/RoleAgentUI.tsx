'use client';

import React, { useState, useEffect, useRef } from 'react';

interface CodeBlock {
  filename: string;
  language: string;
  code: string;
}

interface AgentResponse {
  role: string;
  summary: string;
  file_structure: string;
  frontend_files: CodeBlock[];
  backend_files: CodeBlock[];
  graphic_files: CodeBlock[];
}

const Prism3DLogo = ({ size = 120 }: { size?: number }) => (
  <div className="relative flex items-center justify-center group">
    <div className="absolute inset-0 bg-gradient-to-r from-sky-500 via-fuchsia-500 to-rose-500 rounded-full blur-3xl opacity-60 animate-pulse scale-125" />
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 100 100" 
      fill="none" 
      className="relative z-10 drop-shadow-[0_0_35px_rgba(217,70,239,0.9)] transition-transform duration-700 hover:rotate-3 hover:scale-110"
    >
      <defs>
        <linearGradient id="prismLeft" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id="prismRight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#d946ef" />
        </linearGradient>
        <linearGradient id="prismFront" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#e0e7ff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <path d="M50 8 L10 82 L50 72 Z" fill="url(#prismLeft)" stroke="#38bdf8" strokeWidth="1.2" />
      <path d="M50 8 L50 72 L90 82 Z" fill="url(#prismRight)" stroke="#a855f7" strokeWidth="1.2" />
      <path d="M50 8 L30 77 L70 77 Z" fill="url(#prismFront)" opacity="0.85" />
      <circle cx="50" cy="48" r="4" fill="#ffffff" className="animate-ping" />
    </svg>
  </div>
);

export default function RoleAgentUI() {
  const [activeScreen, setActiveScreen] = useState<'selection' | 'workspace'>('selection');
  const [selectedProfile, setSelectedProfile] = useState<'developer' | 'graphic_designer'>('developer');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AgentResponse | null>(null);
  
  const [introFinished, setIntroFinished] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (activeScreen !== 'selection') return;

    const timer = setTimeout(() => setIntroFinished(true), 1100);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      alpha: number;
      decay: number;
    }[] = [];

    const spawnCoreBurst = () => {
      const centerX = width / 2;
      const centerY = height / 2 - 90;

      for (let i = 0; i < 90; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 2;
        const colors = ['#38bdf8', '#a855f7', '#f43f5e', '#ffffff', '#e0e7ff'];
        particles.push({
          x: centerX,
          y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 4 + 1.5,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          decay: Math.random() * 0.015 + 0.008,
        });
      }

      const fireFocusedBeam = (targetAngle: number, color: string) => {
        for (let i = 0; i < 40; i++) {
          const speed = Math.random() * 7 + 4;
          const spread = (Math.random() - 0.5) * 0.4;
          particles.push({
            x: centerX,
            y: centerY,
            vx: Math.cos(targetAngle + spread) * speed,
            vy: Math.sin(targetAngle + spread) * speed,
            size: Math.random() * 5 + 2,
            color,
            alpha: 1,
            decay: Math.random() * 0.012 + 0.005,
          });
        }
      };

      fireFocusedBeam(Math.PI * 0.82, '#38bdf8');
      fireFocusedBeam(Math.PI * 0.18, '#d946ef');
    };

    const burstTimeout = setTimeout(spawnCoreBurst, 600);

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p.alpha <= 0) particles.splice(idx, 1);
      });
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      clearTimeout(timer);
      clearTimeout(burstTimeout);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [activeScreen]);

  const formatText = (text: string) => {
    if (!text) return '';
    return text.replace(/\\n/g, '\n');
  };

  const handleSelectProfile = (role: 'developer' | 'graphic_designer') => {
    setSelectedProfile(role);
    setResult(null);
    setQuery('');
    setActiveScreen('workspace');
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename || 'prism_hd_design.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      window.open(url, '_blank');
    }
  };

  const handleSubmit = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('http://localhost:8000/api/v1/agent/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: selectedProfile, query }),
      });
      
      const data = await res.json();
      
      if (!res.ok || data.detail) {
        setResult({
          role: selectedProfile,
          summary: `⚠️ Backend Error: ${data.detail || 'The AI failed to format the response.'}`,
          file_structure: '',
          frontend_files: [],
          backend_files: [],
          graphic_files: []
        });
        return;
      }

      setResult(data);
    } catch (err) {
      console.error('Execution failed', err);
      setResult({
        role: selectedProfile,
        summary: `⚠️ Network Error: Could not reach the backend. Ensure your python server is running.`,
        file_structure: '',
        frontend_files: [],
        backend_files: [],
        graphic_files: []
      });
    } finally {
      setLoading(false);
    }
  };

  const renderCodeBlocks = (title: string, blocks: CodeBlock[], color: string) => {
    if (!blocks || blocks.length === 0) return null;
    return (
      <div className="space-y-6 pt-6 relative z-10">
        <div className="flex items-center space-x-3">
          <div className="h-[1px] flex-grow bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
          <h3 className={`text-xs font-bold uppercase tracking-[0.25em] ${color} drop-shadow-md`}>{title}</h3>
          <div className="h-[1px] flex-grow bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
        </div>
        
        {blocks.map((art, idx) => {
          const isImage = art.language === 'image' || art.code.startsWith('http');
          const imageUrl = isImage ? art.code : '';

          return (
            <div key={idx} className="bg-[#050b14]/90 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.5)] group transition-all hover:border-white/20">
              <div className="bg-white/5 px-4 py-3 text-xs font-mono text-slate-300 flex justify-between items-center border-b border-white/5">
                <div className="flex space-x-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500/80 shadow-[0_0_5px_rgba(244,63,94,0.5)]" />
                  <div className="w-3 h-3 rounded-full bg-amber-500/80 shadow-[0_0_5px_rgba(245,158,11,0.5)]" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500/80 shadow-[0_0_5px_rgba(16,185,129,0.5)]" />
                </div>
                <span className="tracking-wider text-slate-400 opacity-70 group-hover:opacity-100 transition-opacity">{art.filename}</span>
                <span className={`uppercase font-bold tracking-widest ${color}`}>{isImage ? 'HD IMAGE' : art.language}</span>
              </div>
              
              {isImage ? (
                <div className="p-8 flex flex-col items-center bg-gradient-to-b from-transparent to-black/40 space-y-6">
                  <img 
                    src={imageUrl} 
                    alt="Generated Graphic" 
                    className="rounded-xl max-w-full shadow-[0_0_50px_rgba(0,0,0,0.6)] border border-white/10 ring-1 ring-white/10 hover:scale-[1.01] transition-transform duration-500" 
                    loading="lazy"
                  />
                  
                  {/* HD Download Button */}
                  <button
                    onClick={() => downloadImage(imageUrl, art.filename)}
                    className="px-6 py-2.5 bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_0_25px_rgba(217,70,239,0.4)] hover:scale-105 active:scale-95 flex items-center space-x-2 cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    <span>Download HD Asset</span>
                  </button>
                </div>
              ) : (
                <pre className="p-6 text-sm font-mono text-emerald-300/90 overflow-x-auto whitespace-pre custom-scrollbar">
                  <code>{formatText(art.code)}</code>
                </pre>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="relative min-h-screen bg-[#020617] text-slate-100 font-sans overflow-hidden selection:bg-fuchsia-500/30">
      
      {/* Background Ambient Glowing Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[700px] h-[700px] bg-indigo-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[700px] h-[700px] bg-fuchsia-600/15 rounded-full blur-[140px] pointer-events-none" />

      {/* SCREEN 1: INTRO & CHARACTER SELECTION */}
      {activeScreen === 'selection' && (
        <div className="relative max-w-5xl mx-auto min-h-screen flex flex-col items-center justify-center p-6 z-10 space-y-10">
          <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-20" />

          <div className="flex flex-col items-center text-center space-y-6 z-30">
            <div className={`transition-all duration-1000 cubic-bezier(0.34, 1.56, 0.64, 1) transform ${introFinished ? 'scale-100 translate-y-0' : 'scale-[3.2] translate-y-24'}`}>
              <Prism3DLogo size={120} />
            </div>

            <div className={`transition-all duration-1000 delay-300 transform ${introFinished ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
              <h1 className="text-6xl md:text-7xl font-serif italic tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 via-fuchsia-300 to-rose-200 drop-shadow-[0_0_35px_rgba(217,70,239,0.4)]">
                Prism AI
              </h1>
              <p className="text-xs md:text-sm text-slate-400 font-light tracking-[0.3em] uppercase mt-3">
                Next-Gen Autonomous Architecture & Design Engine
              </p>
            </div>
          </div>

          <div className={`w-full max-w-3xl border-t border-white/10 transition-all duration-1000 delay-500 ${introFinished ? 'opacity-100' : 'opacity-0'}`} />

          <div className={`grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-3xl z-30 transition-all duration-1000 delay-700 transform ${introFinished ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-12 scale-95'}`}>
            
            {/* Ethan Card */}
            <div 
              onClick={() => handleSelectProfile('developer')}
              className="group relative bg-white/[0.02] backdrop-blur-2xl border border-white/10 hover:border-sky-500/60 rounded-3xl p-8 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_0_45px_rgba(56,189,248,0.3)] flex flex-col items-center text-center space-y-4"
            >
              <div className="w-20 h-20 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-[0_0_20px_rgba(56,189,248,0.2)]">
                <svg className="w-10 h-10 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-slate-100 group-hover:text-sky-300 transition-colors">Ethan</h3>
                <p className="text-xs font-semibold tracking-wider text-sky-400/90 uppercase mt-1">Full-Stack Developer</p>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed font-light">
                Specialized in software architecture, complete directory flowcharts, React/Next.js frontends, and Python backends.
              </p>
            </div>

            {/* Iris Card */}
            <div 
              onClick={() => handleSelectProfile('graphic_designer')}
              className="group relative bg-white/[0.02] backdrop-blur-2xl border border-white/10 hover:border-fuchsia-500/60 rounded-3xl p-8 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_0_45px_rgba(217,70,239,0.3)] flex flex-col items-center text-center space-y-4"
            >
              <div className="w-20 h-20 rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-[0_0_20px_rgba(217,70,239,0.2)]">
                <svg className="w-10 h-10 text-fuchsia-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-slate-100 group-hover:text-fuchsia-300 transition-colors">Iris</h3>
                <p className="text-xs font-semibold tracking-wider text-fuchsia-400/90 uppercase mt-1">Graphic Designer</p>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed font-light">
                Specialized in visual asset generation, aesthetic layouts, color theory, design tokens, and unbranded HD visual graphics.
              </p>
            </div>

          </div>
        </div>
      )}

      {/* SCREEN 2: WORKSPACE */}
      {activeScreen === 'workspace' && (
        <div className="relative max-w-5xl mx-auto p-6 space-y-10 z-10 pb-32">
          
          <div className="flex justify-between items-center pt-6 border-b border-white/10 pb-6">
            <button 
              onClick={() => setActiveScreen('selection')}
              className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition-colors bg-white/5 px-4 py-2 rounded-xl border border-white/10 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
              <span>Switch Specialist</span>
            </button>

            <div className="flex items-center space-x-3">
              <Prism3DLogo size={36} />
              <span className="text-xl font-serif italic text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 to-fuchsia-200">Prism AI</span>
            </div>
          </div>

          <div className="bg-white/[0.02] backdrop-blur-2xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] flex flex-col md:flex-row items-center space-y-6 md:space-y-0 md:space-x-8">
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center shrink-0 border ${selectedProfile === 'developer' ? 'bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.2)]' : 'bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-400 shadow-[0_0_20px_rgba(217,70,239,0.2)]'}`}>
              {selectedProfile === 'developer' ? (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
              ) : (
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              )}
            </div>

            <div className="space-y-2 text-center md:text-left">
              <div className="flex flex-col md:flex-row md:items-center space-y-1 md:space-y-0 md:space-x-3">
                <h2 className="text-3xl font-bold text-slate-100">
                  {selectedProfile === 'developer' ? 'Ethan' : 'Iris'}
                </h2>
                <span className={`text-xs font-semibold tracking-wider uppercase px-3 py-1 rounded-full border ${selectedProfile === 'developer' ? 'bg-sky-500/10 border-sky-500/30 text-sky-400' : 'bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-400'}`}>
                  {selectedProfile === 'developer' ? 'Full-Stack Developer' : 'Graphic Designer'}
                </span>
              </div>
              <p className="text-sm text-slate-300 font-light leading-relaxed">
                {selectedProfile === 'developer' 
                  ? "Hello, I am Ethan! I handle technical software architecture, full-stack directory flowcharts, React/Next.js frontend code, and FastAPI backends. What would you like to develop today?"
                  : "Hello, I am Iris! I specialize in visual design, graphic generation, color palettes, and visual concept editing. What creative vision would you like to synthesize today?"
                }
              </p>
            </div>
          </div>

          <div className="space-y-4 max-w-4xl mx-auto relative group">
            <div className={`absolute -inset-1 bg-gradient-to-r ${selectedProfile === 'developer' ? 'from-sky-500 via-indigo-500 to-purple-500' : 'from-fuchsia-500 via-pink-500 to-rose-500'} rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000`} />
            <div className="relative">
              <textarea
                rows={4}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={selectedProfile === 'developer' ? "e.g., Build a complete chess web app with move validation and board state..." : "e.g., Generate a high-definition futuristic cybernetic lion poster..."}
                className="w-full p-6 bg-[#0a0f1c]/90 backdrop-blur-xl border border-white/10 rounded-2xl text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none font-medium text-base shadow-inner transition-all"
              />
              <div className="absolute bottom-4 right-4">
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className={`px-8 py-3 bg-gradient-to-r ${selectedProfile === 'developer' ? 'from-sky-600 via-indigo-600 to-purple-600 hover:from-sky-500 hover:to-purple-500 shadow-[0_0_25px_rgba(56,189,248,0.3)]' : 'from-fuchsia-600 via-pink-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500 shadow-[0_0_25px_rgba(217,70,239,0.3)]'} disabled:opacity-50 text-white font-bold rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 flex items-center space-x-2 cursor-pointer`}
                >
                  <span>{loading ? 'Synthesizing...' : 'Execute Request'}</span>
                  {!loading && (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {result && (
            <div className="space-y-12 pt-8 max-w-4xl mx-auto animate-fade-in">
              <div className="bg-gradient-to-br from-indigo-900/20 to-fuchsia-900/10 p-8 rounded-3xl border border-white/10 backdrop-blur-md shadow-2xl relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${selectedProfile === 'developer' ? 'from-sky-500 to-indigo-500' : 'from-fuchsia-500 to-rose-500'}`} />
                <h2 className="text-xs font-black text-indigo-400 uppercase tracking-[0.2em] mb-4 flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Executive Summary
                </h2>
                <p className="text-slate-300 leading-relaxed text-base whitespace-pre-wrap font-light">{formatText(result.summary)}</p>
              </div>

              {/* Renders Directory Flowchart ONLY for Ethan (Developer) */}
              {result.file_structure && selectedProfile === 'developer' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 pl-2">Project Directory Flowchart</h3>
                  <pre className="bg-[#050b14]/80 p-8 rounded-2xl border border-white/5 text-sky-300/90 text-sm font-mono overflow-x-auto whitespace-pre backdrop-blur-xl shadow-lg ring-1 ring-white/5">
                    {formatText(result.file_structure)}
                  </pre>
                </div>
              )}

              {/* Renders Developer Code Blocks ONLY for Ethan */}
              {renderCodeBlocks("Frontend Architecture", result.frontend_files, "text-sky-400")}
              {renderCodeBlocks("Backend Architecture", result.backend_files, "text-emerald-400")}
              
              {/* Renders Visual Assets for Iris */}
              {renderCodeBlocks("Visual Assets", result.graphic_files, "text-fuchsia-400")}
            </div>
          )}

        </div>
      )}

    </div>
  );
}