"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Sparkles, 
  User, 
  AlertCircle,
  Loader2,
  Trash2,
  Lock,
  Gift
} from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [anonId, setAnonId] = useState("");
  const [docCount, setDocCount] = useState(0);

  useEffect(() => {
    const loadSessionData = async () => {
      if (typeof window === "undefined") return;

      const id = localStorage.getItem("pdfiq_anon_id") || "";
      setAnonId(id);

      try {
        // Count documents in mock database
        const { count } = await supabase
          .from("documents")
          .select("*", { count: 'exact', head: true })
          .eq("user_id", id);
          
        setDocCount(count || 0);
      } catch (err) {
        console.error("Error loading settings:", err);
      } finally {
        setLoading(false);
      }
    };
    loadSessionData();
  }, []);

  const handleClearData = async () => {
    if (!confirm("Are you sure you want to delete all document history and analysis results from this browser? This action is irreversible.")) return;

    setLoading(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("mock_db_documents");
        localStorage.removeItem("mock_db_analysis_results");
        localStorage.removeItem("mock_db_chat_messages");
      }

      if (anonId) {
        await supabase
          .from("documents")
          .delete()
          .eq("user_id", anonId);
      }

      setDocCount(0);
      alert("Local data successfully cleared.");
    } catch (err: any) {
      alert("Error clearing data: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-zinc-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400 mb-2" />
        <span className="text-zinc-500 text-sm">Loading your settings...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 min-h-screen">
      {/* Header */}
      <header className="border-b border-zinc-900 bg-zinc-950/50 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" className="h-8 w-8 border border-zinc-900">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <span className="text-sm font-bold text-zinc-200">Settings</span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="success" className="bg-emerald-950/40 text-emerald-300 border-emerald-900/50">
              Free Sandbox Mode
            </Badge>
          </div>
        </div>
      </header>

      {/* Settings Grid */}
      <main className="flex-1 container mx-auto px-4 py-8 sm:px-6 max-w-3xl space-y-8">
        
        {/* Profile Card */}
        <Card className="border-zinc-800 bg-zinc-900/30">
          <CardHeader>
            <div className="flex items-center gap-2 text-zinc-400 font-bold uppercase tracking-wider text-xs">
              <User className="h-4 w-4" />
              <span>Session Status</span>
            </div>
            <CardTitle className="text-lg font-bold text-zinc-200 mt-2">Anonymous Guest Session</CardTitle>
            <CardDescription className="text-xs">Your documents and chat logs are stored locally under your browser session.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-zinc-900 bg-zinc-950/40 p-4">
                <span className="text-[10px] text-zinc-500 font-bold uppercase block">Session ID (UUID)</span>
                <span className="text-[11px] font-mono text-zinc-300 mt-1.5 block truncate" title={anonId}>{anonId || "N/A"}</span>
              </div>
              <div className="rounded-xl border border-zinc-900 bg-zinc-950/40 p-4">
                <span className="text-[10px] text-zinc-500 font-bold uppercase block">Active Documents</span>
                <span className="text-sm font-semibold text-zinc-200 mt-1 block">{docCount} Files analyzed</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Clear Data Card */}
        <Card className="border-zinc-800 bg-zinc-900/30">
          <CardHeader>
            <div className="flex items-center gap-2 text-zinc-400 font-bold uppercase tracking-wider text-xs">
              <Lock className="h-4 w-4" />
              <span>Privacy & Storage</span>
            </div>
            <CardTitle className="text-lg font-bold text-zinc-200 mt-2">Clear History Sandbox</CardTitle>
            <CardDescription className="text-xs">Permanently remove all local PDF uploads and cached chat text outputs.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-zinc-900 bg-zinc-950/50 p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <span className="text-sm font-bold text-zinc-250">Wipe Local Database Cache</span>
                <p className="text-xs text-zinc-500 mt-1">
                  Wipes your local documents catalog, summaries, tables, and messages. This action cannot be reversed.
                </p>
              </div>

              <Button 
                onClick={handleClearData} 
                variant="destructive"
                className="w-full sm:w-auto font-bold h-9 shrink-0"
              >
                <Trash2 className="mr-1.5 h-4 w-4" /> Clear All Data
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* AdSense Settings Bottom Banner Placeholder */}
        <div className="mx-auto border border-zinc-900 bg-zinc-950 p-4 rounded-lg flex flex-col items-center justify-center min-h-[90px] select-none text-zinc-650 text-xs">
          <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-700 mb-1">Sponsored Advertisement</span>
          <div className="w-full flex justify-center">
            <ins className="adsbygoogle"
                 style={{ display: "inline-block", width: "728px", height: "90px" }}
                 data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
                 data-ad-slot="5566778899"></ins>
          </div>
        </div>

      </main>
    </div>
  );
}
