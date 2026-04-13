'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldCheck, LogIn, Sparkles, AlertCircle, Key, Mail } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, User } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const PREDEFINED_ACCOUNTS: Record<string, string> = {
  'admin@gmail.com': 'admin',
  'user@gmail.com': 'user'
};

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const email = credentials.email.toLowerCase().trim();
    const { password } = credentials;

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }

    try {
      let user: User | null = null;
      
      try {
        // 1. Attempt standard sign-in
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        user = userCredential.user;
      } catch (signInErr: any) {
        // 2. Transparent Seeding for predefined accounts
        // Only attempt to create the account if the sign-in failed because the user doesn't exist.
        // Firebase v11 often returns 'auth/invalid-credential' for both wrong password and user not found.
        if (PREDEFINED_ACCOUNTS[email] && (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential')) {
          try {
            const signUpCredential = await createUserWithEmailAndPassword(auth, email, password);
            user = signUpCredential.user;
            
            // Initialize the UserProfile document in Firestore
            await setDoc(doc(db, 'userProfiles', user.uid), {
              id: user.uid,
              email: user.email,
              role: PREDEFINED_ACCOUNTS[email]
            });
          } catch (signUpErr: any) {
            // If creation fails because it exists, the original signIn failed because the password was wrong.
            if (signUpErr.code === 'auth/email-already-in-use') {
              setError('Invalid email or password.');
              setLoading(false);
              return;
            }
            throw signUpErr;
          }
        } else {
          // Standard login failure
          setError('Invalid email or password.');
          setLoading(false);
          return;
        }
      }

      // 3. Post-Auth Role Verification and Redirection
      if (user) {
        const profileRef = doc(db, 'userProfiles', user.uid);
        let profileSnap = await getDoc(profileRef);

        // Safety check: Ensure profile exists for predefined roles
        if (!profileSnap.exists() && PREDEFINED_ACCOUNTS[email]) {
          await setDoc(profileRef, {
            id: user.uid,
            email: user.email,
            role: PREDEFINED_ACCOUNTS[email]
          });
          profileSnap = await getDoc(profileRef);
        }

        const role = profileSnap.exists() ? profileSnap.data().role : 'user';

        if (role === 'admin') {
          router.push('/admin');
        } else {
          router.push('/chat');
        }
      }
    } catch (err: any) {
      console.error('Auth Error:', err);
      setError('Invalid email or password.');
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden bg-slate-50">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-3xl" />
      
      <div className="w-full max-w-md space-y-6">
        <Card className="glass border-none relative z-10 overflow-hidden shadow-2xl">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary" />
          <CardHeader className="text-center pt-10 pb-6">
            <div className="flex justify-center mb-6">
              <div className="bg-primary p-4 rounded-2xl shadow-lg shadow-primary/20 transform -rotate-3">
                <ShieldCheck className="h-8 w-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-3xl font-headline font-bold tracking-tight mb-2">
              Org<span className="text-primary">Intelligence</span>
            </CardTitle>
            <CardDescription className="text-base text-slate-500">
              Sign in with your organizational credentials
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 px-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold ml-1 text-slate-700">Email Address</Label>
                <div className="relative">
                  <Input 
                    id="email" 
                    name="email" 
                    type="email" 
                    placeholder="admin@gmail.com" 
                    required 
                    value={credentials.email}
                    onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                    className="h-12 bg-white/50 border-slate-200 focus:ring-primary/20 focus:border-primary rounded-xl pl-10"
                  />
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-semibold ml-1 text-slate-700">Password</Label>
                <div className="relative">
                  <Input 
                    id="password" 
                    name="password" 
                    type="password" 
                    placeholder="Enter password" 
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
                    <span>Verifying...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <LogIn className="h-5 w-5" />
                    <span>Sign In</span>
                  </div>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 px-8 pb-10">
            <p className="text-xs text-center text-slate-400 italic">
              Access restricted to authorized personnel. Please use your assigned credentials.
            </p>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
