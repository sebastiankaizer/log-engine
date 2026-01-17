"use client";
import React, { useEffect, useState, useMemo } from 'react';
import { Terminal, Activity, Server, AlertCircle, Filter } from 'lucide-react';

interface LogEntry {
  service_name: string;
  level: string;
  message: string;
  latency_ms: number;
  timestamp: string;
}

export default function Dashboard() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [status, setStatus] = useState('Connecting...');
  const [totalCaptured, setTotalCaptured] = useState(0);
  const [filterLevel, setFilterLevel] = useState<string>('ALL');

  useEffect(() => {
    // 1. AMBIL HISTORY DAN TOTAL ASLI DARI INFLUXDB
    fetch('/api/logs')
      .then(res => res.json())
      .then(data => {
        if (data.history && Array.isArray(data.history)) {
          const formattedHistory = data.history.map((item: any) => ({
            service_name: item.service_name,
            level: item.level,
            message: item.message,
            latency_ms: item.latency_ms,
            timestamp: item._time
          }));
          setLogs(formattedHistory);
          // Mengambil angka total dari database agar tidak reset saat refresh
          setTotalCaptured(data.total || 0);
        }
      })
      .catch(err => console.error("History fetch failed:", err));

    // 2. KONEKSI WEBSOCKET UNTUK UPDATE REAL-TIME
    const socket = new WebSocket('ws://localhost:8080/ws');
    
    socket.onopen = () => setStatus('Live');
    
    socket.onmessage = (event) => {
      const newLog = JSON.parse(event.data);
      
      // Update List tampilan (Buffer 100 baris)
      setLogs((prev) => [newLog, ...prev].slice(0, 100));
      
      // Update Counter secara live (inkremental)
      setTotalCaptured((prev) => prev + 1);
    };

    socket.onclose = () => setStatus('Disconnected');

    return () => socket.close();
  }, []);

  // Memproses filter pada client-side memory
  const filteredLogs = useMemo(() => {
    if (filterLevel === 'ALL') return logs;
    return logs.filter(log => log.level === filterLevel);
  }, [logs, filterLevel]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-8 font-mono">
      {/* Header & Filter Controls */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 border-b border-slate-800 pb-6 gap-4">
        <div className="flex items-center gap-3">
          <Terminal className="text-blue-500" size={32} />
          <div>
            <h1 className="text-2xl font-bold tracking-tighter text-white">LOG_ENGINE // CORE</h1>
            <p className="text-[10px] text-slate-500">REAL-TIME DISTRIBUTED MONITORING</p>
          </div>
        </div>
        
        <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 shadow-inner">
          {['ALL', 'INFO', 'ERROR', 'FATAL'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setFilterLevel(lvl)}
              className={`px-4 py-1.5 rounded-md text-[11px] font-black transition-all ${
                filterLevel === lvl 
                ? 'bg-blue-600 text-white shadow-lg' 
                : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 border border-slate-700 shadow-xl">
          <div className={`w-2 h-2 rounded-full ${status === 'Live' ? 'bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]' : 'bg-red-500'}`} />
          <span className="text-[10px] font-black uppercase tracking-widest">{status}</span>
        </div>
      </div>

      {/* Stats Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-slate-900/50 p-5 rounded-xl border border-slate-800 backdrop-blur-sm flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 rounded-lg"><Server className="text-purple-400" size={20} /></div>
          <div><p className="text-[10px] text-slate-500 uppercase font-bold">Services</p><p className="text-2xl font-black text-white">4 ACTIVE</p></div>
        </div>
        <div className="bg-slate-900/50 p-5 rounded-xl border border-slate-800 backdrop-blur-sm flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-lg"><Activity className="text-blue-400" size={20} /></div>
          <div><p className="text-[10px] text-slate-500 uppercase font-bold">Filter Level</p><p className="text-2xl font-black text-blue-400">{filterLevel}</p></div>
        </div>
        <div className="bg-slate-900/50 p-5 rounded-xl border border-slate-800 backdrop-blur-sm flex items-center gap-4">
          <div className="p-3 bg-orange-500/10 rounded-lg"><AlertCircle className="text-orange-400" size={20} /></div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase font-bold">Total Persistent Logs</p>
            <p className="text-2xl font-black text-white">{totalCaptured.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Terminal Output */}
      <div className="bg-black rounded-xl border border-slate-800 overflow-hidden shadow-2xl ring-1 ring-slate-800">
        <div className="bg-slate-900 px-5 py-3 border-b border-slate-800 text-[10px] font-black text-slate-500 flex justify-between items-center uppercase tracking-widest">
          <div className="flex items-center gap-3">
            <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-ping"></span>
            <span>Stream Buffer: {filteredLogs.length} Entries</span>
          </div>
          <div className="flex gap-4">
            <span className="text-slate-700">Port: 8080</span>
            <span className="text-blue-600">Protocol: WebSocket</span>
          </div>
        </div>
        
        <div className="h-[600px] overflow-y-auto p-4 space-y-1 scrollbar-thin scrollbar-thumb-slate-800">
          {filteredLogs.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-700">
              <Activity className="mb-2 opacity-20" size={48} />
              <p className="italic">No logs match the current filter criteria...</p>
            </div>
          )}
          
          {filteredLogs.map((log, i) => (
            <div key={i} className="group flex gap-4 text-[12px] py-1 px-3 rounded hover:bg-slate-900/50 transition-colors border-l-2 border-transparent hover:border-blue-600">
              <span className="text-slate-600 font-medium tabular-nums shrink-0">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
              <span className={`font-black w-14 text-[9px] px-1 py-0.5 rounded text-center shrink-0 self-center ${
                log.level === 'ERROR' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 
                log.level === 'FATAL' ? 'bg-red-600 text-white' : 
                'bg-green-500/10 text-green-500 border border-green-500/20'
              }`}>
                {log.level}
              </span>
              <span className="text-blue-400 w-36 truncate font-bold shrink-0">{log.service_name}</span>
              <span className="flex-1 text-slate-400 truncate group-hover:text-slate-200 transition-colors italic">
                {log.message}
              </span>
              <span className={`text-right w-16 tabular-nums font-bold ${log.latency_ms > 1000 ? 'text-red-500' : 'text-slate-600'}`}>
                {log.latency_ms}ms
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}