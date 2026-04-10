'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldCheck, LogIn, Sparkles, AlertCircle } from 'lucide-react';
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

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    try {
      // 1. Authenticate with Firebase
      let userCredential;
      try {
        // Attempt sign-in first
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } catch (authError: any) {
        // Modern Firebase uses 'auth/invalid-credential' for both wrong user and wrong password
        // to prevent email enumeration.
        if (authError.code === 'auth/user-not-found' || authError.code === 'auth/invalid-credential') {
          try {
            // For prototype convenience: Try to auto-create if sign-in fails
            userCredential = await createUserWithEmailAndPassword(auth, email, password);
          } catch (createError: any) {
            if (createError.code === 'auth/email-already-in-use') {
              // If creation fails because email exists, it means the original signIn failed
              // due to a wrong password for that existing user.
              throw new Error('Invalid credentials. Please check your password.');
            }
            throw createError;
          }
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
      let message = 'Authentication failed. Please try again.';
      
      if (err.message.includes('Invalid credentials')) {
        message = 'Invalid password for this account.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else if (err.code === 'auth/network-request-failed') {
        message = 'Network error. Please check your connection.';
      } else {
        message = err.message || message;
      }
      
      setError(message);
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden bg-slate-50">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-3xl animate-pulse" />
      
      <Card className="w-full max-w-md glass border-none relative z-10 overflow-hidden shadow-2xl">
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
          <CardDescription className="text-base text-slate-500">Intelligence for the modern organization</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-6 px-8">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold ml-1 text-slate-700">Email Address</Label>
              <Input 
                id="email" 
                name="email" 
                type="email" 
                placeholder="admin@gmail.com" 
                required 
                className="h-12 bg-white/50 border-slate-200 focus:ring-primary/20 focus:border-primary rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" intermediate-label="Password field" className="text-sm font-semibold ml-1 text-slate-700">Password</Label>
              <Input 
                id="password" 
                name="password" 
                type="password" 
                placeholder="••••••••" 
                required 
                className="h-12 bg-white/50 border-slate-200 focus:ring-primary/20 focus:border-primary rounded-xl"
              />
            </div>
            {error && (
              <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium flex items-center gap-3 animate-in fade-in zoom-in duration-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4 px-8 pb-10">
            <Button 
              type="submit" 
              className="w-full h-12 text-lg font-semibold shadow-lg shadow-primary/25 transition-all hover:scale-[1.01] active:scale-[0.98] rounded-xl" 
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
              <div className="p-3 rounded-xl bg-slate-100/50 border border-slate-200">
                <p className="text-[11px] text-slate-500 leading-relaxed uppercase tracking-wider font-bold mb-1">
                  Prototype Demo Credentials
                </p>
                <p className="text-xs text-slate-600">
                  <span className="font-bold text-primary">admin@gmail.com</span> / <span className="font-bold text-primary">password123</span>
                </p>
              </div>
            </div>
          </CardFooter>
        </form>
      </Card>
    </main>
  );
}
