'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Upload, 
  LayoutDashboard, 
  LogOut, 
  Database, 
  Info, 
  FileSpreadsheet, 
  FileJson, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Table as TableIcon,
  Search,
  RefreshCw
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCollection, useMemoFirebase, useFirestore, useUser, useDoc } from '@/firebase';
import { collection, query, orderBy, limit, writeBatch, getDocs, doc } from 'firebase/firestore';
import { Input } from '@/components/ui/input';
import * as XLSX from 'xlsx';

export default function AdminDashboard() {
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  // Fetch the user's profile to verify their role
  const profileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'userProfiles', user.uid);
  }, [firestore, user?.uid]);
  
  const { data: profile, isLoading: isProfileLoading } = useDoc(profileRef);
  
  // Redirect logic: check both auth status and role
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    } else if (!isUserLoading && !isProfileLoading && profile && profile.role !== 'admin') {
      // If logged in but not an admin, send to chat
      router.push('/chat');
    }
  }, [user, isUserLoading, profile, isProfileLoading, router]);

  // Real-time subscription to the latest records
  const recordsQuery = useMemoFirebase(() => {
    if (!firestore || !user || isUserLoading || (profile && profile.role !== 'admin')) return null;
    return query(collection(firestore, 'uploadedDataRecords'), orderBy('uploadedAt', 'desc'), limit(50));
  }, [firestore, user, isUserLoading, profile]);
  
  const { data: records, isLoading: recordsLoading } = useCollection(recordsQuery);

  const filteredRecords = useMemo(() => {
    if (!records) return [];
    return records.filter(r => {
      const content = r.contentJson.toLowerCase();
      return content.includes(searchTerm.toLowerCase());
    });
  }, [records, searchTerm]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setIsUploading(true);
    setStatus(null);

    try {
      const reader = new FileReader();
      const isXlsx = file.name.endsWith('.xlsx');
      
      reader.onload = async (e) => {
        try {
          let content = e.target?.result;
          let parsedData: any[] = [];

          if (isXlsx) {
            const buffer = e.target?.result as ArrayBuffer;
            const workbook = XLSX.read(buffer, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            parsedData = XLSX.utils.sheet_to_json(worksheet);
          } else {
            const textContent = content as string;
            if (file.name.endsWith('.json')) {
              parsedData = JSON.parse(textContent);
            } else {
              const lines = textContent.split('\n');
              const headers = lines[0].split(',').map(h => h.trim());
              parsedData = lines.slice(1).filter(l => l.trim() !== '').map(line => {
                const values = line.split(',');
                const obj: any = {};
                headers.forEach((h, i) => { obj[h] = values[i]?.trim(); });
                return obj;
              });
            }
          }

          if (!Array.isArray(parsedData)) throw new Error('Invalid format: Data must be an array of objects.');

          const recordsCol = collection(firestore, 'uploadedDataRecords');
          const existingDocs = await getDocs(recordsCol);
          
          const batch = writeBatch(firestore);
          existingDocs.forEach(d => batch.delete(d.ref));
          
          parsedData.forEach(item => {
            const newRef = doc(recordsCol);
            batch.set(newRef, {
              id: newRef.id,
              contentJson: JSON.stringify(item),
              uploadedAt: new Date().toISOString(),
              uploadedById: user.uid
            });
          });

          await batch.commit();
          setStatus({ type: 'success', message: `Successfully indexed ${parsedData.length} records in the knowledge base.` });
        } catch (err: any) {
          console.error(err);
          setStatus({ type: 'error', message: err.message || 'Processing failed. Ensure your file matches the supported formats.' });
        } finally {
          setIsUploading(false);
        }
      };

      if (isXlsx) reader.readAsArrayBuffer(file);
      else reader.readAsText(file);
    } catch (error) {
      setStatus({ type: 'error', message: 'Upload failed. Please check your internet connection and try again.' });
      setIsUploading(false);
    }
  };

  if (isUserLoading || isProfileLoading || (profile && profile.role !== 'admin')) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Database className="h-8 w-8 text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <header className="glass border-b border-slate-200/50 sticky top-0 z-50 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-xl">
            <LayoutDashboard className="text-primary h-6 w-6" />
          </div>
          <h1 className="font-headline font-bold text-xl tracking-tight text-slate-900">
            Admin<span className="text-primary">Console</span>
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/chat">
            <Button variant="ghost" className="text-sm font-medium">Chat Preview</Button>
          </Link>
          <Button variant="outline" size="sm" className="rounded-full px-4 border-slate-200 hover:bg-slate-50" onClick={() => router.push('/login')}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-8 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
              Data Management
            </div>
            <h2 className="text-4xl font-headline font-extrabold tracking-tight text-slate-900">Knowledge Ingestion</h2>
            <p className="text-slate-500 max-w-xl text-lg">Power your organizational AI by uploading curated datasets and records.</p>
          </div>
          <div className="bg-white px-5 py-4 rounded-2xl border shadow-sm flex items-center gap-4">
            <div className="bg-green-100 p-2.5 rounded-full">
              <Database className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Storage Status</p>
              <p className="text-sm font-bold text-slate-900">Cloud Firestore Active</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 border-none shadow-xl bg-white overflow-hidden group">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Upload className="h-6 w-6 text-primary" />
                Ingest New Sources
              </CardTitle>
              <CardDescription className="text-base">
                Drag and drop your JSON, CSV, or XLSX files to update the knowledge base.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-2">
              <div className="relative border-2 border-dashed border-slate-200 rounded-2xl p-16 flex flex-col items-center justify-center bg-slate-50/50 transition-all hover:bg-white hover:border-primary/50 group-hover:shadow-inner cursor-pointer">
                <input
                  type="file"
                  accept=".json,.csv,.xlsx"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  disabled={isUploading}
                />
                <div className={`p-6 rounded-full bg-white shadow-xl transition-all duration-500 ${isUploading ? 'animate-pulse scale-110' : 'group-hover:scale-110 group-hover:shadow-primary/10'}`}>
                  <Upload className={`h-12 w-12 ${isUploading ? 'text-primary' : 'text-slate-400 group-hover:text-primary'}`} />
                </div>
                <div className="text-center mt-8 space-y-2">
                  <p className="text-xl font-bold text-slate-900">{isUploading ? 'Processing dataset...' : 'Select File'}</p>
                  <p className="text-sm text-slate-500">Drop employee.csv, data.json, or records.xlsx here</p>
                </div>
              </div>

              {status && (
                <div className={`p-5 rounded-2xl flex items-start gap-4 animate-in slide-in-from-bottom-2 duration-500 ${
                  status.type === 'success' ? 'bg-green-50 text-green-800 border border-green-100 shadow-sm' : 'bg-red-50 text-red-800 border border-red-100 shadow-sm'
                }`}>
                  <div className={`p-2 rounded-full ${status.type === 'success' ? 'bg-green-100' : 'bg-red-100'}`}>
                    {status.type === 'success' ? (
                      <CheckCircle className="h-5 w-5 shrink-0" />
                    ) : (
                      <AlertCircle className="h-5 w-5 shrink-0" />
                    )}
                  </div>
                  <div>
                    <p className="font-bold mb-1">{status.type === 'success' ? 'Success' : 'Attention Needed'}</p>
                    <p className="text-sm opacity-90">{status.message}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-none shadow-lg bg-slate-900 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Info className="h-24 w-24" />
              </div>
              <CardHeader>
                <CardTitle className="text-xl">Quick Guide</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center shrink-0 text-xs font-bold">1</div>
                  <p className="text-sm text-slate-300">Prepare data in <b>JSON</b>, <b>CSV</b>, or <b>Excel</b> format.</p>
                </div>
                <div className="flex gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center shrink-0 text-xs font-bold">2</div>
                  <p className="text-sm text-slate-300">Upload replaces all existing persistent records.</p>
                </div>
                <div className="flex gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center shrink-0 text-xs font-bold">3</div>
                  <p className="text-sm text-slate-300">The AI uses the **Data Explorer** below as its source.</p>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-4">
              <div className="p-4 rounded-2xl bg-white border shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
                <FileSpreadsheet className="h-8 w-8 text-green-600" />
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Format Support</span>
                  <span className="text-sm font-bold text-slate-700">Excel Spreadsheets</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white border shadow-sm flex flex-col items-center text-center gap-2">
                  <FileJson className="h-8 w-8 text-indigo-500" />
                  <span className="text-xs font-bold text-slate-700">JSON</span>
                </div>
                <div className="p-4 rounded-2xl bg-white border shadow-sm flex flex-col items-center text-center gap-2">
                  <FileText className="h-8 w-8 text-blue-500" />
                  <span className="text-xs font-bold text-slate-700">CSV</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-xl">
                <TableIcon className="text-primary h-5 w-5" />
              </div>
              <h3 className="text-2xl font-headline font-bold text-slate-900 tracking-tight">Data Explorer</h3>
            </div>
            <div className="flex items-center gap-3 w-full max-w-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="Filter indexed records..." 
                  className="pl-10 h-10 rounded-xl bg-white"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon" className="h-10 w-10 shrink-0 rounded-xl" onClick={() => window.location.reload()}>
                <RefreshCw className={`h-4 w-4 ${recordsLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          <Card className="border-none shadow-xl bg-white overflow-hidden">
            <ScrollArea className="h-[400px]">
              <Table>
                <TableHeader className="bg-slate-50/80 sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-[200px] font-bold uppercase text-[10px] tracking-widest text-slate-500">Record ID</TableHead>
                    <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Indexed Content</TableHead>
                    <TableHead className="w-[180px] font-bold uppercase text-[10px] tracking-widest text-slate-500 text-right">Uploaded At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recordsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><div className="h-4 w-32 bg-slate-100 animate-pulse rounded" /></TableCell>
                        <TableCell><div className="h-4 w-full bg-slate-100 animate-pulse rounded" /></TableCell>
                        <TableCell><div className="h-4 w-24 bg-slate-100 animate-pulse rounded ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : filteredRecords.length > 0 ? (
                    filteredRecords.map((record) => {
                      const content = JSON.parse(record.contentJson);
                      return (
                        <TableRow key={record.id} className="hover:bg-slate-50/50 transition-colors">
                          <TableCell className="font-mono text-[10px] text-slate-400">{record.id}</TableCell>
                          <TableCell className="max-w-md">
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(content).map(([key, val]) => (
                                <span key={key} className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium border border-slate-200">
                                  <span className="opacity-50 mr-1">{key}:</span>
                                  {String(val)}
                                </span>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-xs text-slate-500 font-medium">
                            {new Date(record.uploadedAt).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} className="h-32 text-center text-slate-400 italic">
                        {user ? 'No records found in the knowledge base.' : 'Please sign in to view records.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </Card>
        </div>
      </main>
    </div>
  );
}