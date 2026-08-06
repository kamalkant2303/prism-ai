'use client';

import React, { useState } from 'react';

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

const ShadyPrismLogo = () => (
  <svg width="72" height="72" viewBox="0 0 100 100" fill="none" className="drop-shadow-[0_0_20px_rgba(99,102,241,0.6)]">
    <defs>
      <linearGradient id="prismBase" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e1b4b" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
      <linearGradient id="prismReflect" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#6366f1" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#ec4899" stopOpacity="0.9" />
      </linearGradient>
    </defs>
    <path d="M50 10 L12 80 L50 74 Z" fill="#1e1b4b" stroke="#4338ca" strokeWidth="1.5" />
    <path d="M50 10 L50 74 L88 80 Z" fill="url(#prismBase)" stroke="#6366f1" strokeWidth="1.5" />
    <path d="M50 10 L32 77 L68 77 Z" fill="url(#prismReflect)" opacity="0.85" />
  </svg>
);

export default function RoleAgentUI() {
  const [selectedRole, setSelectedRole] = useState('developer');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AgentResponse | null>(null);

  // Helper function to replace literal '\n' text sequences with real multi-line newlines
  const formatText = (text: string) => {
    if (!text) return '';
    return text.replace(/\\n/g, '\n');
  };

  const handleSubmit = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('http://localhost:8000/api/v1/agent/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: selectedRole, query }),
      });
      
      const data = await res.json();
      
      if (!res.ok || data.detail) {
        setResult({
          role: selectedRole,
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
        role: selectedRole,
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
      <div className="space-y-4 pt-4">
        <h3 className={`text-xs font-bold uppercase tracking-wider ${color} border-b border-slate-800 pb-2`}>{title}</h3>
        {blocks.map((art, idx) => (
          <div key={idx} className="bg-[#0d1117] rounded-xl overflow-hidden border border-slate-800 shadow-lg">
            <div className="bg-slate-900 px-4 py-2 text-xs font-mono text-slate-400 flex justify-between border-b border-slate-800">
              <span>{art.filename}</span>
              <span className="uppercase text-slate-500">{art.language === 'image' ? 'IMAGE' : art.language}</span>
            </div>
            
            {art.language === 'image' || (art.language === 'markdown' && art.code.includes('![Generated Graphic')) ? (
              <div className="p-4 flex flex-col items-center bg-[#0a0d14]">
                <img 
                  src={art.language === 'image' ? art.code : art.code.match(/!\[.*?\]\((.*)\)/)?.[1]} 
                  alt="Design Output" 
                  className="rounded-lg max-w-full shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-slate-800" 
                  loading="lazy"
                />
              </div>
            ) : (
              <pre className="p-4 text-sm font-mono text-emerald-400 overflow-x-auto whitespace-pre">
                <code>{formatText(art.code)}</code>
              </pre>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8 bg-slate-950 text-slate-100 min-h-screen font-sans">
      <div className="flex flex-col items-center justify-center text-center py-6 border-b border-slate-800/80 space-y-3">
        <ShadyPrismLogo />
        <h1 className="text-5xl font-serif italic tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 via-purple-300 to-pink-300">
          Prism AI
        </h1>
        <p className="text-sm text-slate-400 italic">Advanced Full-Stack & Design Architecture Engine</p>
        
        <div className="pt-3 flex items-center space-x-3">
          <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">Profile:</span>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="bg-slate-900 text-indigo-300 border border-indigo-500/40 rounded-lg px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="developer">Full-Stack Developer</option>
            <option value="graphic_designer">Graphic Designer</option>
          </select>
        </div>
      </div>

      <div className="space-y-3 max-w-4xl mx-auto">
        <textarea
          rows={4}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={selectedRole === 'developer' ? "e.g., Build a complete chess web app with move validation and board state..." : "e.g., Design a dark-mode cyberpunk landing page graphic..."}
          className="w-full p-4 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
        />
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-8 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:bg-slate-800 text-white font-semibold rounded-xl transition-all cursor-pointer"
          >
            {loading ? 'Executing Request...' : 'Execute Request'}
          </button>
        </div>
      </div>

      {result && (
        <div className="space-y-8 pt-6 border-t border-slate-800/80 max-w-4xl mx-auto pb-20">
          
          <div className="bg-slate-900/50 p-5 rounded-xl border border-slate-800">
            <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Explanation & Summary</h2>
            <p className="text-slate-300 leading-relaxed text-sm whitespace-pre-wrap">{formatText(result.summary)}</p>
          </div>

          {result.file_structure && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Project Directory Flowchart</h3>
              <pre className="bg-[#0d1117] p-5 rounded-xl border border-slate-800 text-indigo-300 text-sm font-mono overflow-x-auto whitespace-pre">
                {formatText(result.file_structure)}
              </pre>
            </div>
          )}

          {renderCodeBlocks("Frontend Architecture", result.frontend_files, "text-sky-400")}
          {renderCodeBlocks("Backend Architecture", result.backend_files, "text-emerald-400")}
          {renderCodeBlocks("Visual Assets", result.graphic_files, "text-pink-400")}

        </div>
      )}
    </div>
  );
}