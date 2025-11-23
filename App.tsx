import React, { useState, useRef, useEffect } from 'react';
import { Menu, Send, StopCircle } from 'lucide-react';
import { streamResponse } from './services/geminiService';
import { Message, Role, ChatSession } from './types';
import Sidebar from './components/Sidebar';
import MessageBubble from './components/MessageBubble';
import { v4 as uuidv4 } from 'uuid'; // We will simple mock UUID generation if lib not available, but using standard randomness here

// Simple UUID generator to avoid adding `uuid` dependency to package.json instructions
const generateId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([
    { id: '1', title: 'Welcome to Nova', createdAt: Date.now() }
  ]);
  const [currentSessionId, setCurrentSessionId] = useState<string>('1');
  
  // Chat history state: grouped by session ID
  // For demo, we keep all messages in one object keyed by sessionId
  const [allMessages, setAllMessages] = useState<Record<string, Message[]>>({
    '1': [
      {
        id: 'init-1',
        role: Role.MODEL,
        content: "Hello! I'm Nova. How can I help you today?",
        timestamp: Date.now()
      }
    ]
  });

  const messages = allMessages[currentSessionId] || [];
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-resize textarea
  const handleInputResize = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  };

  const handleNewChat = () => {
    const newId = generateId();
    const newSession: ChatSession = {
      id: newId,
      title: 'New Chat',
      createdAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setAllMessages(prev => ({ ...prev, [newId]: [] }));
    setCurrentSessionId(newId);
    setIsSidebarOpen(false);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessageText = input.trim();
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const userMessage: Message = {
      id: generateId(),
      role: Role.USER,
      content: userMessageText,
      timestamp: Date.now()
    };

    // Optimistic update
    setAllMessages(prev => ({
      ...prev,
      [currentSessionId]: [...(prev[currentSessionId] || []), userMessage]
    }));

    // Create placeholder for AI response
    const aiMessageId = generateId();
    const aiPlaceholder: Message = {
      id: aiMessageId,
      role: Role.MODEL,
      content: '',
      timestamp: Date.now(),
      isStreaming: true
    };

    setAllMessages(prev => ({
      ...prev,
      [currentSessionId]: [...(prev[currentSessionId] || []), aiPlaceholder]
    }));

    setIsLoading(true);

    try {
      // Update session title if it's the first message
      const currentSessionMsgs = allMessages[currentSessionId] || [];
      if (currentSessionMsgs.length === 0) {
        setSessions(prev => prev.map(s => 
          s.id === currentSessionId 
            ? { ...s, title: userMessageText.slice(0, 30) + (userMessageText.length > 30 ? '...' : '') } 
            : s
        ));
      }

      const currentHistory = [...(allMessages[currentSessionId] || []), userMessage];

      await streamResponse(currentHistory, userMessageText, (chunkText) => {
        setAllMessages(prev => {
          const sessionMsgs = prev[currentSessionId] || [];
          const updatedMsgs = sessionMsgs.map(msg => 
            msg.id === aiMessageId 
              ? { ...msg, content: msg.content + chunkText } 
              : msg
          );
          return { ...prev, [currentSessionId]: updatedMsgs };
        });
      });

      // Finalize message
      setAllMessages(prev => {
        const sessionMsgs = prev[currentSessionId] || [];
        const updatedMsgs = sessionMsgs.map(msg => 
          msg.id === aiMessageId 
            ? { ...msg, isStreaming: false } 
            : msg
        );
        return { ...prev, [currentSessionId]: updatedMsgs };
      });

    } catch (error) {
      setAllMessages(prev => {
        const sessionMsgs = prev[currentSessionId] || [];
        const updatedMsgs = sessionMsgs.map(msg => 
          msg.id === aiMessageId 
            ? { ...msg, content: "**Error:** Failed to get response from Gemini. Please check your API key or connection.", isStreaming: false, error: true } 
            : msg
        );
        return { ...prev, [currentSessionId]: updatedMsgs };
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex h-full bg-gray-950 text-gray-100 font-sans">
      <Sidebar 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onNewChat={handleNewChat}
        onSelectSession={setCurrentSessionId}
      />

      <main className="flex-1 flex flex-col h-full relative min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden h-14 border-b border-gray-800 flex items-center px-4 justify-between bg-gray-950/80 backdrop-blur-md sticky top-0 z-30">
          <button onClick={() => setIsSidebarOpen(true)} className="text-gray-400 hover:text-white">
            <Menu size={24} />
          </button>
          <span className="font-semibold text-gray-200">Nova Chat</span>
          <div className="w-6" /> {/* Spacer */}
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar scroll-smooth pt-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-500 p-8 text-center">
              <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-black/20">
                 <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-purple-500 rounded-full animate-pulse-slow" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">How can I help you?</h2>
              <p className="max-w-md text-gray-400">
                I'm powered by the latest Gemini models. Ask me anything about coding, writing, or general knowledge.
              </p>
            </div>
          ) : (
            <div className="flex flex-col pb-32">
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-gray-950 via-gray-950 to-transparent pt-10 pb-6 px-4">
          <div className="max-w-3xl mx-auto">
            <div className="relative flex items-end gap-2 bg-gray-800/50 border border-gray-700 focus-within:border-gray-600 focus-within:bg-gray-800 focus-within:ring-1 focus-within:ring-primary-500/30 rounded-xl p-2 shadow-2xl shadow-black/50 backdrop-blur-sm transition-all">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputResize}
                onKeyDown={handleKeyDown}
                placeholder="Message Nova..."
                rows={1}
                className="w-full bg-transparent text-gray-100 placeholder-gray-500 px-3 py-3 focus:outline-none resize-none max-h-[200px] scrollbar-thin"
                style={{ minHeight: '44px' }}
              />
              
              <button
                onClick={() => handleSubmit()}
                disabled={isLoading || !input.trim()}
                className={`p-2.5 rounded-lg mb-1 transition-all duration-200 ${
                  input.trim() && !isLoading
                    ? 'bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-600/20' 
                    : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                }`}
              >
                {isLoading ? <StopCircle size={20} className="animate-pulse" /> : <Send size={20} />}
              </button>
            </div>
            <p className="text-center text-xs text-gray-600 mt-3">
              Nova Chat can make mistakes. Check important info.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;