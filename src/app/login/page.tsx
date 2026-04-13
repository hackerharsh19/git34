'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldCheck, LogIn, Sparkles, AlertCircle, Key, Mail, Info } from 'lucide-react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, User } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const PREDEFINED_ACCOUNTS: Record<string, { role: string; pass: string }> = {
  'admin_new@gmail.com': { role: 'admin', pass: 'admin_pass_123' },
  'user_new@gmail.com': { role: 'user', pass: 'user_pass_123' }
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

    try {
      let user: User | null = null;
      
      try {
        // 1. Attempt standard sign-in
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        user = userCredential.user;
      } catch (signInErr: any) {
        // 2. Transparent Seeding for predefined accounts if they don't exist
        const predefined = PREDEFINED_ACCOUNTS[email];
        if (predefined && (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential')) {
          // Check if the password matches our requirement for seeding
          if (password !== predefined.pass) {
            setError('Invalid email or password.');
            setLoading(false);
            return;
          }

          try {
            const signUpCredential = await createUserWithEmailAndPassword(auth, email, password);
            user = signUpCredential.user;
            
            // Initialize the UserProfile document in Firestore
            await setDoc(doc(db, 'userProfiles', user.uid), {
              id: user.uid,
              email: user.email,
              role: predefined.role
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
          setError('Invalid email or password.');
          setLoading(false);
          return;
        }
      }

      // 3. Post-Auth Role Verification and Redirection
      if (user) {
        const profileRef = doc(db, 'userProfiles', user.uid);
        let profileSnap = await getDoc(profileRef);

        // Safety check: Ensure profile exists and role is correct for predefined accounts
        if (!profileSnap.exists() && PREDEFINED_ACCOUNTS[email]) {
          await setDoc(profileRef, {
            id: user.uid,
            email: user.email,
            role: PREDEFINED_ACCOUNTS[email].role
          });
          profileSnap = await getDoc(profileRef);
        } else if (profileSnap.exists() && PREDEFINED_ACCOUNTS[email]) {
          // Ensure the role in DB matches our predefined map for this session
          const actualRole = profileSnap.data().role;
          if (actualRole !== PREDEFINED_ACCOUNTS[email].role) {
            await setDoc(profileRef, { role: PREDEFINED_ACCOUNTS[email].role }, { merge: true });
            profileSnap = await getDoc(profileRef);
          }
        }

        const role = profileSnap.exists() ? profileSnap.data().role : 'user';
        router.push(role === 'admin' ? '/admin' : '/chat');
      }
    } catch (err: any) {
      setError('An error occurred during sign in. Please try again.');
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
              Sign in with your new credentials
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 px-8 pb-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold ml-1 text-slate-700">Email Address</Label>
                <div className="relative">
                  <Input 
                    id="email" 
                    name="email" 
                    type="email" 
                    placeholder="admin_new@gmail.com" 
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
            <div className="w-full p-4 rounded-2xl bg-primary/5 border border-primary/10 space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <Info className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Credentials Reference</span>
              </div>
              <div className="grid grid-cols-1 gap-2 text-xs text-slate-600">
                <div className="flex justify-between items-center bg-white/50 p-2 rounded-lg">
                  <span className="font-semibold">Admin:</span>
                  <span className="font-mono">admin_new@gmail.com / admin_pass_123</span>
                </div>
                <div className="flex justify-between items-center bg-white/50 p-2 rounded-lg">
                  <span className="font-semibold">User:</span>
                  <span className="font-mono">user_new@gmail.com / user_pass_123</span>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-center text-slate-400 italic">
              Access restricted to authorized personnel. Use the new credentials above.
            </p>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
