"use client";

import React, { 
  useState, 
  useEffect, 
  Suspense, 
  useRef 
} from 'react';
import { 
  useSearchParams, 
  useRouter 
} from 'next/navigation';
import Link from 'next/link';
import { 
  Group, 
  Panel, 
  Separator 
} from 'react-resizable-panels';
import Editor from '@monaco-editor/react';
import { supabase } from '@/lib/supabase';
import { 
  MessageSquare, 
  Terminal, 
  FileCode2, 
  Play, 
  Plus, 
  Send, 
  X, 
  ChevronDown, 
  User, 
  Menu, 
  Loader2, 
  Trash2, 
  Edit2, 
  Download, 
  Layout, 
  Database, 
  Palette, 
  FileText, 
  Globe, 
  CheckSquare, 
  Square, 
  Sun, 
  Moon, 
  Monitor,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Info
} from 'lucide-react';

const boilerplates: Record<string, string> = {
  javascript: "console.log('Hello from JS!');\n// document.body.style.backgroundColor = '#1a1a1a';",
  python: "print('Hello, CodeStream!')",
  sql: "-- Write SQL queries\nCREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT);\nINSERT INTO users (name) VALUES ('Manvendra');\nSELECT * FROM users;",
  cpp: "#include <iostream>\n\nint main() {\n    std::cout << \"Hello World!\\n\";\n    return 0;\n}",
  java: "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello World\");\n    }\n}",
  html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>My Preview</title>\n  <link rel=\"stylesheet\" href=\"styles.css\">\n</head>\n<body>\n  <h1>Hello from the Web Preview! 🚀</h1>\n  <p>Edit this HTML, check styles.css, and press F5.</p>\n  <script src=\"script.js\"></script>\n</body>\n</html>",
  css: "body {\n  font-family: sans-serif;\n  text-align: center;\n  margin-top: 50px;\n  background-color: #0a0a0a;\n  color: white;\n}\nh1 {\n  color: #4f46e5;\n}",
  typescript: "const greeting: string = 'Hello World';\nconsole.log(greeting);"
};

const supportedLanguages = [
  "python", 
  "cpp", 
  "javascript", 
  "html", 
  "css", 
  "java", 
  "typescript", 
  "sql"
];

// Smart parser to extract the exact 11-character video ID
const getYouTubeVideoId = (url: string) => {
  if (!url) return '';
  if (url.includes('<iframe')) {
    const match = url.match(/src=["'](.*?)["']/);
    if (match && match[1]) url = match[1];
  }
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = url.match(regex);
  return match ? match[1] : '';
};

const getFileIcon = (filename: string) => {
  if (filename.endsWith('.py')) return <FileCode2 size={14} className="text-yellow-400" />;
  if (filename.endsWith('.js') || filename.endsWith('.ts')) return <FileCode2 size={14} className="text-yellow-300" />;
  if (filename.endsWith('.cpp') || filename.endsWith('.c')) return <FileCode2 size={14} className="text-blue-400" />;
  if (filename.endsWith('.html')) return <Layout size={14} className="text-orange-400" />;
  if (filename.endsWith('.css')) return <Palette size={14} className="text-blue-300" />;
  if (filename.endsWith('.sql')) return <Database size={14} className="text-purple-400" />;
  return <FileText size={14} className="text-slate-400" />;
}

function WorkspaceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showMobileWarning, setShowMobileWarning] = useState(true);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  
  const [terminalOutput, setTerminalOutput] = useState("$ Waiting for code execution...");
  const [htmlPreviewContent, setHtmlPreviewContent] = useState("");
  const [activeBottomPanel, setActiveBottomPanel] = useState<"terminal" | "preview">("terminal");

  const [notes, setNotes] = useState('');
  const [user, setUser] = useState<any>(null);

  // --- MODERN UI STATES ---
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showSaveNotesModal, setShowSaveNotesModal] = useState(false);
  const [noteTitleInput, setNoteTitleInput] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<{table: string, id: string, title: string} | null>(null);

  const [renamingFile, setRenamingFile] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [fileContextMenu, setFileContextMenu] = useState<{name: string, x: number, y: number} | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Modal States
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [hideWelcomeChecked, setHideWelcomeChecked] = useState(false);
  
  const [showNewFileModal, setShowNewFileModal] = useState(false);
  const [newFileNameInput, setNewFileNameInput] = useState("");
  const newFileInputRef = useRef<HTMLInputElement>(null);

  const [isNotesHistoryOpen, setIsNotesHistoryOpen] = useState(false);
  const [notesHistoryList, setNotesHistoryList] = useState<any[]>([]);
  
  const [isChatHistoryOpen, setIsChatHistoryOpen] = useState(false);
  const [chatHistoryList, setChatHistoryList] = useState<any[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  // Video History State
  const [isVideoHistoryOpen, setIsVideoHistoryOpen] = useState(false);
  const [videoHistoryList, setVideoHistoryList] = useState<{url: string, title: string, date: string}[]>([]);

  const [chatInput, setChatInput] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: string, content: string}[]>([
    { role: 'ai', content: "Hello! I can see your code. How can I help you today?" }
  ]);

  const [files, setFiles] = useState<{ [key: string]: { name: string, language: string, value: string } }>({
    "index.html": { name: "index.html", language: "html", value: boilerplates["html"] },
    "styles.css": { name: "styles.css", language: "css", value: boilerplates["css"] },
    "script.js": { name: "script.js", language: "javascript", value: boilerplates["javascript"] },
    "main.py": { name: "main.py", language: "python", value: boilerplates["python"] }
  });

  const [activeFileName, setActiveFileName] = useState("index.html");
  const activeFile = files[activeFileName];

  // --- HELPERS ---
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    showToast("Signed out successfully", "info");
    router.push('/');
  };

  // Initialize App, Theme & Welcome Modal
  useEffect(() => {
    const hideWelcome = localStorage.getItem('hideCodeStreamWelcome');
    if (!hideWelcome) {
      setShowWelcomeModal(true);
    }
    const savedVideos = JSON.parse(localStorage.getItem('videoHistory') || '[]');
    setVideoHistoryList(savedVideos);

    const savedTheme = localStorage.getItem('codeStreamTheme');
    if (savedTheme === 'light') setIsDarkMode(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5') {
        e.preventDefault(); 
        document.getElementById('run-code-btn')?.click(); 
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    localStorage.setItem('codeStreamTheme', newTheme ? 'dark' : 'light');
  };

  useEffect(() => {
    if (showNewFileModal && newFileInputRef.current) {
      newFileInputRef.current.focus();
    }
  }, [showNewFileModal]);

  useEffect(() => {
    const handleClickOutside = () => {
      setFileContextMenu(null);
      setIsProfileOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    if (renamingFile && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [renamingFile]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setUser(session?.user ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  // Fetch true title using noembed and update video history
  useEffect(() => {
    async function fetchInitialNotes() {
      if (!user) return;
      const { data, error } = await supabase.from('notes').select('content').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(1).single();
      if (data && !error) setNotes(data.content);
    }
    
    async function processVideoUrl() {
      const urlParam = searchParams.get('video');
      if (urlParam) {
        const decodedUrl = decodeURIComponent(urlParam);
        const extractedId = getYouTubeVideoId(decodedUrl);
        const finalUrl = extractedId ? `https://www.youtube.com/embed/${extractedId}` : decodedUrl;
        
        setVideoUrl(finalUrl);
        
        const history = JSON.parse(localStorage.getItem('videoHistory') || '[]');
        if (!history.some((v: any) => v.url === finalUrl)) {
          
          let realTitle = extractedId ? `YouTube Video (${extractedId})` : "External Video";
          
          // Fetch the real YouTube title!
          if (extractedId) {
            try {
              const res = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${extractedId}`);
              const data = await res.json();
              if (data.title) realTitle = data.title;
            } catch (e) {
              console.error("Failed to fetch real title");
            }
          }

          const newHistory = [{ 
            url: finalUrl, 
            title: realTitle, 
            date: new Date().toISOString() 
          }, ...history].slice(0, 15);
          
          localStorage.setItem('videoHistory', JSON.stringify(newHistory));
          setVideoHistoryList(newHistory);
        }
      }
    }

    processVideoUrl();
    fetchInitialNotes();
  }, [searchParams, user]);

  const closeWelcomeModal = () => {
    if (hideWelcomeChecked) {
      localStorage.setItem('hideCodeStreamWelcome', 'true');
    }
    setShowWelcomeModal(false);
  }

  // --- Terminal CTRL+A Handler ---
  const handleTerminalSelectAll = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault(); 
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(e.currentTarget);
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  };

  async function fetchNotesHistory() {
    if (!user) return;
    const { data } = await supabase.from('notes').select('id, title, updated_at, content').eq('user_id', user.id).order('updated_at', { ascending: false });
    if (data) setNotesHistoryList(data);
  }

  async function fetchChatHistory() {
    if (!user) return;
    const { data } = await supabase.from('chat_history').select('id, title, updated_at, messages').eq('user_id', user.id).order('updated_at', { ascending: false });
    if (data) setChatHistoryList(data);
  }

  async function confirmDelete() {
    if (!deleteConfirm) return;
    const { table, id } = deleteConfirm;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (!error) {
      showToast("Deleted permanently", "info");
      if (table === 'notes') fetchNotesHistory();
      if (table === 'chat_history') fetchChatHistory();
      if (activeChatId === id) setActiveChatId(null);
    } else {
      showToast("Delete failed", "error");
    }
    setDeleteConfirm(null);
  }

  const deleteVideoHistory = (url: string) => {
    const newHistory = videoHistoryList.filter(v => v.url !== url);
    localStorage.setItem('videoHistory', JSON.stringify(newHistory));
    setVideoHistoryList(newHistory);
    showToast("Cleared from history", "info");
  }

  async function handleSaveNotesSubmit() {
    if (!user) return showToast("Log in to save notes", "error");
    if (!noteTitleInput.trim()) return showToast("Title is required", "error");
    
    const { error } = await supabase.from('notes').insert({ 
      user_id: user.id, 
      title: noteTitleInput, 
      content: notes, 
      updated_at: new Date().toISOString() 
    });
    
    if (!error) {
      showToast("Notes synced to cloud!", "success");
      fetchNotesHistory();
      setShowSaveNotesModal(false);
    } else {
      showToast("Failed to save notes", "error");
    }
  }

  async function handleSendMessage() {
    if (!chatInput.trim()) return;
    const userMessage = chatInput;
    setChatInput(""); 
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsAiTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage, 
          code: activeFile.value, 
          language: activeFile.language, 
          userId: user?.id, 
          chatId: activeChatId 
        }),
      });
      const data = await response.json();
      setChatMessages(prev => [...prev, { role: 'ai', content: data.reply || "Error reading backend response." }]);
      if (user) fetchChatHistory();
    } catch (e) {
      showToast("AI connection error", "error");
    } finally {
      setIsAiTyping(false);
    }
  }

  async function executeCode() {
    setIsRunning(true);
    
    const hasHtmlFile = Object.values(files).some(f => f.language === 'html');
    const isFrontend = activeFile.language === 'html' || activeFile.language === 'css' || (activeFile.language === 'javascript' && hasHtmlFile);

    if (isFrontend) {
      let entryHtml = activeFile.language === 'html' 
        ? activeFile.value 
        : (Object.values(files).find(f => f.name === 'index.html' || f.language === 'html')?.value || "<body>No HTML file found to run this CSS/JS.</body>");

      let bundledHtml = entryHtml.replace(/<link[^>]*href=["']([^"']+)["'][^>]*>/gi, (match, filename) => {
          if (files[filename]) return `<style>${files[filename].value}</style>`;
          return match; 
      });

      bundledHtml = bundledHtml.replace(/<script[^>]*src=["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/gi, (match, filename) => {
          if (files[filename]) return `<script>${files[filename].value}</script>`;
          return match; 
      });

      setTimeout(() => {
        setHtmlPreviewContent(bundledHtml);
        setActiveBottomPanel("preview");
        setIsRunning(false);
      }, 400); 
      return;
    }

    // Backend Execution Logic & Timer
    setActiveBottomPanel("terminal");
    setTerminalOutput("$ Connecting to engine...\n");
    const startTime = performance.now();

    try {
      const response = await fetch('/api/runcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: activeFile.language, code: activeFile.value }),
      });
      
      const data = await response.json();
      const endTime = performance.now();
      const timeTaken = ((endTime - startTime) / 1000).toFixed(2);
      
      const finalOutput = data.output || "$ No output returned.";
      setTerminalOutput(`${finalOutput}\n\n⏱ Execution finished in ${timeTaken}s`);

    } catch (e: any) {
      setTerminalOutput(`$ Network Error: Failed to reach execution backend. Details: ${e.message}`);
    } finally {
      setIsRunning(false);
    }
  }

  const handleDownloadFile = () => {
    const blob = new Blob([activeFile.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.name;
    link.click();
    URL.revokeObjectURL(url);
    showToast("File downloaded", "success");
  };

  const confirmNewFile = () => {
    const name = newFileNameInput.trim();
    if (!name || files[name]) {
      showToast("Invalid or duplicate filename", "error");
      return;
    }
    const ext = name.split('.').pop() || '';
    const langMap: Record<string, string> = { js: 'javascript', py: 'python', sql: 'sql', cpp: 'cpp', html: 'html', css: 'css' };
    const lang = langMap[ext] || 'plaintext';
    setFiles({ ...files, [name]: { name, language: lang, value: boilerplates[lang] || "" } });
    setActiveFileName(name);
    setShowNewFileModal(false);
    setNewFileNameInput("");
    showToast("File created", "success");
  };

  const submitRename = (oldName: string) => {
    const newName = renameValue.trim();
    if (newName && newName !== oldName && !files[newName]) {
      const newFiles = { ...files };
      newFiles[newName] = { ...newFiles[oldName], name: newName };
      delete newFiles[oldName];
      setFiles(newFiles);
      if (activeFileName === oldName) setActiveFileName(newName);
      showToast("File renamed", "info");
    }
    setRenamingFile(null);
  };

  const handleRightClickRename = (fileName: string) => {
    setRenamingFile(fileName);
    setRenameValue(fileName);
    setFileContextMenu(null);
  }

  const handleRightClickDelete = (fileName: string) => {
    setFileContextMenu(null);
    if (Object.keys(files).length === 1) {
      showToast("Cannot delete the only file", "error");
      return;
    }
    setDeleteConfirm({ table: 'local', id: fileName, title: fileName });
  }

  const closeFile = (e: React.MouseEvent, fileName: string) => {
    e.stopPropagation();
    if (Object.keys(files).length === 1) return;
    const newFiles = { ...files };
    delete newFiles[fileName];
    setFiles(newFiles);
    if (activeFileName === fileName) setActiveFileName(Object.keys(newFiles)[0]);
  };

  return (
    <div className={`h-screen w-screen overflow-hidden flex flex-col p-2 gap-2 font-sans relative transition-colors duration-300 ${isDarkMode ? 'bg-[#0a0a0a] text-slate-200' : 'bg-slate-300 text-slate-800'}`}>
      
      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-[1000] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-5 duration-300 ${toast.type === 'error' ? 'bg-red-500 text-white' : toast.type === 'info' ? 'bg-indigo-500 text-white' : 'bg-emerald-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : toast.type === 'error' ? <AlertCircle size={18} /> : <Info size={18} />}
          <span className="text-sm font-bold">{toast.message}</span>
          <X size={14} className="ml-2 cursor-pointer opacity-70" onClick={() => setToast(null)} />
        </div>
      )}

      {/* MOBILE WARNING BANNER */}
      {showMobileWarning && (
        <div className={`md:hidden flex items-center justify-between px-4 py-2 rounded-xl text-xs font-bold shadow-sm shrink-0 ${isDarkMode ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'bg-orange-100 text-orange-700 border border-orange-200'}`}>
          <div className="flex items-center gap-2">
            <Monitor size={14} />
            Desktop recommended for the best experience.
          </div>
          <X size={14} className="cursor-pointer opacity-70 hover:opacity-100" onClick={() => setShowMobileWarning(false)} />
        </div>
      )}

      {/* WELCOME MODAL */}
      {showWelcomeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeWelcomeModal} />
          <div className={`relative border rounded-2xl w-[90%] max-w-lg shadow-2xl p-8 animate-in zoom-in-95 duration-300 ${isDarkMode ? 'bg-[#111] border-slate-800' : 'bg-white border-slate-200'}`}>
            
            {/* THEME TOGGLE INSIDE WELCOME MODAL */}
            <button 
              onClick={(e) => { e.stopPropagation(); toggleTheme(); }} 
              className={`absolute top-6 right-6 p-2 rounded-xl transition-all shadow-sm ${isDarkMode ? 'bg-[#222] text-amber-400 hover:bg-[#333] border border-transparent' : 'bg-slate-50 text-indigo-600 hover:bg-slate-100 border border-slate-200'}`} 
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <h2 className={`text-2xl font-bold mb-2 pr-10 flex items-center gap-3 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <FileCode2 className="text-emerald-500" size={28} />
              Welcome to CodeStream
            </h2>
            <p className={`mb-6 text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Your all-in-one cloud workspace for learning and building.</p>
            
            <div className={`rounded-xl p-5 mb-6 border space-y-4 ${isDarkMode ? 'bg-[#1a1a1a] border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className="flex items-start gap-3">
                <Play className="text-indigo-500 mt-1 shrink-0" size={18} />
                <div>
                  <p className={`font-semibold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Keyboard Shortcut</p>
                  <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Press <kbd className={`border px-1.5 py-0.5 rounded font-mono ${isDarkMode ? 'bg-black border-slate-700 text-indigo-300' : 'bg-white border-slate-300 text-indigo-600'}`}>F5</kbd> anywhere to instantly run your code.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Globe className="text-orange-500 mt-1 shrink-0" size={18} />
                <div>
                  <p className={`font-semibold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Smart Live Bundler</p>
                  <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>HTML, CSS, and JS files automatically combine in the Web Preview tab.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MessageSquare className="text-emerald-500 mt-1 shrink-0" size={18} />
                <div>
                  <p className={`font-semibold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>AI Assistant</p>
                  <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Gemini AI reads your code in real-time. Ask questions with <kbd className={`border px-1 py-0.5 rounded font-mono ${isDarkMode ? 'bg-black border-slate-700' : 'bg-white border-slate-300'}`}>Shift+Enter</kbd> to add new lines.</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-8">
              <div 
                className={`flex items-center gap-2 cursor-pointer transition-colors text-sm ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-black'}`}
                onClick={() => setHideWelcomeChecked(!hideWelcomeChecked)}
              >
                {hideWelcomeChecked ? <CheckSquare className="text-emerald-500" size={18} /> : <Square size={18} />}
                Don't show this again
              </div>
              <button 
                onClick={closeWelcomeModal}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-xl font-semibold transition-all shadow-lg active:scale-95"
              >
                Let's Code!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW FILE MODAL */}
      {showNewFileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowNewFileModal(false)} />
          <div className={`relative border rounded-xl w-80 shadow-2xl p-5 animate-in fade-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#1a1a1a] border-slate-700' : 'bg-white border-slate-200'}`}>
            <h3 className={`font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Create New File</h3>
            <input 
              ref={newFileInputRef}
              value={newFileNameInput}
              onChange={(e) => setNewFileNameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && confirmNewFile()}
              placeholder="e.g., utils.js"
              className={`w-full border rounded-lg px-3 py-2 outline-none mb-5 text-sm transition-colors ${isDarkMode ? 'bg-[#0a0a0a] text-white border-slate-700 focus:border-emerald-500' : 'bg-slate-50 text-slate-900 border-slate-300 focus:border-emerald-500'}`}
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowNewFileModal(false)} className={`px-4 py-2 rounded-lg text-sm transition-colors ${isDarkMode ? 'text-slate-400 hover:bg-[#222]' : 'text-slate-600 hover:bg-slate-100'}`}>Cancel</button>
              <button onClick={confirmNewFile} className="px-4 py-2 rounded-lg text-sm bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* SAVE NOTES MODAL */}
      {showSaveNotesModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSaveNotesModal(false)} />
          <div className={`relative border rounded-2xl w-80 shadow-2xl p-6 animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#1a1a1a] border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
            <h3 className={`font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Save Notes</h3>
            <input 
              value={noteTitleInput} 
              onChange={(e) => setNoteTitleInput(e.target.value)} 
              placeholder="Title..." 
              className={`w-full border rounded-xl px-4 py-2 outline-none mb-6 text-sm transition-all focus:border-emerald-500 ${isDarkMode ? 'bg-[#0a0a0a] text-white border-slate-700' : 'bg-white text-slate-900 border-slate-300'}`} 
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowSaveNotesModal(false)} className="text-sm font-bold text-slate-500 px-4 py-2">Cancel</button>
              <button onClick={handleSaveNotesSubmit} className="bg-emerald-600 text-white px-5 py-2 rounded-xl font-bold shadow-md active:scale-95">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteConfirm(null)} />
          <div className={`relative border rounded-2xl w-80 shadow-2xl p-6 animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#1a1a1a] border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
            <Trash2 className="text-red-500 mb-4 mx-auto" size={32} />
            <h3 className={`font-bold text-center mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Confirm Delete?</h3>
            <p className="text-xs text-center text-slate-500 mb-6 font-medium">Deleting <span className="text-red-400 font-bold">"{deleteConfirm.title}"</span> is permanent.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className={`flex-grow py-2 rounded-xl text-sm font-bold ${isDarkMode ? 'bg-[#222] text-slate-400' : 'bg-slate-200 text-slate-600'}`}>Cancel</button>
              <button 
                onClick={() => {
                  if(deleteConfirm.table === 'local') {
                    const newFiles = { ...files };
                    delete newFiles[deleteConfirm.id];
                    setFiles(newFiles);
                    if (activeFileName === deleteConfirm.id) setActiveFileName(Object.keys(newFiles)[0]);
                    setDeleteConfirm(null);
                    showToast("File deleted", "info");
                  } else {
                    confirmDelete();
                  }
                }} 
                className="flex-grow bg-red-600 text-white py-2 rounded-xl text-sm font-bold active:scale-95 shadow-lg shadow-red-600/20"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER WITH THEME TOGGLE */}
      <header className={`h-14 rounded-2xl border flex items-center px-6 justify-between shrink-0 shadow-sm transition-colors ${isDarkMode ? 'bg-[#141414] border-slate-800' : 'bg-white border-slate-200'}`}>
        <Link href="/" className="flex items-center gap-3 text-emerald-500 font-bold hover:opacity-80 transition-opacity">
          <FileCode2 size={22} />
          <span className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>CodeStream <span className="text-emerald-500">Studio</span></span>
        </Link>
        <div className="flex items-center gap-4">
          <button onClick={toggleTheme} className={`p-2 rounded-xl transition-all shadow-sm ${isDarkMode ? 'bg-[#222] text-amber-400 hover:bg-[#333]' : 'bg-slate-100 text-indigo-600 hover:bg-slate-200 border border-slate-200'}`} title="Toggle Theme">
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          {/* PROFILE / SIGN OUT SECTION */}
          {user && (
            <div className="relative">
              <div 
                onClick={(e) => { e.stopPropagation(); setIsProfileOpen(!isProfileOpen); }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${isDarkMode ? 'bg-[#222] border-slate-700 text-slate-300 hover:border-emerald-500' : 'bg-slate-200 border-slate-300 text-slate-600 hover:border-emerald-600'}`}
              >
                <User size={14} className="text-emerald-500" />
                {user.email}
              </div>
              {isProfileOpen && (
                <div className={`absolute top-10 right-0 z-[100] w-40 border rounded-xl shadow-2xl py-2 animate-in fade-in slide-in-from-top-2 duration-200 ${isDarkMode ? 'bg-[#1a1a1a] border-slate-800' : 'bg-white border-slate-200'}`}>
                  <button onClick={handleSignOut} className="w-full flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-500 hover:bg-red-500/10 transition-colors">
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          )}

          <button 
            id="run-code-btn"
            onClick={executeCode} 
            disabled={isRunning}
            title="Shortcut: F5"
            className={`flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-semibold transition-all active:scale-95 ${isRunning ? "bg-emerald-700/50 text-emerald-300 animate-pulse" : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md"}`}
          >
            {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} fill="currentColor" />} 
            {isRunning ? "Running..." : "Run Code"}
          </button>
          <button 
            onClick={() => setIsChatOpen(!isChatOpen)} 
            className={`p-2.5 rounded-xl transition-all shadow-sm ${isChatOpen ? 'bg-indigo-600 text-white' : isDarkMode ? 'bg-[#222] text-slate-400 hover:bg-[#333]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'}`}
          >
            <MessageSquare size={18} />
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div className="flex-grow overflow-hidden rounded-2xl">
        <Group orientation="horizontal">
          <Panel defaultSize="35%" minSize="20%" className={`rounded-2xl overflow-hidden border flex flex-col transition-colors ${isDarkMode ? 'bg-[#141414] border-slate-800' : 'bg-white border-slate-200'}`}>
            <Group orientation="vertical">
              <Panel defaultSize="50%" className={`relative flex items-center justify-center group/video ${isDarkMode ? 'bg-black' : 'bg-slate-50'}`}>
                
                <button 
                  onClick={() => setIsVideoHistoryOpen(true)}
                  className="absolute top-4 left-4 z-10 p-2 bg-black/60 hover:bg-black/90 rounded-lg backdrop-blur-md text-white border border-white/10 opacity-0 group-hover/video:opacity-100 transition-all duration-300 shadow-xl"
                >
                  <Menu size={18} />
                </button>

                {videoUrl ? (
                  <iframe src={videoUrl} className="absolute inset-0 w-full h-full border-none" allowFullScreen />
                ) : (
                  <div className={`font-medium flex flex-col items-center gap-2 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>
                    <Globe size={32} className="opacity-50" />
                    Video will appear here...
                  </div>
                )}
              </Panel>
              <Separator className={`h-1.5 cursor-row-resize transition-colors ${isDarkMode ? 'bg-[#222] hover:bg-emerald-500' : 'bg-slate-300 hover:bg-emerald-400'}`} />
              <Panel defaultSize="50%" className="p-5 flex flex-col">
                <div className="flex items-center justify-between mb-3 shrink-0">
                  <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center gap-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    <span title="Notes History">
                      <Menu 
                        size={16} 
                        className={`cursor-pointer transition-colors ${isDarkMode ? 'hover:text-emerald-400' : 'hover:text-emerald-600'}`} 
                        onClick={() => {fetchNotesHistory(); setIsNotesHistoryOpen(true);}} 
                      />
                    </span>
                    My Notes
                  </h3>
                  <button 
                    onClick={() => {
                      setNoteTitleInput(`Notes: ${new Date().toLocaleTimeString()}`);
                      setShowSaveNotesModal(true);
                    }} 
                    className={`text-xs px-3 py-1.5 rounded-md transition-colors font-medium ${isDarkMode ? 'bg-[#222] hover:bg-emerald-600 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-emerald-100 text-slate-600 hover:text-emerald-700'}`}
                  >
                    Save Notes
                  </button>
                </div>
                <textarea 
                  className={`flex-grow w-full p-4 rounded-xl border focus:outline-none focus:border-indigo-500 resize-none font-medium transition-colors bg-transparent ${isDarkMode ? 'border-slate-800 text-slate-300' : 'border-slate-300 text-slate-800'}`} 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                />
              </Panel>
            </Group>
          </Panel>

          <Separator className={`w-2 cursor-col-resize mx-1 rounded-full transition-colors ${isDarkMode ? 'bg-transparent hover:bg-emerald-500' : 'bg-transparent hover:bg-emerald-400'}`} />

          <Panel defaultSize={isChatOpen ? "40%" : "65%"} className={`rounded-2xl overflow-hidden border flex flex-col transition-colors ${isDarkMode ? 'bg-[#141414] border-slate-800' : 'bg-white border-slate-200'}`}>
            <Group orientation="vertical">
              <Panel defaultSize="70%" className="flex flex-col">
                <div className={`h-12 flex items-center justify-between border-b px-2 shrink-0 overflow-visible relative transition-colors ${isDarkMode ? 'bg-[#1a1a1a] border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar pt-2">
                    {Object.keys(files).map(fileName => (
                      <div 
                        key={fileName} 
                        onClick={() => setActiveFileName(fileName)} 
                        onDoubleClick={() => handleRightClickRename(fileName)}
                        onContextMenu={(e) => { e.preventDefault(); setFileContextMenu({ name: fileName, x: e.clientX, y: e.clientY }); }}
                        className={`group flex items-center gap-2 px-4 py-2 rounded-t-lg cursor-pointer text-sm font-medium transition-all relative border-b-2 ${activeFileName === fileName ? (isDarkMode ? 'bg-[#1e1e1e] text-emerald-400 border-emerald-500' : 'bg-white text-emerald-600 border-emerald-500') : (isDarkMode ? 'bg-transparent text-slate-400 border-transparent hover:bg-[#222]' : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-200')}`}
                      >
                        {getFileIcon(fileName)}
                        
                        {renamingFile === fileName ? (
                          <input 
                            ref={editInputRef}
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => submitRename(fileName)}
                            onKeyDown={(e) => e.key === 'Enter' && submitRename(fileName)}
                            className={`px-1 border outline-none rounded w-24 ${isDarkMode ? 'bg-black text-white border-indigo-500' : 'bg-white text-black border-indigo-500'}`}
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <span>{fileName}</span>
                        )}
                        
                        {Object.keys(files).length > 1 && renamingFile !== fileName && (
                          <X size={12} className={`opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity ${activeFileName === fileName ? 'opacity-100' : ''}`} onClick={(e) => closeFile(e, fileName)} />
                        )}
                      </div>
                    ))}
                    <button onClick={() => setShowNewFileModal(true)} className={`p-2 mb-2 transition-colors ${isDarkMode ? 'text-slate-400 hover:text-emerald-400' : 'text-slate-500 hover:text-emerald-600'}`}><Plus size={16} /></button>
                  </div>
                  <div className="flex items-center gap-3 mr-2 mb-2">
                    <button onClick={handleDownloadFile} className={`p-1.5 transition-colors ${isDarkMode ? 'text-slate-400 hover:text-emerald-400' : 'text-slate-500 hover:text-emerald-600'}`} title="Download Code to PC">
                      <Download size={14} />
                    </button>
                    <div className="relative">
                      <select 
                        value={activeFile.language} 
                        onChange={(e) => setFiles({ ...files, [activeFileName]: { ...activeFile, language: e.target.value }})}
                        className={`text-[10px] font-bold uppercase tracking-widest outline-none border rounded px-2 py-1 appearance-none cursor-pointer pr-6 transition-colors ${isDarkMode ? 'bg-[#222] text-slate-400 border-slate-700 hover:border-emerald-500' : 'bg-white text-slate-600 border-slate-300 hover:border-emerald-500'}`}
                      >
                        {supportedLanguages.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                      </select>
                      <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500" />
                    </div>
                  </div>
                </div>
                <div className={`flex-grow ${isDarkMode ? 'bg-[#1e1e1e]' : 'bg-white'}`}>
                  <Editor 
                    height="100%" 
                    language={activeFile.language} 
                    theme={isDarkMode ? "vs-dark" : "light"} 
                    value={activeFile.value} 
                    onChange={(v) => setFiles({...files, [activeFileName]: {...activeFile, value: v || ""}})} 
                    options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: 'on', padding: { top: 16 } }}
                  />
                </div>
              </Panel>
              
              <Separator className={`h-1.5 cursor-row-resize transition-colors ${isDarkMode ? 'bg-[#222] hover:bg-emerald-500' : 'bg-slate-300 hover:bg-emerald-400'}`} />
              
              <Panel defaultSize="30%" className={`flex flex-col transition-colors ${isDarkMode ? 'bg-[#0a0a0a]' : 'bg-white'}`}>
                <div className={`flex items-center justify-between border-b shrink-0 pr-4 transition-colors ${isDarkMode ? 'bg-[#141414] border-slate-800 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-600'}`}>
                  <div className="flex items-center">
                    <button onClick={() => setActiveBottomPanel("terminal")} className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest flex items-center border-b-2 transition-colors ${activeBottomPanel === 'terminal' ? (isDarkMode ? 'border-emerald-500 text-emerald-400 bg-[#1e1e1e]' : 'border-emerald-500 text-emerald-600 bg-white') : 'border-transparent hover:text-slate-400'}`}>
                      <Terminal size={12} className="mr-2" /> Terminal
                    </button>
                    <button onClick={() => setActiveBottomPanel("preview")} className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest flex items-center border-b-2 transition-colors ${activeBottomPanel === 'preview' ? (isDarkMode ? 'border-orange-500 text-orange-400 bg-[#1e1e1e]' : 'border-orange-500 text-orange-600 bg-white') : 'border-transparent hover:text-slate-400'}`}>
                      <Globe size={12} className="mr-2" /> Web Preview
                    </button>
                  </div>
                  
                  <button 
                    onClick={executeCode} 
                    disabled={isRunning} 
                    className={`flex items-center gap-1.5 px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors active:scale-95 ${isDarkMode ? 'bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400' : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-700'}`}
                  >
                    {isRunning ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} fill="currentColor" />} 
                    {isRunning ? 'Running...' : 'Run Code'}
                  </button>
                </div>

                <div className="flex-grow relative overflow-hidden">
                  {activeBottomPanel === "terminal" ? (
                    <div 
                      tabIndex={0} 
                      onKeyDown={handleTerminalSelectAll} 
                      className={`absolute inset-0 p-4 font-mono text-sm overflow-y-auto whitespace-pre-wrap outline-none focus:bg-emerald-500/5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}
                    >
                      {terminalOutput}
                    </div>
                  ) : (
                    <iframe srcDoc={htmlPreviewContent} className="absolute inset-0 w-full h-full bg-white border-none" title="Web Preview" />
                  )}
                </div>
              </Panel>
            </Group>
          </Panel>

          {/* AI CHAT PANEL */}
          {isChatOpen && (
            <>
              <Separator className={`w-2 cursor-col-resize mx-1 rounded-full transition-colors ${isDarkMode ? 'bg-transparent hover:bg-indigo-500' : 'bg-transparent hover:bg-indigo-400'}`} />
              <Panel defaultSize="25%" className={`rounded-2xl border flex flex-col transition-colors ${isDarkMode ? 'bg-[#141414] border-slate-800' : 'bg-white border-slate-300'}`}>
                <div className={`h-14 border-b flex items-center justify-between px-5 font-bold transition-colors ${isDarkMode ? 'bg-[#1a1a1a] border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                  <span>AI Assistant</span>
                  <div className="flex items-center gap-3">
                    <span title="Chat History">
                      <Menu 
                        size={16} 
                        className={`cursor-pointer transition-colors ${isDarkMode ? 'text-slate-400 hover:text-indigo-400' : 'text-slate-500 hover:text-indigo-600'}`} 
                        onClick={() => {fetchChatHistory(); setIsChatHistoryOpen(true);}} 
                      />
                    </span>
                    <span title="Close Chat">
                      <X 
                        size={18} 
                        className={`cursor-pointer transition-colors ${isDarkMode ? 'text-slate-400 hover:text-red-400' : 'text-slate-500 hover:text-red-500'}`} 
                        onClick={() => setIsChatOpen(false)} 
                      />
                    </span>
                  </div>
                </div>
                <div className="flex-grow p-5 text-sm space-y-4 overflow-y-auto scroll-smooth">
                  {chatMessages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`p-3 rounded-2xl max-w-[85%] leading-relaxed shadow-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : (isDarkMode ? 'bg-[#222] border border-slate-800 text-slate-300 rounded-tl-none' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none')}`}>
                        {m.content}
                      </div>
                    </div>
                  ))}
                  {isAiTyping && (
                    <div className="flex justify-start">
                      <div className={`p-3 rounded-2xl rounded-tl-none flex gap-2 items-center italic ${isDarkMode ? 'bg-[#222] border border-slate-800 text-slate-400' : 'bg-white border border-slate-200 text-slate-500'}`}>
                        <Loader2 size={12} className="animate-spin" /> Gemini is thinking...
                      </div>
                    </div>
                  )}
                </div>
                
                {/* NEW TEXTAREA INPUT FOR SHIFT+ENTER */}
                <div className={`p-4 border-t flex gap-2 items-end transition-colors ${isDarkMode ? 'bg-[#1a1a1a] border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <textarea 
                    className={`flex-grow rounded-xl p-2.5 text-sm outline-none transition-all shadow-inner resize-none bg-transparent ${isDarkMode ? 'border-slate-700 text-white' : 'border-slate-300 text-slate-900'}`}
                    placeholder="Ask about your code..."
                    value={chatInput} 
                    onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) { 
                        e.preventDefault(); 
                        handleSendMessage(); 
                      }
                    }}
                    rows={chatInput.split('\n').length > 1 ? Math.min(chatInput.split('\n').length, 4) : 1}
                    style={{ minHeight: '40px' }}
                  />
                  <button onClick={handleSendMessage} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white transition-colors shadow-md h-[40px] shrink-0"><Send size={18} /></button>
                </div>
              </Panel>
            </>
          )}
        </Group>
      </div>

      {/* CONTEXT MENU */}
      {fileContextMenu && (
        <div 
          className={`fixed z-50 border rounded-lg shadow-2xl py-1 w-36 overflow-hidden animate-in fade-in zoom-in duration-100 ${isDarkMode ? 'bg-[#1e1e1e] border-slate-700' : 'bg-white border-slate-200'}`}
          style={{ top: fileContextMenu.y, left: fileContextMenu.x }}
        >
          <button onClick={() => handleRightClickRename(fileContextMenu.name)} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${isDarkMode ? 'text-slate-300 hover:bg-indigo-600 hover:text-white' : 'text-slate-700 hover:bg-indigo-100'}`}><Edit2 size={14} /> Rename</button>
          <button onClick={() => handleRightClickDelete(fileContextMenu.name)} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 border-t ${isDarkMode ? 'text-red-400 hover:bg-red-500 hover:text-white border-slate-800' : 'text-red-500 hover:bg-red-50 border-slate-100'}`}><Trash2 size={14} /> Delete</button>
        </div>
      )}

      {/* SLIDE-IN MENUS */}
      {[ 
        {open: isNotesHistoryOpen, set: setIsNotesHistoryOpen, list: notesHistoryList, title: "Notes History", type: "notes"},
        {open: isChatHistoryOpen, set: setIsChatHistoryOpen, list: chatHistoryList, title: "Chat History", type: "chat"},
        {open: isVideoHistoryOpen, set: setIsVideoHistoryOpen, list: videoHistoryList, title: "Recently Watched", type: "video"}
      ].map((menu, idx) => menu.open && (
        <div key={idx} className={`fixed inset-0 z-50 flex ${idx === 1 ? 'justify-end' : ''}`}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => menu.set(false)} />
          <div className={`relative w-85 border-${idx === 1 ? 'l' : 'r'} h-full flex flex-col shadow-2xl animate-in ${idx === 1 ? 'slide-in-from-right' : 'slide-in-from-left'} duration-300 ${isDarkMode ? 'bg-[#111] border-slate-800 text-white' : 'bg-slate-100 border-slate-300 text-slate-900'}`}>
            <div className={`h-16 border-b flex items-center justify-between px-6 ${isDarkMode ? 'bg-[#181818] border-slate-800' : 'bg-white border-slate-200'}`}>
              <h2 className={`font-bold text-lg ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{menu.title}</h2>
              <X size={20} className="cursor-pointer hover:text-red-500 transition-colors text-slate-400" onClick={() => menu.set(false)} />
            </div>
            <div className="flex-grow overflow-y-auto p-5 space-y-4">
              {menu.list.length === 0 ? (
                <div className="text-center py-10 text-slate-500 italic">No history found yet...</div>
              ) : (
                menu.list.map((item: any, i: number) => (
                  <div key={item.id || i} className={`p-4 rounded-xl border flex justify-between items-center group/item transition-all ${isDarkMode ? `bg-[#1e1e1e] border-slate-800 hover:border-${idx === 1 ? 'indigo' : idx === 2 ? 'orange' : 'emerald'}-500/50` : `bg-white border-slate-200 hover:shadow-md hover:border-slate-400`}`}>
                    <div className="flex-grow cursor-pointer" onClick={() => { 
                      if(menu.type === 'notes') setNotes(item.content); 
                      else if(menu.type === 'chat') { setChatMessages(item.messages); setActiveChatId(item.id); } 
                      else if(menu.type === 'video') setVideoUrl(item.url);
                      menu.set(false); 
                    }}>
                      
                      {/* FULL TEXT LAYOUT FOR VIDEO HISTORY */}
                      {menu.type === 'video' ? (
                        <div className="flex flex-col w-full pr-4">
                          <h4 className="text-sm font-semibold text-orange-500 break-words whitespace-normal" title={item.title}>
                            {item.title}
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter">
                            {new Date(item.date).toLocaleDateString()}
                          </p>
                        </div>
                      ) : (
                        <>
                          <h4 className={`text-sm font-semibold truncate pr-4 ${idx === 1 ? 'text-indigo-500' : 'text-emerald-500'}`}>
                            {item.title || "Untitled"}
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-tighter">{new Date(item.updated_at).toLocaleString()}</p>
                        </>
                      )}
                    </div>
                    
                    <button 
                      onClick={() => {
                        if(menu.type === 'video') {
                          deleteVideoHistory(item.url);
                        } else {
                          setDeleteConfirm({ table: menu.type === 'notes' ? 'notes' : 'chat_history', id: item.id, title: item.title });
                        }
                      }} 
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg opacity-0 group-hover/item:opacity-100 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function WorkspacePage() {
  return <Suspense fallback={<div className="h-screen bg-black flex items-center justify-center text-emerald-400 font-mono animate-pulse">Initializing CodeStream Studio...</div>}><WorkspaceContent /></Suspense>;
}