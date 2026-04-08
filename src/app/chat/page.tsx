'use client';

import { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { askQuestionAction } from '@/app/actions';
import { Send, Bot, User, LogOut, MessageCircle, Sparkles, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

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
      content: 'Hello! I am your Organizational Intelligence assistant. Ask me anything about the uploaded company data.',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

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
      const result = await askQuestionAction(input);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.success ? result.answer : `Sorry, I encountered an error: ${result.message}`,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'Sorry, I am having trouble connecting to the intelligence server right now.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="bg-white border-b h-16 shrink-0 flex items-center justify-between px-6 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="bg-primary p-2 rounded-lg">
            <Sparkles className="text-white h-5 w-5" />
          </div>
          <div>
            <h1 className="font-headline font-bold text-lg text-primary leading-tight">OrgIntelligence</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">AI Powered Assistant</p>
          </div>
        </div>
        <Link href="/login">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </Link>
      </header>

      {/* Chat Window */}
      <main className="flex-1 overflow-hidden relative max-w-5xl w-full mx-auto p-4 flex flex-col gap-4">
        <ScrollArea className="flex-1 pr-4" viewportRef={scrollRef}>
          <div className="flex flex-col gap-6 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <Avatar className={`mt-1 border shadow-sm ${message.role === 'user' ? 'bg-secondary' : 'bg-primary'}`}>
                  <AvatarFallback className="text-white">
                    {message.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                  </AvatarFallback>
                </Avatar>
                
                <div className={`flex flex-col max-w-[80%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-3 rounded-2xl shadow-sm text-sm leading-relaxed ${
                    message.role === 'user' 
                      ? 'bg-primary text-white rounded-tr-none' 
                      : 'bg-white border text-foreground rounded-tl-none'
                  }`}>
                    {message.content}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 px-1">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex gap-3">
                <Avatar className="mt-1 border shadow-sm bg-primary">
                  <AvatarFallback className="text-white">
                    <Bot className="h-5 w-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-white border px-4 py-3 rounded-2xl rounded-tl-none shadow-sm">
                  <div className="flex gap-1 items-center">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground font-medium italic">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="pb-4 shrink-0">
          <div className="relative group">
            <Card className="shadow-xl rounded-2xl border-2 transition-all focus-within:border-primary/50 overflow-hidden">
              <div className="flex items-center px-4 py-2 bg-white">
                <MessageCircle className="h-5 w-5 text-muted-foreground mr-2 group-focus-within:text-primary transition-colors" />
                <Input
                  className="flex-1 border-none focus-visible:ring-0 text-base py-6 bg-transparent placeholder:text-muted-foreground/60"
                  placeholder="Ask a question about the organizational data..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                />
                <Button 
                  onClick={handleSend} 
                  disabled={!input.trim() || isTyping}
                  size="icon"
                  className="h-10 w-10 rounded-xl transition-all active:scale-90"
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </Card>
          </div>
          <p className="text-[10px] text-center mt-3 text-muted-foreground font-medium uppercase tracking-tighter">
            Note: All responses are generated based on provided company records.
          </p>
        </div>
      </main>
    </div>
  );
}
