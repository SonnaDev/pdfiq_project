"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Shield, 
  Zap, 
  MessageSquare, 
  FileJson, 
  Check, 
  ArrowRight,
  Sparkles,
  AlertTriangle,
  ClipboardList
} from "lucide-react";

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<'invoice' | 'contract' | 'research' | 'resume'>('invoice');

  const outcomes = {
    invoice: {
      title: "Invoices to Accounting Data",
      desc: "Automatically extract vendors, dates, items, tax details, bank account details, and totals into clean database records and CSV tables.",
      input: "invoice_2026_05.pdf (142 KB)",
      badge: "Accounting",
      items: [
        { label: "Vendor Name", val: "Apex Cloud Services LLC" },
        { label: "Invoice Total", val: "$1,450.00 USD" },
        { label: "Due Date", val: "June 15, 2026" },
        { label: "IBAN Detected", val: "DE89 3704 0044..." },
        { label: "Tax Rate", val: "19% VAT ($231.51)" }
      ],
      insights: [
        "Duplicate invoice warning: matches previous Apex Cloud entry on 2026-04-28.",
        "Due in 18 days. Fits net-30 terms."
      ]
    },
    contract: {
      title: "Contracts to Risk Analysis",
      desc: "Identify legal liabilities, indemnifications, termination penalties, renewal parameters, and potential red flags instantly.",
      input: "vendor_sla_draft.pdf (1.2 MB)",
      badge: "Legal Operations",
      items: [
        { label: "Contract Value", val: "Unlimited / Usage-Based" },
        { label: "Renewal Clause", val: "Auto-renew (60 days notice)" },
        { label: "Liability Cap", val: "1.5x Annual Fees Paid" },
        { label: "Governing Law", val: "State of Delaware, USA" },
        { label: "Termination", val: "30 days for convenience" }
      ],
      insights: [
        "Unfavorable Clause: Section 9.2 permits vendor to modify service levels unilaterally with 10 days email notice.",
        "Auto-renewal requires manual calendar tickler by October 12, 2026."
      ]
    },
    research: {
      title: "Research Papers to Study Notes",
      desc: "Synthesize hundreds of pages of academic literature into structured study sheets, detailing methodology, findings, and limits.",
      input: "quantum_coherence_v2.pdf (4.8 MB)",
      badge: "Academic",
      items: [
        { label: "Methodology", val: "Helium-3 cryogenics with microwave resonators" },
        { label: "Key Theory", val: "Superconducting qubit coherence length extension" },
        { label: "Sample Size", val: "14 test chips, 400 runs each" },
        { label: "Limitations", val: "Thermal noise dominant above 20mK" }
      ],
      insights: [
        "Disputes prior findings from Hawking et al. (2024) regarding coherence degradation rate.",
        "Provides exact Hamiltonian equations for superconducting junction tuning."
      ]
    },
    resume: {
      title: "Resumes to Candidate Scoring",
      desc: "Evaluate candidates automatically based on custom scoring definitions, mapping experience, skills, and credentials.",
      input: "alex_chen_senior_swe.pdf (290 KB)",
      badge: "Recruitment",
      items: [
        { label: "Candidate Name", val: "Alex Chen" },
        { label: "Total Experience", val: "6.5 Years" },
        { label: "Primary Stack", val: "Next.js, Go, Kubernetes" },
        { label: "Education", val: "B.S. Computer Science, Stanford" },
        { label: "Overall Score", val: "94 / 100" }
      ],
      insights: [
        "Excellent architectural experience: led migration of Go microservices.",
        "Lacks direct experience in C++ (listed as desired on job posting)."
      ]
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Grid Pattern Background overlay */}
      <div className="absolute inset-0 -z-50 h-full w-full bg-zinc-950 bg-[linear-gradient(to_right,#0f0f13_1px,transparent_1px),linear-gradient(to_bottom,#0f0f13_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-950 shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">PDF<span className="text-zinc-400">IQ</span></span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
            <a href="#features" className="transition-colors hover:text-white">Features</a>
            <a href="#outcomes" className="transition-colors hover:text-white">Outcomes</a>
            <a href="#about" className="transition-colors hover:text-white">Why Free?</a>
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200 shadow font-semibold">Open App (Free)</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative px-4 pt-20 pb-16 text-center sm:px-6 lg:pt-32 lg:pb-24">
          <div className="mx-auto max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/60 px-3.5 py-1 text-xs text-zinc-300 backdrop-blur-sm mb-6">
              <Badge variant="success" className="bg-emerald-950/60 text-emerald-300 border-emerald-900/40 text-[10px] px-1.5 py-0">100% FREE</Badge>
              <span>Instant AI PDF Insights & OCR — No Sign Up Required</span>
            </div>
            
            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-50 sm:text-6xl lg:text-7xl leading-tight">
              Actionable insights. <br />
              <span className="bg-gradient-to-r from-zinc-200 via-zinc-400 to-zinc-600 bg-clip-text text-transparent">Fully free document intelligence.</span>
            </h1>
            
            <p className="mx-auto mt-6 max-w-xl text-lg text-zinc-400">
              PDFIQ extracts unstructured document text, organizes tabular grids, highlights hidden risks, and generates clean CSV, JSON, and summaries. Supported by AdSense.
            </p>

            <div className="mt-10 flex justify-center items-center">
              <Link href="/dashboard" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto bg-white text-black hover:bg-zinc-200 font-bold px-8 py-6 rounded-lg text-base">
                  Start Extracting Instantly <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>

            {/* Micro-glow beneath hero */}
            <div className="absolute top-[30%] left-1/2 -z-10 h-[300px] w-[50%] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-[120px]" />
          </div>

          {/* AdSense Top Header Banner Placeholder */}
          <div className="mx-auto mt-12 max-w-4xl border border-zinc-900 bg-zinc-950 p-4 rounded-lg flex flex-col items-center justify-center min-h-[90px] select-none text-zinc-600 text-xs">
            <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-700 mb-1">Sponsored Advertisement</span>
            <div className="w-full flex justify-center">
              {/* AdSense Banner Container */}
              <ins className="adsbygoogle"
                   style={{ display: "inline-block", width: "728px", height: "90px" }}
                   data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
                   data-ad-slot="1234567890"></ins>
            </div>
          </div>

          {/* Product UI Mockup */}
          <div className="mx-auto mt-12 max-w-5xl rounded-xl border border-zinc-800 bg-zinc-900/40 p-2 shadow-2xl backdrop-blur-sm">
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-950 p-4">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-3 mb-4">
                <div className="flex items-center gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-zinc-800" />
                  <div className="h-3 w-3 rounded-full bg-zinc-800" />
                  <div className="h-3 w-3 rounded-full bg-zinc-800" />
                  <span className="text-xs text-zinc-600 ml-2">pdfiq.com/workspace/doc_demo</span>
                </div>
                <Badge variant="success" className="bg-emerald-950/60 text-emerald-300 border-emerald-900/40">Free Tool</Badge>
              </div>

              {/* Workspace Split Demo */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-left">
                {/* Left Side: Mock PDF View */}
                <div className="md:col-span-5 rounded-lg border border-zinc-900 bg-zinc-900/10 p-4 min-h-[300px] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-zinc-900 pb-2 mb-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-zinc-400" />
                        <span className="text-xs font-semibold text-zinc-200 truncate">invoice_apex_services.pdf</span>
                      </div>
                      <span className="text-[10px] text-zinc-600">Page 1 of 1</span>
                    </div>
                    {/* Fake OCR Lines */}
                    <div className="space-y-2">
                      <div className="h-4 w-1/3 rounded bg-zinc-800/40 shimmer" />
                      <div className="h-3.5 w-1/2 rounded bg-zinc-800/20 shimmer" />
                      <div className="h-3 w-2/3 rounded bg-zinc-800/20 shimmer" />
                      <div className="h-10 w-full rounded border border-zinc-900 bg-zinc-900/10 p-2 text-[10px] text-zinc-500 font-mono">
                        APEX CLOUD SERVICES LLC <br />
                        INVOICE #INV-2026-904 | DATE: 2026-05-28
                      </div>
                      <div className="h-3.5 w-1/4 rounded bg-zinc-800/20 shimmer" />
                      <div className="h-3.5 w-5/6 rounded bg-zinc-800/20 shimmer" />
                    </div>
                  </div>
                  <div className="text-[10px] text-zinc-600 font-mono">Extracted via OCR Engine v2.4</div>
                </div>

                {/* Right Side: Mock Structured Outputs */}
                <div className="md:col-span-7 flex flex-col gap-4">
                  <div className="rounded-lg border border-zinc-900 bg-zinc-900/30 p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="h-4 w-4 text-zinc-200" />
                      <span className="text-xs font-bold text-zinc-100 uppercase tracking-wider">AI Structured Analysis</span>
                    </div>
                    {/* Insights Tab Mock */}
                    <div className="space-y-3">
                      <div>
                        <h4 className="text-xs font-semibold text-zinc-300">Executive Summary</h4>
                        <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                          This document is a service billing invoice from Apex Cloud Services for standard database cluster compute hosting. Period covers May 1 to May 28, 2026.
                        </p>
                      </div>

                      <div className="border-t border-zinc-900 pt-3">
                        <h4 className="text-xs font-semibold text-zinc-300">Extracted Key Fields</h4>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <div className="rounded border border-zinc-900 bg-zinc-900/40 p-2">
                            <span className="text-[9px] text-zinc-500 block">Total Due</span>
                            <span className="text-xs font-semibold text-zinc-200">$1,450.00</span>
                          </div>
                          <div className="rounded border border-zinc-900 bg-zinc-900/40 p-2">
                            <span className="text-[9px] text-zinc-500 block">Payment Terms</span>
                            <span className="text-xs font-semibold text-zinc-200">Net 30</span>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-zinc-900 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-semibold text-zinc-300">Extracted Table</span>
                          <span className="text-[9px] text-indigo-400 font-mono">Export Available</span>
                        </div>
                        <div className="mt-2 overflow-x-auto">
                          <table className="w-full text-[10px] text-zinc-400">
                            <thead>
                              <tr className="border-b border-zinc-800 text-zinc-200">
                                <th className="text-left pb-1">Item</th>
                                <th className="text-right pb-1">Qty</th>
                                <th className="text-right pb-1">Price</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="border-b border-zinc-900/50">
                                <td className="py-1">DB Compute (vCPU-Hours)</td>
                                <td className="text-right py-1">2,000</td>
                                <td className="text-right py-1">$1,000.00</td>
                              </tr>
                              <tr>
                                <td className="py-1">Storage SSD (GB-Month)</td>
                                <td className="text-right py-1">3,000</td>
                                <td className="text-right py-1">$450.00</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Outcome Section */}
        <section id="outcomes" className="border-y border-zinc-900 bg-zinc-950 px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-5xl">
            <div className="text-center max-w-xl mx-auto mb-16">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Outputs designed for action.
              </h2>
              <p className="mt-4 text-zinc-400">
                Stop opening PDFs just to copy text. PDFIQ focuses on your final intent, automatically structuring key data.
              </p>
            </div>

            {/* Tabs Selector */}
            <div className="flex flex-wrap justify-center gap-2 mb-10">
              {Object.keys(outcomes).map((key) => {
                const isActive = activeTab === key;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key as any)}
                    className={`px-4 py-2 text-sm font-semibold rounded-lg border transition-all ${
                      isActive 
                        ? 'bg-zinc-50 border-transparent text-zinc-950 shadow-md scale-105' 
                        : 'border-zinc-800 bg-zinc-900/30 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                    }`}
                  >
                    {key.charAt(0).toUpperCase() + key.slice(1) + "s"}
                  </button>
                );
              })}
            </div>

            {/* Display Active Tab Details */}
            <Card className="border-zinc-800 bg-zinc-900/30 shadow-xl">
              <CardContent className="p-6 md:p-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div>
                  <Badge variant="success" className="mb-4">{outcomes[activeTab].badge}</Badge>
                  <h3 className="text-2xl font-extrabold text-white mb-3">
                    {outcomes[activeTab].title}
                  </h3>
                  <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                    {outcomes[activeTab].desc}
                  </p>
                  
                  <div className="rounded-lg bg-zinc-950/80 p-4 border border-zinc-900">
                    <span className="text-xs text-zinc-500 font-bold block mb-2 uppercase tracking-wider">AI Flags & Insights</span>
                    <ul className="space-y-2.5">
                      {outcomes[activeTab].insights.map((insight, idx) => (
                        <li key={idx} className="text-xs text-zinc-300 flex items-start gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 text-zinc-400 shrink-0 mt-0.5" />
                          <span>{insight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg bg-zinc-950 p-6 border border-zinc-900">
                  <div className="flex items-center justify-between border-b border-zinc-900 pb-3 mb-4">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <FileText className="h-3.5 w-3.5 text-zinc-500" />
                      <span>{outcomes[activeTab].input}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] text-zinc-400">Extracted JSON</Badge>
                  </div>

                  <div className="space-y-3.5 font-mono">
                    {outcomes[activeTab].items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs border-b border-zinc-900/50 pb-2">
                        <span className="text-zinc-500 font-medium">{item.label}</span>
                        <span className="text-zinc-200 font-semibold">{item.val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="px-4 py-20 sm:px-6 lg:py-28 max-w-5xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-white">Full-suite document intelligence.</h2>
            <p className="mt-4 text-zinc-400">
              Engineered with advanced language model integration, custom OCR, and lightning fast streaming.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-zinc-800 bg-zinc-900/10">
              <CardContent className="p-6">
                <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-900 text-zinc-100 border border-zinc-800 mb-4">
                  <Zap className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">Speedy Text OCR</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  Upload scanned and digital PDFs. Our native parsers extract exact characters, headers, and metadata tables in seconds.
                </p>
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/10">
              <CardContent className="p-6">
                <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-900 text-zinc-100 border border-zinc-800 mb-4">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">Document Chatbot</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  Ask complex questions, extract specific page details, or ask the AI to write draft email responses based purely on document facts.
                </p>
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/10">
              <CardContent className="p-6">
                <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-900 text-zinc-100 border border-zinc-800 mb-4">
                  <FileJson className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">Export Anywhere</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  Download tables as CSV, copy clean JSON formatting for database seeds, or export the full executive summary directly.
                </p>
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/10">
              <CardContent className="p-6">
                <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-900 text-zinc-100 border border-zinc-800 mb-4">
                  <Shield className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">Strict Data Security</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  Your files are stored in private local directory caches or secure RLS policies depending on your configuration setup.
                </p>
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/10">
              <CardContent className="p-6">
                <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-900 text-zinc-100 border border-zinc-800 mb-4">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">Zero Configuration</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  Start using the application immediately without signing up. We process files completely free under our anonymous local workspaces.
                </p>
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/10">
              <CardContent className="p-6">
                <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-zinc-900 text-zinc-100 border border-zinc-800 mb-4">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">Outcome Classifiers</h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  Select specialized prompts for resumes, invoices, contracts, or research papers. Get insights tailored for your specific domain immediately.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* AdSense Mid Banner Placeholder */}
        <div className="mx-auto max-w-4xl border border-zinc-900 bg-zinc-950 p-4 rounded-lg flex flex-col items-center justify-center min-h-[90px] select-none text-zinc-600 text-xs mb-16">
          <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-700 mb-1">Sponsored Advertisement</span>
          <div className="w-full flex justify-center">
            <ins className="adsbygoogle"
                 style={{ display: "inline-block", width: "728px", height: "90px" }}
                 data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
                 data-ad-slot="1122334455"></ins>
          </div>
        </div>

        {/* Why Free Section (Monetization explanation instead of Pricing) */}
        <section id="about" className="border-t border-zinc-900 bg-zinc-950 px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-3xl text-center space-y-8">
            <div className="max-w-xl mx-auto text-center space-y-4">
              <Badge variant="success" className="bg-emerald-950/60 text-emerald-300 border-emerald-900/40">FREE MODEL</Badge>
              <h2 className="text-3xl font-extrabold text-white">How is PDFIQ 100% Free?</h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Rather than charging monthly subscription fees or forcing users to create accounts, we monetized the PDFIQ document tool using Google AdSense.
              </p>
            </div>

            <Card className="border-zinc-800 bg-zinc-900/40 p-6 md:p-10 text-left">
              <CardContent className="space-y-6">
                <div className="flex gap-4 items-start">
                  <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-200 shrink-0 font-bold">1</div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-200">No Paywalls, Ever</h4>
                    <p className="text-xs text-zinc-400 mt-1">Upload unlimited invoices, legal SLA files, CVs, or study notes. All features including tabular grid extraction and chat are unlocked for everyone.</p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-200 shrink-0 font-bold">2</div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-200">Browser Anonymous Session Storage</h4>
                    <p className="text-xs text-zinc-400 mt-1">Documents are stored locally in your browser's private sandbox workspace. We never request passwords, emails, or personal billing credentials.</p>
                  </div>
                </div>

                <div className="flex gap-4 items-start">
                  <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-200 shrink-0 font-bold">3</div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-200">Supported by Banner Ads</h4>
                    <p className="text-xs text-zinc-400 mt-1">We render standard responsive banner ads in the dashboard sidebar and document workspaces. If you enjoy the tool, please support us by keeping your ad blocker disabled!</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Link href="/dashboard" className="inline-block mt-4">
              <Button size="lg" className="bg-white text-black hover:bg-zinc-200 font-bold">
                Launch Workspace Dashboard
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-8 px-4 text-center sm:px-6">
        <div className="container mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-zinc-400">PDFIQ</span>
            <span>© {new Date().getFullYear()} PDFIQ Inc. All rights reserved.</span>
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-zinc-300 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-zinc-300 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-zinc-300 transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
