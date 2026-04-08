'use client';

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { uploadDataAction } from '@/app/actions';
import { Upload, FileJson, FileText, CheckCircle, AlertCircle, LayoutDashboard, LogOut } from 'lucide-react';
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
      reader.onload = async (e) => {
        const content = e.target?.result as string;
        const fileType = file.name.endsWith('.json') ? 'json' : 'csv';
        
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
      reader.readAsText(file);
    } catch (error) {
      setStatus({ type: 'error', message: 'An error occurred during upload.' });
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="text-primary h-6 w-6" />
            <h1 className="font-headline font-bold text-xl text-primary">Admin Console</h1>
          </div>
          <Link href="/login">
            <Button variant="ghost" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-8 mt-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-headline font-bold tracking-tight text-foreground">Data Management</h2>
          <p className="text-muted-foreground">Upload your organizational datasets to train the intelligence assistant.</p>
        </div>

        <Card className="shadow-lg border-2 border-dashed border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Upload Source File
            </CardTitle>
            <CardDescription>
              Support for JSON arrays or standard CSV files.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg bg-primary/5 flex flex-col items-center text-center space-y-2">
                <FileJson className="h-10 w-10 text-primary" />
                <h3 className="font-semibold">JSON Structure</h3>
                <p className="text-xs text-muted-foreground">Arrays of flat objects representing records like employees or projects.</p>
              </div>
              <div className="p-4 border rounded-lg bg-accent/5 flex flex-col items-center text-center space-y-2">
                <FileText className="h-10 w-10 text-accent" />
                <h3 className="font-semibold">CSV Standard</h3>
                <p className="text-xs text-muted-foreground">Comma-separated values with headers on the first line.</p>
              </div>
            </div>

            <div className="relative border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center bg-muted/30 transition-colors hover:bg-muted/50 cursor-pointer">
              <input
                type="file"
                accept=".json,.csv"
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
                disabled={isUploading}
              />
              <Upload className={`h-12 w-12 mb-4 ${isUploading ? 'animate-bounce text-muted-foreground' : 'text-primary'}`} />
              <p className="text-lg font-medium">{isUploading ? 'Processing File...' : 'Click or Drag File to Upload'}</p>
              <p className="text-sm text-muted-foreground mt-1">Select employee.csv or data.json</p>
            </div>

            {status && (
              <div className={`p-4 rounded-lg flex items-start gap-3 ${
                status.type === 'success' ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-800'
              }`}>
                {status.type === 'success' ? (
                  <CheckCircle className="h-5 w-5 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
                )}
                <p className="text-sm font-medium">{status.message}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <section className="space-y-4">
          <h3 className="text-xl font-headline font-semibold">Instructions</h3>
          <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground bg-white p-6 rounded-lg shadow-sm">
            <li>Ensure CSV files use <b>comma</b> as a separator.</li>
            <li>The first row must be headers (e.g., Name, Role, Department).</li>
            <li>Upload replaces previous data in memory.</li>
            <li>Once uploaded, switch to the <b>User Chat</b> to query the data.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
