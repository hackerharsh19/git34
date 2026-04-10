'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldCheck, LogIn, Sparkles, AlertCircle, Key, UserCheck } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();

  const handleDemoFill = (role: 'admin' | 'user') => {
    const email = role === 'admin' ? 'admin@gmail.com' : 'user@gmail.com';
    setCredentials({ email, password: 'password123' });
    setError(null);
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const email = credentials.email;
    const password = credentials.password;

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    try {
      let userCredential;
      try {
        // Attempt to sign in
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } catch (authError: any) {
        // If user doesn't exist, attempt to create a new account (Prototype "Auto-provisioning" behavior)
        if (authError.code === 'auth/user-not-found' || authError.code === 'auth/invalid-credential') {
          try {
            userCredential = await createUserWithEmailAndPassword(auth, email, password);
          } catch (createError: any) {
            // Handle specific registration errors
            if (createError.code === 'auth/email-already-in-use') {
              throw new Error('This account already exists. Please check your password or use a different email.');
            }
            throw createError;
          }
        } else {
          throw authError;
        }
      }

      const user = userCredential.user;
      const role = email === 'admin@gmail.com' ? 'admin' : 'user';

      // Ensure a profile exists in Firestore
      const profileRef = doc(db, 'userProfiles', user.uid);
      const profileSnap = await getDoc(profileRef);

      if (!profileSnap.exists()) {
        await setDoc(profileRef, {
          id: user.uid,
          email: user.email,
          role: role
        });
      }

      // Navigate based on role
      if (role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/chat');
      }
    } catch (err: any) {
      console.error('Login Error:', err);
      let message = 'Authentication failed. Please try again.';
      
      // Map Firebase errors to user-friendly messages
      if (err.message.includes('already exists')) {
        message = err.message;
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else if (err.code === 'auth/wrong-password') {
        message = 'Incorrect password. Please try again.';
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
        <CardHeader className="text-center pt-10 pb-4">
          <div className="flex justify-center mb-6">
            <div className="bg-primary p-4 rounded-2xl shadow-lg shadow-primary/20 transform -rotate-6">
              <ShieldCheck className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-headline font-bold tracking-tight mb-2">
            Org<span className="text-primary">Intelligence</span>
          </CardTitle>
          <CardDescription className="text-base text-slate-500">Secure entry for Organizational AI</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 px-8">
          <div className="grid grid-cols-2 gap-3 pb-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="rounded-xl border-slate-200 bg-white/50 hover:bg-primary/5 hover:border-primary/50 text-xs font-bold transition-all h-auto py-3 px-2 flex flex-col gap-1"
              onClick={() => handleDemoFill('admin')}
            >
              <ShieldCheck className="h-4 w-4 text-primary" />
              Demo Admin
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="rounded-xl border-slate-200 bg-white/50 hover:bg-primary/5 hover:border-primary/50 text-xs font-bold transition-all h-auto py-3 px-2 flex flex-col gap-1"
              onClick={() => handleDemoFill('user')}
            >
              <UserCheck className="h-4 w-4 text-primary" />
              Demo User
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold ml-1 text-slate-700">Email Address</Label>
              <Input 
                id="email" 
                name="email" 
                type="email" 
                placeholder="admin@gmail.com" 
                required 
                value={credentials.email}
                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                className="h-12 bg-white/50 border-slate-200 focus:ring-primary/20 focus:border-primary rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-semibold ml-1 text-slate-700">Password</Label>
              <div className="relative">
                <Input 
                  id="password" 
                  name="password" 
                  type="password" 
                  placeholder="••••••••" 
                  required 
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  className="h-12 bg-white/50 border-slate-200 focus:ring-primary/20 focus:border-primary rounded-xl pl-10"
                />
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium flex items-center gap-3 animate-in fade-in zoom-in duration-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full h-12 text-lg font-semibold shadow-lg shadow-primary/25 transition-all hover:scale-[1.01] active:scale-[0.98] rounded-xl mt-4" 
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 animate-spin" />
                  <span>Authorizing...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <LogIn className="h-5 w-5" />
                  <span>Access Platform</span>
                </div>
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col gap-4 px-8 pb-10">
          <div className="w-full border-t border-slate-100 my-2" />
          <div className="text-center">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">
              Identity Management
            </p>
            <p className="text-[11px] text-slate-500 italic">
              New accounts are automatically provisioned. Use the demo buttons for quick access.
            </p>
          </div>
        </CardFooter>
      </Card>
    </main>
  );
}
