'use client';

import { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { askQuestionAction } from '@/app/actions';
import { Send, Bot, User, LogOut, Sparkles, Command, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useUser, useFirestore } from '@/firebase';
import { collection, getDocs } from 'firebase/firestore';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Welcome back. I have indexed your organizational data and am ready to assist. What information can I provide today?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mounted, setMounted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Redirect if not logged in
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping || !user) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      // 1. Fetch organizational data context directly on client for Auth context
      // This ensures the request is sent with the user's Firebase Auth token.
      const snapshot = await getDocs(collection(db, 'uploadedDataRecords'));
      const organizationalData = snapshot.docs.map(doc => JSON.parse(doc.data().contentJson));

      if (organizationalData.length === 0) {
        throw new Error("No organizational data available in the knowledge base. Please contact an administrator.");
      }

      // 2. Pass context to AI action
      // We pass the data to the server action instead of fetching it on the server.
      const result = await askQuestionAction(input, organizationalData);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.success ? result.answer : `Error: ${result.message}`,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `I encountered an issue accessing the knowledge base: ${error.message}`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Sparkles className="h-8 w-8 text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 relative">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -z-10" />

      <header className="glass h-16 shrink-0 flex items-center justify-between px-8 z-50 sticky top-0">
        <div className="flex items-center gap-4">
          <div className="bg-primary shadow-lg shadow-primary/20 p-2 rounded-xl">
            <Sparkles className="text-white h-5 w-5" />
          </div>
          <div>
            <h1 className="font-headline font-bold text-xl text-slate-900 tracking-tight leading-none">
              Org<span className="text-primary">Intelligence</span>
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin">
            <Button variant="ghost" size="sm" className="font-semibold text-slate-600">Admin</Button>
          </Link>
          <Link href="/login">
            <Button variant="outline" size="sm" className="rounded-full px-4 border-slate-200">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto flex flex-col min-h-0 pt-4 px-4 pb-2">
        <ScrollArea className="flex-1" viewportRef={scrollRef}>
          <div className="flex flex-col gap-8 py-8 px-2">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-4 group animate-in slide-in-from-bottom-2 duration-500 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <Avatar className={`h-10 w-10 shrink-0 border-2 shadow-sm ${message.role === 'user' ? 'border-slate-200 bg-white' : 'border-primary/20 bg-primary'}`}>
                  <AvatarFallback className={message.role === 'user' ? 'text-slate-600' : 'text-white'}>
                    {message.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                  </AvatarFallback>
                </Avatar>
                
                <div className={`flex flex-col max-w-[85%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-5 py-4 rounded-3xl text-sm leading-relaxed shadow-sm transition-all ${
                    message.role === 'user' 
                      ? 'bg-slate-900 text-white rounded-tr-none hover:shadow-md' 
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none hover:shadow-md'
                  }`}>
                    {message.content}
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase mt-2 px-1 tracking-tighter">
                    {mounted ? message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex gap-4 animate-in fade-in duration-300">
                <Avatar className="h-10 w-10 shrink-0 border-2 border-primary/20 bg-primary shadow-sm">
                  <AvatarFallback className="text-white">
                    <Bot className="h-5 w-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-white border border-slate-200 px-6 py-4 rounded-3xl rounded-tl-none shadow-sm">
                  <div className="flex gap-2 items-center">
                    <div className="flex gap-1">
                      <div className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" />
                    </div>
                    <span className="text-xs text-primary font-bold uppercase tracking-widest ml-2">Analysing Data</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="shrink-0 pb-8 pt-2">
          <div className="max-w-3xl mx-auto">
            <Card className="shadow-2xl rounded-[2rem] border border-slate-200/50 bg-white/80 backdrop-blur-xl p-2 transition-all focus-within:ring-4 focus-within:ring-primary/10">
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 group-focus-within:text-primary transition-colors">
                  <Command className="h-5 w-5" />
                </div>
                <Input
                  className="flex-1 border-none focus-visible:ring-0 text-base py-6 bg-transparent placeholder:text-slate-400"
                  placeholder="Ask a question about the organization..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                />
                <Button 
                  onClick={handleSend} 
                  disabled={!input.trim() || isTyping}
                  size="icon"
                  className="h-12 w-12 rounded-[1.5rem] shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95 disabled:grayscale"
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </Card>
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <Zap className="h-3 w-3 text-primary" />
                Semantic Search
              </div>
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <Sparkles className="h-3 w-3 text-primary" />
                GenAI Synthesis
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
