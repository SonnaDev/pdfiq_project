"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Sparkles, 
  FileText, 
  MessageSquare, 
  Download, 
  Copy, 
  Check, 
  AlertTriangle, 
  ListTodo, 
  Table, 
  BookOpen, 
  Send,
  Loader2
} from "lucide-react";

export default function Workspace() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const documentId = params.documentId as string;

  const [loading, setLoading] = useState(true);
  const [doc, setDoc] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'analysis' | 'chat' | 'export'>('analysis');

  // Chat states
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadWorkspaceData = async () => {
      try {
        if (typeof window === "undefined") return;

        // Fetch anonId from localStorage
        const anonId = localStorage.getItem("pdfiq_anon_id");
        if (!anonId) {
          router.push("/dashboard");
          return;
        }

        // 1. Load Document Details
        const { data: docData, error: docErr } = await supabase
          .from("documents")
          .select("*")
          .eq("id", documentId)
          .eq("user_id", anonId)
          .single();

        if (docErr || !docData) {
          console.error("Doc loading error:", docErr);
          router.push("/dashboard");
          return;
        }

        // If in mock mode, resolve the local file URL from IndexedDB
        if (typeof window !== "undefined" && (supabase as any).getMockFileUrl) {
          const localUrl = await (supabase as any).getMockFileUrl(docData.storage_path);
          if (localUrl) {
            docData.file_url = localUrl;
          }
        }

        setDoc(docData);

        // 2. Load Analysis Results
        const { data: analysisData } = await supabase
          .from("analysis_results")
          .select("*")
          .eq("document_id", documentId)
          .single();
        
        setAnalysis(analysisData);

        // 3. Load Chat History
        const { data: messages } = await supabase
          .from("chat_messages")
          .select("*")
          .eq("document_id", documentId)
          .order("created_at", { ascending: true });

        setChatMessages(messages || []);

      } catch (err) {
        console.error("Workspace error:", err);
      } finally {
        setLoading(false);
      }
    };
    loadWorkspaceData();
  }, [documentId]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingChat || !doc) return;

    const userMessageContent = chatInput.trim();
    setChatInput("");
    setSendingChat(true);

    const userMsg = {
      id: crypto.randomUUID(),
      role: 'user',
      content: userMessageContent,
      created_at: new Date().toISOString()
    };

    setChatMessages(prev => [...prev, userMsg]);

    try {
      const anonId = localStorage.getItem("pdfiq_anon_id") || "guest";
      
      // 1. Insert User Message to Database
      await supabase.from("chat_messages").insert({
        document_id: documentId,
        user_id: anonId,
        role: 'user',
        content: userMessageContent
      });

      // 2. Add temporary empty Assistant message for streaming
      const assistantMsgId = crypto.randomUUID();
      const tempAssistantMsg = {
        id: assistantMsgId,
        role: 'assistant',
        content: "",
        created_at: new Date().toISOString()
      };
      setChatMessages(prev => [...prev, tempAssistantMsg]);

      // 3. Request streaming endpoint
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId,
          messages: [...chatMessages, userMsg]
        })
      });

      if (!response.ok) {
        throw new Error("Failed to reach chat engine");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let streamedResponse = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const textChunk = decoder.decode(value);
          streamedResponse += textChunk;

          setChatMessages(prev => 
            prev.map(msg => 
              msg.id === assistantMsgId 
                ? { ...msg, content: streamedResponse } 
                : msg
            )
          );
        }
      }

      // 4. Save completed streaming message to DB
      if (streamedResponse.trim()) {
        await supabase.from("chat_messages").insert({
          document_id: documentId,
          user_id: anonId,
          role: 'assistant',
          content: streamedResponse
        });
      }

    } catch (err: any) {
      console.error("Chat streaming error:", err);
      setChatMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: "Sorry, I encountered an error answering your question. Please try again.",
          created_at: new Date().toISOString()
        }
      ]);
    } finally {
      setSendingChat(false);
    }
  };

  const handleCopyJSON = () => {
    if (!analysis?.json_data) return;
    navigator.clipboard.writeText(JSON.stringify(analysis.json_data, null, 2));
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleDownloadCSV = () => {
    if (!analysis?.csv_data) return;
    const blob = new Blob([analysis.csv_data], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${doc.file_name.split(".pdf")[0]}_extracted.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadMarkdown = () => {
    if (!analysis) return;
    const mdContent = `# Analysis: ${doc.file_name}
    
## Executive Summary
${analysis.summary}

## Key Insights
${analysis.insights?.map((i: string) => `- ${i}`).join("\n")}

## Risks & Warnings
${analysis.risks?.map((r: string) => `- [!] ${r}`).join("\n")}

## Action Items
${analysis.action_items?.map((a: string) => `- [ ] ${a}`).join("\n")}
`;

    const blob = new Blob([mdContent], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${doc.file_name.split(".pdf")[0]}_summary.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-zinc-950 text-white">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400 mb-2" />
        <span className="text-zinc-500 text-sm">Synchronizing analysis outputs...</span>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-zinc-950 text-white">
        <AlertTriangle className="h-10 w-10 text-red-500 mb-4" />
        <h4 className="text-base font-bold">Document not found</h4>
        <Link href="/dashboard" className="mt-4">
          <Button variant="outline">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      
      {/* Workspace Header */}
      <header className="h-14 border-b border-zinc-900 bg-zinc-950 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="h-8 w-8 border border-zinc-900">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 text-zinc-500 shrink-0" />
            <h2 className="text-xs font-bold text-zinc-200 truncate max-w-[200px] sm:max-w-xs">{doc.file_name}</h2>
            <Badge variant="success" className="px-1 text-[9px] uppercase font-mono shrink-0 bg-emerald-950/40 text-emerald-300 border-emerald-900/50">
              Free Tool
            </Badge>
          </div>
        </div>

        {/* Tab Selectors */}
        <div className="flex gap-1.5">
          <Button 
            variant={activeTab === 'analysis' ? 'default' : 'ghost'} 
            size="sm" 
            className="h-8 text-xs gap-1.5"
            onClick={() => setActiveTab('analysis')}
          >
            <Sparkles className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Analysis</span>
          </Button>
          <Button 
            variant={activeTab === 'chat' ? 'default' : 'ghost'} 
            size="sm" 
            className="h-8 text-xs gap-1.5"
            onClick={() => setActiveTab('chat')}
          >
            <MessageSquare className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Ask AI</span>
          </Button>
          <Button 
            variant={activeTab === 'export' ? 'default' : 'ghost'} 
            size="sm" 
            className="h-8 text-xs gap-1.5"
            onClick={() => setActiveTab('export')}
          >
            <Download className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </header>

      {/* Side-by-Side Splits */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Side: Native PDF Document Viewer */}
        <div className="flex-1 border-r border-zinc-900 bg-zinc-900/10 relative h-1/2 md:h-full">
          <iframe 
            src={doc.file_url} 
            className="w-full h-full border-none"
            title="PDF Document Viewer"
          />
        </div>

        {/* Right Side: Actionable AI Insights / Chat Workspace */}
        <div className="w-full md:w-[480px] lg:w-[550px] shrink-0 bg-zinc-950 flex flex-col h-1/2 md:h-full overflow-hidden">
          {activeTab === 'analysis' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Executive Summary */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-zinc-400 font-bold uppercase tracking-wider text-xs">
                  <BookOpen className="h-4 w-4" />
                  <span>Executive Summary</span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-900/30 border border-zinc-900 rounded-xl p-4">
                  {analysis?.summary || "No executive summary available for this document."}
                </p>
              </div>

              {/* Custom Metadata Grid */}
              {analysis?.json_data && Object.keys(analysis.json_data).length > 0 && (
                <div className="space-y-3">
                  <span className="text-zinc-400 font-bold uppercase tracking-wider text-xs block">Key Structural Fields</span>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(analysis.json_data).map(([key, val]: [string, any]) => (
                      <div key={key} className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-3">
                        <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                        <span className="text-xs font-bold text-zinc-200 mt-1 block">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AdSense In-Workspace Small Banner */}
              <div className="border border-zinc-900 bg-zinc-950 p-2.5 rounded-lg flex flex-col items-center justify-center min-h-[75px] select-none text-zinc-600 text-xs">
                <span className="text-[8px] uppercase font-mono tracking-widest text-zinc-700 mb-1">Sponsored Link</span>
                <div className="w-full flex justify-center">
                  <ins className="adsbygoogle"
                       style={{ display: "inline-block", width: "300px", height: "50px" }}
                       data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
                       data-ad-slot="3344556677"></ins>
                </div>
              </div>

              {/* Warnings / Risks */}
              {analysis?.risks && analysis.risks.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-red-400 font-bold uppercase tracking-wider text-xs">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Potential Risks & Warnings</span>
                  </div>
                  <ul className="space-y-2">
                    {analysis.risks.map((risk: string, idx: number) => (
                      <li key={idx} className="text-xs text-red-200/90 bg-red-950/20 border border-red-900/30 rounded-lg p-3 flex gap-2.5 items-start">
                        <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Items */}
              {analysis?.action_items && analysis.action_items.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-zinc-400 font-bold uppercase tracking-wider text-xs">
                    <ListTodo className="h-4 w-4" />
                    <span>Recommended Action Items</span>
                  </div>
                  <ul className="space-y-2">
                    {analysis.action_items.map((item: string, idx: number) => (
                      <li key={idx} className="text-xs text-zinc-300 bg-zinc-900/20 border border-zinc-900 rounded-lg p-3 flex gap-3 items-center">
                        <input type="checkbox" className="h-4 w-4 accent-white bg-zinc-950 rounded border-zinc-800" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted Tables */}
              {analysis?.tables_json && analysis.tables_json.length > 0 && (
                <div className="space-y-3 border-t border-zinc-900 pt-6">
                  <div className="flex items-center gap-2 text-zinc-400 font-bold uppercase tracking-wider text-xs">
                    <Table className="h-4 w-4" />
                    <span>Extracted Tabular Grids</span>
                  </div>
                  
                  {analysis.tables_json.map((table: any, idx: number) => (
                    <div key={idx} className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-4 space-y-3">
                      <h4 className="text-xs font-bold text-zinc-200 font-mono">{table.title || `Table ${idx + 1}`}</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-zinc-400">
                          <thead>
                            <tr className="border-b border-zinc-800 text-zinc-300 font-bold">
                              {table.headers?.map((h: string, hIdx: number) => (
                                <th key={hIdx} className="pb-2 pr-4">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {table.rows?.map((row: string[], rIdx: number) => (
                              <tr key={rIdx} className="border-b border-zinc-900/50 hover:bg-zinc-900/10">
                                {row.map((cell: string, cIdx: number) => (
                                  <td key={cIdx} className="py-2 pr-4 text-zinc-300 font-mono text-[11px]">{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
              
              {/* Chat history */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                    <MessageSquare className="h-8 w-8 text-zinc-700" />
                    <h4 className="text-xs font-bold text-zinc-300">Ask anything about this document</h4>
                    <p className="text-[11px] text-zinc-500 max-w-xs leading-relaxed">Questions are processed instantly using custom context schemas extracted directly from the PDF text.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chatMessages.map((msg) => {
                      const isUser = msg.role === 'user';
                      return (
                        <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[85%] rounded-xl p-3.5 text-xs leading-relaxed border ${
                            isUser 
                              ? 'bg-zinc-50 text-zinc-950 border-transparent font-medium shadow-sm' 
                              : 'bg-zinc-900/30 text-zinc-300 border-zinc-900'
                          }`}>
                            <span className="whitespace-pre-line">{msg.content}</span>
                          </div>
                        </div>
                      );
                    })}
                    {sendingChat && (
                      <div className="flex justify-start">
                        <div className="bg-zinc-900/30 text-zinc-400 border border-zinc-900 rounded-xl p-3.5 text-xs flex items-center gap-2 shimmer">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Thinking...</span>
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendChat} className="p-4 border-t border-zinc-900 bg-zinc-950 flex gap-2 shrink-0">
                <input
                  type="text"
                  placeholder="Ask a question about this document..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 h-10 rounded-lg border border-zinc-900 bg-zinc-900/10 px-4 text-xs text-zinc-200 placeholder:text-zinc-650 focus:outline-none focus:ring-1 focus:ring-zinc-700"
                  disabled={sendingChat}
                />
                <Button type="submit" size="icon" className="h-10 w-10 bg-white text-black hover:bg-zinc-200" disabled={sendingChat}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-zinc-200">Export Extracted Outcomes</h3>
                <p className="text-xs text-zinc-500 mt-1">Download raw and formatted data outputs generated by the PDFIQ document models.</p>
              </div>

              <div className="grid gap-4">
                
                {/* Download CSV */}
                {analysis?.csv_data && (
                  <Card className="border-zinc-900 bg-zinc-900/15 hover:border-zinc-800 transition-all">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-zinc-300">Tabular Grid CSV</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Extract tabular lines to open directly in Microsoft Excel, Google Sheets or Numbers.</p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={handleDownloadCSV} className="h-8 text-xs border border-zinc-800 shrink-0">
                        <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Copy JSON */}
                {analysis?.json_data && (
                  <Card className="border-zinc-900 bg-zinc-900/15 hover:border-zinc-800 transition-all">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-zinc-300">Domain JSON Object</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Copy clean structural JSON key-value records for database entries or web integrations.</p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={handleCopyJSON} className="h-8 text-xs border border-zinc-800 shrink-0 w-24">
                        {copiedText ? (
                          <>
                            <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="mr-1.5 h-3.5 w-3.5" /> JSON
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Download Markdown Summary */}
                <Card className="border-zinc-900 bg-zinc-900/15 hover:border-zinc-800 transition-all">
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-xs font-bold text-zinc-300">Executive Summary Markdown</h4>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Download a detailed Markdown file featuring summaries, key insights, risks, and tasks.</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={handleDownloadMarkdown} className="h-8 text-xs border border-zinc-800 shrink-0">
                      <Download className="mr-1.5 h-3.5 w-3.5" /> Markdown
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Bottom Large Ad Banner in Exports panel */}
              <div className="border border-zinc-900 bg-zinc-950 p-4 rounded-lg flex flex-col items-center justify-center min-h-[90px] select-none text-zinc-650 text-xs mt-6">
                <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-700 mb-1">Advertisement</span>
                <div className="w-full flex justify-center">
                  <ins className="adsbygoogle"
                       style={{ display: "inline-block", width: "300px", height: "100px" }}
                       data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
                       data-ad-slot="4455667788"></ins>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
