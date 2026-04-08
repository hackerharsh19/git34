
'use client';

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { uploadDataAction } from '@/app/actions';
import { Upload, FileJson, FileText, CheckCircle, AlertCircle, LayoutDashboard, LogOut, Database, Info, FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setStatus(null);

    try {
      const reader = new FileReader();
      const isXlsx = file.name.endsWith('.xlsx');
      
      reader.onload = async (e) => {
        let content = e.target?.result as string;
        let fileType: 'json' | 'csv' | 'xlsx';

        if (isXlsx) {
          fileType = 'xlsx';
          // Convert data URL to base64 string
          content = content.split(',')[1];
        } else {
          fileType = file.name.endsWith('.json') ? 'json' : 'csv';
        }
        
        const result = await uploadDataAction(content, fileType);
        
        if (result.success) {
          setStatus({ 
            type: 'success', 
            message: `Successfully uploaded and processed ${result.count} records.` 
          });
        } else {
          setStatus({ 
            type: 'error', 
            message: result.message || 'Failed to process file.' 
          });
        }
        setIsUploading(false);
      };

      if (isXlsx) {
        reader.readAsDataURL(file); // Binary data as Base64 Data URL
      } else {
        reader.readAsText(file); // Textual data
      }
    } catch (error) {
      setStatus({ type: 'error', message: 'An error occurred during upload.' });
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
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
          <Link href="/login">
            <Button variant="outline" size="sm" className="rounded-full px-4 border-slate-200 hover:bg-slate-50">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full p-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
              Data Management
            </div>
            <h2 className="text-4xl font-headline font-extrabold tracking-tight text-slate-900">Knowledge Ingestion</h2>
            <p className="text-slate-500 max-w-xl text-lg">Power your organizational AI by uploading curated datasets and records.</p>
          </div>
          <div className="bg-white px-4 py-3 rounded-2xl border shadow-sm flex items-center gap-4">
            <div className="bg-green-100 p-2 rounded-full">
              <Database className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-semibold">STORAGE STATUS</p>
              <p className="text-sm font-bold text-slate-900">In-Memory Active</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 border-none shadow-2xl bg-white overflow-hidden group">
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
                  <p className="text-sm text-slate-300">Prepare data in <b>JSON</b>, <b>CSV</b>, or <b>Excel (XLSX)</b> format.</p>
                </div>
                <div className="flex gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center shrink-0 text-xs font-bold">2</div>
                  <p className="text-sm text-slate-300">Upload replaces all existing in-memory data records.</p>
                </div>
                <div className="flex gap-3">
                  <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center shrink-0 text-xs font-bold">3</div>
                  <p className="text-sm text-slate-300">Switch to <b>Chat Preview</b> to verify AI comprehension.</p>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-4">
              <div className="p-4 rounded-2xl bg-white border shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
                <FileSpreadsheet className="h-8 w-8 text-green-600" />
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">New Support</span>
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
      </main>
    </div>
  );
}
