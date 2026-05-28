"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  UploadCloud, 
  FileText, 
  Trash2, 
  ExternalLink, 
  Loader2, 
  CheckCircle2, 
  Clock, 
  XCircle,
  Trash,
  Settings,
  AlertCircle
} from "lucide-react";

export default function Dashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Uploader states
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [docType, setDocType] = useState<'invoice' | 'contract' | 'research' | 'resume' | 'general'>('general');
  const [uploadError, setUploadError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const initializeAnonymousSession = async () => {
      if (typeof window === "undefined") return;

      // 1. Resolve or create anonymous browser ID
      let anonId = localStorage.getItem("pdfiq_anon_id");
      if (!anonId) {
        anonId = crypto.randomUUID();
        localStorage.setItem("pdfiq_anon_id", anonId);
      }

      const mockUser = {
        id: anonId,
        email: "guest_session@pdfiq.com"
      };

      const mockProfile = {
        id: anonId,
        full_name: "Local Guest",
        subscription_status: "active" // Treat as active for full feature access
      };

      setUser(mockUser);
      setProfile(mockProfile);

      // 2. Fetch documents list linked to this anonId
      await fetchUserData(anonId);
    };

    initializeAnonymousSession();
  }, []);

  const fetchUserData = async (userId: string) => {
    try {
      const { data: docsData } = await supabase
        .from("documents")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      setDocuments(docsData || []);
    } catch (err) {
      console.error("Error loading dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm("Are you sure you want to clear all your document history from this browser? This cannot be undone.")) return;
    
    try {
      setLoading(true);
      // If we are in mock mode (default), just clear localStorage and IndexedDB files
      if (typeof window !== "undefined") {
        localStorage.removeItem("mock_db_documents");
        localStorage.removeItem("mock_db_analysis_results");
        localStorage.removeItem("mock_db_chat_messages");
        
        if ((supabase as any).clearMockStorage) {
          await (supabase as any).clearMockStorage();
        }
      }
      
      // If using real Supabase with anonymous ID, trigger DB delete
      if (user) {
        await supabase
          .from("documents")
          .delete()
          .eq("user_id", user.id);
      }
      
      setDocuments([]);
    } catch (err: any) {
      alert("Error clearing history: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setUploadError("");

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    if (e.target.files && e.target.files[0]) {
      await processUpload(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const processUpload = async (file: File) => {
    if (!user) return;
    
    // Check file type
    if (file.type !== "application/pdf") {
      setUploadError("Please upload a PDF document.");
      return;
    }

    // Free application supports up to 50MB files out-of-the-box
    if (file.size > 50 * 1024 * 1024) {
      setUploadError("File size exceeds the 50MB limit.");
      return;
    }

    setUploading(true);
    setUploadProgress("Uploading file to secure storage...");

    try {
      const fileExt = file.name.split(".").pop();
      const uniqueId = crypto.randomUUID();
      const storagePath = `uploads/${user.id}/${uniqueId}.${fileExt}`;

      // 1. Upload to Storage
      const { error: storageError } = await supabase.storage
        .from("pdfs")
        .upload(storagePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (storageError) {
        console.error("Storage upload error:", storageError);
        throw new Error("Failed to upload file to storage bucket.");
      }

      setUploadProgress("Analyzing PDF metadata...");

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("pdfs")
        .getPublicUrl(storagePath);

      // 2. Insert record into database
      let query = supabase
        .from("documents")
        .insert({
          user_id: user.id,
          file_name: file.name,
          file_url: publicUrl,
          storage_path: storagePath,
          file_size: file.size,
          document_type: docType,
          status: "processing",
        });

      if (query && typeof (query as any).select === "function") {
        query = (query as any).select();
      }
      if (query && typeof (query as any).single === "function") {
        query = (query as any).single();
      }

      const { data: dbDoc, error: dbError } = await query;

      if (dbError || !dbDoc) {
        console.error("Database insert error:", dbError);
        throw new Error("Failed to register document in database");
      }

      // Add temporary document to list
      setDocuments(prev => [dbDoc, ...prev]);

      setUploadProgress("Extracting text content & running AI analysis...");

      // 3. Request background AI analysis API
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ documentId: dbDoc.id, documentType: docType }),
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || "Analysis failed");
      }

      setUploadProgress("Analysis complete! Opening workspace...");
      router.push(`/workspace/${dbDoc.id}`);

    } catch (err: any) {
      console.error("Upload error details:", err);
      setUploadError(err.message || "An error occurred during file upload and analysis.");
      setUploading(false);
      if (user) fetchUserData(user.id);
    }
  };

  const handleDelete = async (docId: string, storagePath: string) => {
    if (!confirm("Are you sure you want to delete this document and all its analysis results?")) return;
    
    try {
      await supabase.storage
        .from("pdfs")
        .remove([storagePath]);

      await supabase
        .from("documents")
        .delete()
        .eq("id", docId);

      setDocuments(prev => prev.filter(d => d.id !== docId));
    } catch (err: any) {
      alert("Error deleting document: " + err.message);
    }
  };

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-zinc-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400 mb-2" />
        <span className="text-zinc-500 text-sm">Loading your PDFIQ dashboard...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-zinc-950">
      {/* Dashboard Header */}
      <header className="border-b border-zinc-900 bg-zinc-950/50 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-950">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">PDF<span className="text-zinc-400">IQ</span></span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Badge variant="success" className="bg-emerald-950/40 text-emerald-300 border-emerald-900/50">
              100% Free Tool
            </Badge>
            <Link href="/settings">
              <Button variant="ghost" size="icon" className="border border-zinc-900 h-8 w-8">
                <Settings className="h-4 w-4 text-zinc-400" />
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              size="icon" 
              className="border border-zinc-900 h-8 w-8 text-zinc-400 hover:text-red-400 hover:bg-zinc-950/50" 
              onClick={handleClearHistory}
              title="Clear Local History"
            >
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 container mx-auto px-4 py-8 sm:px-6 max-w-5xl space-y-8">
        
        {/* Support Alert banner */}
        <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-4 flex flex-col sm:flex-row justify-between items-center gap-4 backdrop-blur-sm">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-zinc-200">PDFIQ is a Free Ad-Supported Workspace</h4>
              <p className="text-xs text-zinc-400 mt-0.5">Please support our hosting and development costs by keeping your ad blocker disabled. Thank you!</p>
            </div>
          </div>
        </div>

        {/* Drag and Drop Uploader */}
        <Card className="border-zinc-800 bg-zinc-900/30">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4 mb-4 items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-200">Upload new PDF</h3>
                <p className="text-xs text-zinc-500 mt-0.5">Select a category matching the document format for customized insights.</p>
              </div>
              <div className="flex gap-2">
                {(['general', 'invoice', 'contract', 'research', 'resume'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setDocType(type)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md border capitalize transition-all ${
                      docType === type 
                        ? "bg-zinc-200 text-zinc-950 border-transparent" 
                        : "bg-zinc-950/50 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                    }`}
                    disabled={uploading}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Drop Zone Area */}
            {uploading ? (
              <div className="border border-dashed border-zinc-800 rounded-xl bg-zinc-950/40 p-12 flex flex-col items-center justify-center text-center space-y-4">
                <Loader2 className="h-10 w-10 animate-spin text-zinc-300" />
                <div>
                  <h4 className="text-sm font-bold text-zinc-200">Processing Document</h4>
                  <p className="text-xs text-zinc-400 mt-1 max-w-sm">{uploadProgress}</p>
                </div>
              </div>
            ) : (
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`border border-dashed rounded-xl p-10 text-center flex flex-col items-center justify-center cursor-pointer transition-all ${
                  dragActive 
                    ? "border-white bg-zinc-900/50" 
                    : "border-zinc-800 bg-zinc-950/20 hover:border-zinc-700 hover:bg-zinc-900/20"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="h-12 w-12 rounded-lg bg-zinc-900/80 flex items-center justify-center border border-zinc-800 mb-4">
                  <UploadCloud className="h-6 w-6 text-zinc-400" />
                </div>
                <h4 className="text-sm font-bold text-zinc-200">Drag & drop your PDF file here</h4>
                <p className="text-xs text-zinc-500 mt-1">or click to browse local files (Max 50MB)</p>
                
                {uploadError && (
                  <div className="mt-4 rounded-lg bg-red-950/30 border border-red-900/40 p-2 text-xs text-red-400 max-w-md">
                    {uploadError}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* AdSense Dashboard Middle Banner Placeholder */}
        <div className="mx-auto border border-zinc-900 bg-zinc-950 p-4 rounded-lg flex flex-col items-center justify-center min-h-[90px] select-none text-zinc-650 text-xs">
          <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-700 mb-1">Advertisement</span>
          <div className="w-full flex justify-center">
            <ins className="adsbygoogle"
                 style={{ display: "inline-block", width: "728px", height: "90px" }}
                 data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
                 data-ad-slot="2233445566"></ins>
          </div>
        </div>

        {/* Documents Management */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-zinc-200">Your local documents</h3>
            <span className="text-xs text-zinc-500 font-mono">{documents.length} Files</span>
          </div>

          {documents.length === 0 ? (
            <Card className="border-zinc-900 bg-zinc-950 p-12 text-center">
              <CardContent className="flex flex-col items-center justify-center p-0">
                <FileText className="h-10 w-10 text-zinc-700 mb-3" />
                <h4 className="text-sm font-bold text-zinc-300">No documents uploaded yet</h4>
                <p className="text-xs text-zinc-500 mt-1 max-w-sm">Drag in an invoice, resume, or contract above to see the AI outcomes structure in action.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {documents.map((doc) => (
                <div 
                  key={doc.id}
                  className="rounded-xl border border-zinc-900 bg-zinc-900/20 p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-zinc-800 transition-all"
                >
                  <div className="flex gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg bg-zinc-900 flex items-center justify-center border border-zinc-800 shrink-0">
                      <FileText className="h-5 w-5 text-zinc-400" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-zinc-200 truncate pr-4">{doc.file_name}</h4>
                      <div className="flex flex-wrap gap-2 items-center mt-1 text-[10px] text-zinc-500 font-mono">
                        <span>{formatBytes(doc.file_size)}</span>
                        <span>•</span>
                        <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                        <span>•</span>
                        <Badge variant="secondary" className="px-1 text-[9px] uppercase tracking-wider bg-zinc-900/80 border-zinc-850">
                          {doc.document_type || "general"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto shrink-0 justify-end">
                    {/* Status Badge */}
                    {doc.status === "completed" ? (
                      <Badge variant="success" className="gap-1 bg-emerald-950/40 text-emerald-300 border-emerald-900/50">
                        <CheckCircle2 className="h-3 w-3" /> Ready
                      </Badge>
                    ) : doc.status === "failed" ? (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="h-3 w-3" /> Failed
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1 border-zinc-800 text-zinc-400 shimmer">
                        <Clock className="h-3 w-3" /> Processing
                      </Badge>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 ml-2">
                      {doc.status === "completed" && (
                        <Link href={`/workspace/${doc.id}`}>
                          <Button variant="outline" size="sm" className="h-8 border-zinc-800 text-xs">
                            Open <ExternalLink className="ml-1 h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      )}
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 hover:bg-zinc-950 text-zinc-500 hover:text-red-400"
                        onClick={() => handleDelete(doc.id, doc.storage_path)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
