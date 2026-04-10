'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldCheck, LogIn, Sparkles } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      // 1. Authenticate with Firebase
      let userCredential;
      try {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } catch (authError: any) {
        if (authError.code === 'auth/user-not-found' || authError.code === 'auth/invalid-credential' || authError.code === 'auth/invalid-email') {
          // For prototype: Auto-create user if they don't exist
          userCredential = await createUserWithEmailAndPassword(auth, email, password);
        } else {
          throw authError;
        }
      }

      const user = userCredential.user;
      const role = email === 'admin@gmail.com' ? 'admin' : 'user';

      // 2. Ensure UserProfile exists in Firestore for DBAC rules
      const profileRef = doc(db, 'userProfiles', user.uid);
      const profileSnap = await getDoc(profileRef);

      if (!profileSnap.exists()) {
        await setDoc(profileRef, {
          id: user.uid,
          email: user.email,
          role: role
        });
      }

      // 3. Redirect based on role
      if (role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/chat');
      }
    } catch (err: any) {
      console.error('Login Error:', err);
      setError(err.message || 'Authentication failed');
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden bg-slate-50">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-3xl animate-pulse" />
      
      <Card className="w-full max-w-md glass border-none relative z-10 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary" />
        <CardHeader className="text-center pt-10">
          <div className="flex justify-center mb-6">
            <div className="bg-primary p-4 rounded-2xl shadow-lg shadow-primary/20 transform -rotate-6">
              <ShieldCheck className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-headline font-bold tracking-tight mb-2">
            Org<span className="text-primary">Intelligence</span>
          </CardTitle>
          <CardDescription className="text-base">Intelligence for the modern organization</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-6 px-8">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold ml-1">Email Address</Label>
              <Input 
                id="email" 
                name="email" 
                type="email" 
                placeholder="admin@gmail.com" 
                required 
                className="h-12 bg-white/50 border-slate-200 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" intermediate-label="Password field" className="text-sm font-semibold ml-1">Password</Label>
              <Input 
                id="password" 
                name="password" 
                type="password" 
                placeholder="••••••••" 
                required 
                className="h-12 bg-white/50 border-slate-200 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            {error && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium text-center animate-in fade-in zoom-in duration-300">
                {error}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4 px-8 pb-10">
            <Button 
              type="submit" 
              className="w-full h-12 text-lg font-semibold shadow-lg shadow-primary/25 transition-all hover:scale-[1.01] active:scale-[0.98]" 
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 animate-spin" />
                  <span>Signing In...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <LogIn className="h-5 w-5" />
                  <span>Sign In</span>
                </div>
              )}
            </Button>
            <div className="text-center">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                <span className="opacity-70">Demo access:</span><br/>
                <span className="font-semibold text-primary/80">admin@gmail.com</span> / <span className="font-semibold text-primary/80">password123</span>
              </p>
            </div>
          </CardFooter>
        </form>
      </Card>
    </main>
  );
}
