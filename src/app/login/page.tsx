'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldCheck, LogIn, Sparkles, AlertCircle, Key, Mail, Info } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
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

    const email = credentials.email.toLowerCase();
    const { password } = credentials;

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }

    try {
      let user;
      try {
        // 1. Attempt standard sign-in
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        user = userCredential.user;
      } catch (signInErr: any) {
        // 2. If sign-in fails and it's a predefined account, attempt to seed it.
        // auth/invalid-credential is returned by Firebase for both "user not found" and "wrong password"
        if (PREDEFINED_ACCOUNTS[email]) {
          try {
            const signUpCredential = await createUserWithEmailAndPassword(auth, email, password);
            user = signUpCredential.user;
            
            // Immediately initialize the profile document for the new account
            await setDoc(doc(db, 'userProfiles', user.uid), {
              id: user.uid,
              email: user.email,
              role: PREDEFINED_ACCOUNTS[email]
            });
          } catch (signUpErr: any) {
            // If creation fails with email-already-in-use, it confirms the initial 
            // failure was due to an incorrect password for an existing account.
            if (signUpErr.code === 'auth/email-already-in-use') {
              throw new Error('Invalid email or password.');
            }
            throw signUpErr;
          }
        } else {
          // For non-predefined accounts, just report the error
          throw signInErr;
        }
      }

      // 3. Post-Auth Role Verification and Redirection
      if (user) {
        const profileRef = doc(db, 'userProfiles', user.uid);
        let profileSnap = await getDoc(profileRef);

        // Safety: If the user is authenticated but the profile document is missing 
        // (e.g. database was cleared), recreate the profile if it's a predefined account.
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
      let message = 'Authentication failed. Please check your credentials.';
      
      const isInvalid = 
        err.message === 'Invalid email or password.' || 
        err.code === 'auth/invalid-credential' || 
        err.code === 'auth/wrong-password' || 
        err.code === 'auth/user-not-found';

      if (isInvalid) {
        message = 'Invalid email or password.';
      } else if (err.code === 'auth/too-many-requests') {
        message = 'Too many failed attempts. Please try again later.';
      }
      
      setError(message);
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
              Sign in to access your dashboard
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
                    placeholder="Min. 8 characters" 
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
            <p className="text-xs text-center text-slate-400">
              Access is restricted to authorized organizational accounts.
            </p>
          </CardFooter>
        </Card>

        <Card className="glass border-none shadow-lg overflow-hidden relative group">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="bg-primary/10 p-2 rounded-lg mt-0.5">
                <Info className="h-4 w-4 text-primary" />
              </div>
              <div className="space-y-4 flex-1">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-1">Predefined Credentials</h4>
                  <p className="text-[11px] text-slate-500 leading-tight">Use these accounts to explore different user roles. The system will initialize them on your first successful login.</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-tighter">Admin Role</p>
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono text-slate-700 bg-slate-100 p-1.5 rounded border border-slate-200">admin@gmail.com</p>
                      <p className="text-[11px] font-mono text-slate-400 px-1.5">password123</p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">User Role</p>
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono text-slate-700 bg-slate-100 p-1.5 rounded border border-slate-200">user@gmail.com</p>
                      <p className="text-[11px] font-mono text-slate-400 px-1.5">password123</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
