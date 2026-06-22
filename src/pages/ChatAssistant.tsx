import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquareCode, 
  Send, 
  Sparkles, 
  Bot, 
  User,
  Loader2,
  HelpCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { aiEngine } from '../lib/aiEngine';
import { api } from '../lib/api';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export const ChatAssistant: React.FC = () => {
  const { assets, contacts, simulatorInput, documents, prefCurrency } = useApp();
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm1',
      sender: 'ai',
      text: 'Hello! I am your LifeVault AI Legacy Assistant. I have secure clearance to query your digital vault. Ask me details regarding nominees, active insurance policies, or emergency checklist tasks.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const threadEndRef = useRef<HTMLDivElement>(null);

  const suggestionPills = [
    'Suggest best insurance for me',
    'Who are my nominees?',
    'What insurance am I missing?',
    'Show my insurance policies',
    'How to write a will?',
    'What is my family security score?',
  ];

  // Scroll to bottom
  const scrollToBottom = () => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = (queryText: string) => {
    if (!queryText.trim()) return;

    const userMessage: Message = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    const context = { assets, contacts, simulatorInput, documents, prefCurrency };
    const historyPayload = messages.map(msg => ({ sender: msg.sender, text: msg.text }));

    api.chat(queryText, historyPayload, context)
      .then(res => {
        const aiMessage: Message = {
          id: `ai_${Date.now()}`,
          sender: 'ai',
          text: res.response,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, aiMessage]);
      })
      .catch(err => {
        console.error(err);
        const aiMessage: Message = {
          id: `ai_${Date.now()}`,
          sender: 'ai',
          text: "This information is not available in your LifeVault records.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, aiMessage]);
      })
      .finally(() => {
        setIsTyping(false);
      });
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col justify-between">
      
      {/* Scrollable message thread workspace */}
      <div className="flex-1 glass-card p-6 overflow-y-auto no-scrollbar space-y-4 mb-4">
        {messages.map((msg) => {
          const isAi = msg.sender === 'ai';
          return (
            <div 
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${isAi ? 'self-start' : 'self-end ml-auto flex-row-reverse'}`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center shadow-sm
                ${isAi 
                  ? 'bg-brand-500/20 text-brand-400 border border-brand-500/20' 
                  : 'bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-bold'
                }`}
              >
                {isAi ? <Bot className="w-4.5 h-4.5" /> : <User className="w-4.5 h-4.5" />}
              </div>

              {/* Bubble */}
              <div className={`p-4 rounded-2xl border text-xs leading-relaxed
                ${isAi
                  ? 'bg-slate-950/40 border-slate-900 text-slate-300'
                  : 'bg-brand-600 border-brand-500 text-white shadow-md'
                }`}
              >
                {isAi ? (
                  <div className="space-y-1">
                    {msg.text.split('\n').map((line, i) => {
                      const trimmed = line.trim();
                      if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
                        return (
                          <div key={i} className="flex gap-2">
                            <span className="text-brand-400 mt-0.5 shrink-0">•</span>
                            <span>{trimmed.replace(/^[-•]\s*/, '')}</span>
                          </div>
                        );
                      }
                      if (trimmed === '') return <div key={i} className="h-1" />;
                      // Bold section headers like "Strengths:"
                      if (trimmed.endsWith(':') && trimmed.length < 40) {
                        return <p key={i} className="font-semibold text-slate-200 mt-2">{trimmed}</p>;
                      }
                      return <p key={i}>{line}</p>;
                    })}
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                )}
                <span className={`text-[8px] mt-1.5 block opacity-50 text-right`}>
                  {msg.timestamp}
                </span>
              </div>
            </div>
          );
        })}

        {/* Typing indicator loader */}
        {isTyping && (
          <div className="flex gap-3 max-w-[85%] self-start">
            <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-brand-500/20 text-brand-400 border border-brand-500/20">
              <Bot className="w-4.5 h-4.5" />
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-900 text-slate-400 text-xs flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
              <span>AI is scanning document references...</span>
            </div>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Input controls and suggestion pills */}
      <div className="space-y-3 shrink-0">
        {/* Suggestion pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar flex-wrap">
          {suggestionPills.map((pill, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(pill)}
              className="px-3 py-1.5 bg-slate-900/60 border border-slate-800/80 hover:bg-slate-900 text-slate-400 hover:text-white rounded-lg text-[10px] font-semibold transition-colors flex items-center gap-1"
            >
              <HelpCircle className="w-3 h-3 text-brand-400" />
              <span>{pill}</span>
            </button>
          ))}
        </div>

        {/* Send form */}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(inputText); }}
          className="flex gap-2.5"
        >
          <input
            type="text"
            required
            placeholder="Ask AI legacy assistant (e.g. 'Do I have any missing nominees?')..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="glass-input text-xs py-3.5"
          />
          <button
            type="submit"
            className="btn-primary py-3.5 px-6 font-semibold shrink-0"
          >
            <Send className="w-4 h-4 text-white" />
            <span className="hidden sm:inline">Submit</span>
          </button>
        </form>
      </div>

    </div>
  );
};
