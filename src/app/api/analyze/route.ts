import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { extractTextFromPDF } from '@/lib/pdf-parser';
import { analyzeDocumentText } from '@/lib/openai';

export async function POST(req: NextRequest) {
  try {
    const isMock = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                   process.env.NEXT_PUBLIC_SUPABASE_URL.includes("dummy-supabase-project") || 
                   process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-id");

    if (isMock) {
      const { documentType = 'general' } = await req.json();
      const mockAnalysis = getMockAnalysisForType(documentType);
      
      // Simulate network delay for realistic experience
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return NextResponse.json({
        success: true,
        analysis: mockAnalysis
      });
    }

    const supabase = await createClient();
    
    // 1. Authenticate user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse request payload
    const { documentId } = await req.json();
    if (!documentId) {
      return NextResponse.json({ error: 'Missing documentId' }, { status: 400 });
    }

    // 3. Fetch document details from DB
    const { data: document, error: dbError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', user.id)
      .single();

    if (dbError || !document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // 4. Fetch profile to check subscription status & limits
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }


    // 5. Download file from Supabase Storage
    const { data: fileBlob, error: downloadError } = await supabase
      .storage
      .from('pdfs')
      .download(document.storage_path);

    if (downloadError || !fileBlob) {
      console.error('Storage download error:', downloadError);
      await supabase
        .from('documents')
        .update({ status: 'failed' })
        .eq('id', documentId);
      return NextResponse.json({ error: 'Failed to download PDF from storage' }, { status: 500 });
    }

    // 6. Extract text from PDF buffer
    const arrayBuffer = await fileBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    let text = '';
    try {
      const parseResult = await extractTextFromPDF(buffer);
      text = parseResult.text;
    } catch (parseErr) {
      console.error('PDF parsing error:', parseErr);
      await supabase
        .from('documents')
        .update({ status: 'failed' })
        .eq('id', documentId);
      return NextResponse.json({ error: 'Failed to extract text from PDF file' }, { status: 500 });
    }

    if (!text.trim()) {
      await supabase
        .from('documents')
        .update({ status: 'failed' })
        .eq('id', documentId);
      return NextResponse.json({ error: 'Document appears to be empty or unscannable' }, { status: 400 });
    }

    // 7. Determine document type (use simple classifier or let OpenAI handle it)
    const docType = document.document_type || 'general';

    // 8. Generate structured AI outputs using OpenAI
    let analysis;
    try {
      analysis = await analyzeDocumentText(text, docType);
    } catch (openaiErr) {
      console.error('OpenAI generation error:', openaiErr);
      await supabase
        .from('documents')
        .update({ status: 'failed' })
        .eq('id', documentId);
      return NextResponse.json({ error: 'AI analysis failed' }, { status: 500 });
    }

    // 9. Update document in DB with extracted text and status completed
    const { error: updateDocError } = await supabase
      .from('documents')
      .update({
        extracted_text: text,
        status: 'completed'
      })
      .eq('id', documentId);

    if (updateDocError) {
      console.error('Error updating document status:', updateDocError);
      return NextResponse.json({ error: 'Error saving extraction details' }, { status: 500 });
    }

    // 10. Insert analysis results into DB
    const { error: insertAnalysisError } = await supabase
      .from('analysis_results')
      .insert({
        document_id: documentId,
        summary: analysis.summary,
        tables_json: analysis.tables,
        csv_data: analysis.csv_data,
        json_data: analysis.json_data,
        insights: analysis.insights,
        risks: analysis.risks,
        action_items: analysis.action_items
      });

    if (insertAnalysisError) {
      console.error('Error saving analysis results:', insertAnalysisError);
      return NextResponse.json({ error: 'Error saving analysis outcomes' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      analysis
    });

  } catch (globalError: any) {
    console.error('Global analysis route error:', globalError);
    return NextResponse.json({ error: globalError.message || 'Internal Server Error' }, { status: 500 });
  }
}

function getMockAnalysisForType(docType: string) {
  if (docType === 'invoice') {
    return {
      summary: "Apex Cloud Services computed hosting and storage invoice. Total invoice charge is $1,450.00 USD with net-30 terms.",
      insights: [
        "Compute cluster vCPU hours increased by 18% compared to previous invoice cycle.",
        "Applied discount code DB_PROMO_2026 was accepted, saving $150.00.",
        "Payment details matches prior bank registry information."
      ],
      risks: [
        "Payment is due on June 15, 2026. Avoid late fees by processing in current batch.",
        "Storage rates are uncontracted; check with vendor to lock SSD pricing."
      ],
      action_items: [
        "Approve total payout of $1,450.00.",
        "File under AP ledger category 'Cloud Infrastructure Computed'."
      ],
      tables: [{
        title: "Line Item Details",
        headers: ["Description", "Quantity", "Rate", "Total"],
        rows: [
          ["Database Compute Hosting", "2,000 vCPU-Hours", "$0.50", "$1,000.00"],
          ["Database High-Speed Storage", "3,000 GB-Month", "$0.15", "$450.00"]
        ]
      }],
      json_data: {
        vendorName: "Apex Cloud Services LLC",
        invoiceId: "INV-2026-904",
        totalAmount: "$1,450.00",
        dueDate: "2026-06-15",
        taxRate: "19%"
      },
      csv_data: "Description,Quantity,Rate,Total\nDatabase Compute hosting,2,000 vCPU-Hours,$0.50,$1,000.00\nDatabase High-Speed Storage,3,000 GB-Month,$0.15,$450.00"
    };
  } else if (docType === 'contract') {
    return {
      summary: "Standard Vendor Service Level Agreement (SLA) outlining compute liabilities, renewal rules, and performance metrics.",
      insights: [
        "Service availability target is set to 99.9% uptime monthly.",
        "Governing law is designated as the State of Delaware, USA.",
        "Client receives credits for any outage exceeding 60 consecutive minutes."
      ],
      risks: [
        "Auto-renewal window is 60 days before expiration. Flag for review by October 12, 2026.",
        "Indemnification cap is set to a maximum of 1.5x the annual SLA contract value, which is low for critical hosting."
      ],
      action_items: [
        "Add renewal date reminder tickler to legal operations calendar.",
        "Negotiate Section 9.2 (unilateral modifications) before final signature."
      ],
      tables: [{
        title: "SLA Availability Credits",
        headers: ["Monthly Uptime %", "Service Credit Penalty %"],
        rows: [
          ["99.9% to 99.5%", "10% of monthly fee"],
          ["99.5% to 99.0%", "25% of monthly fee"],
          ["Below 99.0%", "50% of monthly fee"]
        ]
      }],
      json_data: {
        governingLaw: "State of Delaware",
        renewalWindow: "60 Days",
        uptimeCommitment: "99.9%",
        liabilityCap: "1.5x Fees"
      },
      csv_data: "Monthly Uptime %,Service Credit Penalty %\n99.9% to 99.5%,10% of monthly fee\n99.5% to 99.0%,25% of monthly fee\nBelow 99.0%,50% of monthly fee"
    };
  } else if (docType === 'research') {
    return {
      summary: "Academic study paper exploring quantum qubit coherence optimization utilizing Helium-3 sub-kelvin microwave resonators.",
      insights: [
        "Superconducting qubit coherence length extended by 22% using custom tuning junctions.",
        "Identified thermal noise parameters above 20mK as the primary degradation source.",
        "Resonators showed 94% retention rate under magnetic shielding."
      ],
      risks: [
        "Requires highly specialized cryogenic configurations, making replication extremely expensive.",
        "Potential sample size bias: tested only 14 chips across identical resonator batches."
      ],
      action_items: [
        "Review quantum Hamiltonian tuning equations in Section 4.1.",
        "Incorporate resonator thermal noise profiles in upcoming cryo simulations."
      ],
      tables: [{
        title: "Cryogenic Coherence Retentions",
        headers: ["Temperature (mK)", "Coherence Time (us)", "Loss Quotient"],
        rows: [
          ["10mK", "120 us", "0.02"],
          ["15mK", "95 us", "0.08"],
          ["20mK", "60 us", "0.24"]
        ]
      }],
      json_data: {
        researchTopic: "Quantum Qubit Resonators",
        primaryAuthor: "Dr. Rachel Green",
        coherenceGain: "+22%",
        noiseThreshold: "20mK"
      },
      csv_data: "Temperature (mK),Coherence Time (us),Loss Quotient\n10mK,120 us,0.02\n15mK,95 us,0.08\n20mK,60 us,0.24"
    };
  } else if (docType === 'resume') {
    return {
      summary: "Senior Software Engineer candidate resume with extensive experience in Next.js, Go microservices, and Kubernetes architectures.",
      insights: [
        "Demonstrated leadership: led migration of legacy backend to Go, reducing compute costs by 30%.",
        "Strong academic credentials: B.S. in Computer Science from Stanford University.",
        "Active open-source contributor: maintainer of popular developer tooling projects."
      ],
      risks: [
        "Has limited direct experience with C++ (listed as a nice-to-have requirement on the job description).",
        "Short average tenure: changed roles three times in the last 4.5 years."
      ],
      action_items: [
        "Schedule first-round technical architecture review call.",
        "Ask details regarding Go microservice scaling strategies during interviewer panel."
      ],
      tables: [{
        title: "Candidate Scoring Profile",
        headers: ["Evaluation Category", "Score (1-100)", "Competency Level"],
        rows: [
          ["Frontend (React/Next.js)", "95", "Expert"],
          ["Backend Architecture (Go/K8s)", "92", "Expert"],
          ["System Optimization", "88", "Senior"]
        ]
      }],
      json_data: {
        candidateName: "Alex Chen",
        overallScore: "94 / 100",
        totalExperience: "6.5 Years",
        primaryStack: "React, Go, Kubernetes"
      },
      csv_data: "Evaluation Category,Score (1-100),Competency Level\nFrontend (React/Next.js),95,Expert\nBackend Architecture (Go/K8s),92,Expert\nSystem Optimization,88,Senior"
    };
  } else {
    return {
      summary: "General executive summary outlining key document topics, notes, action items, and structured reference tables.",
      insights: [
        "Main text content extracted and structured successfully.",
        "Domain classifier matched standard templates.",
        "High information density identified in paragraphs."
      ],
      risks: [
        "Specific category tags not assigned. File analyzed under generic parameters."
      ],
      action_items: [
        "Confirm categorization values before sharing final data spreadsheet."
      ],
      tables: [{
        title: "Extracted Reference Parameters",
        headers: ["Reference ID", "Metadata Category", "Parameter Value"],
        rows: [
          ["REF-001", "Extraction Confidence", "High (98.4%)"],
          ["REF-002", "Doc Type Classification", "General Notes"]
        ]
      }],
      json_data: {
        documentName: "General Notes Upload",
        parseStatus: "Completed",
        pageCount: "1",
        confidenceLevel: "98%"
      },
      csv_data: "Reference ID,Metadata Category,Parameter Value\nREF-001,Extraction Confidence,High (98.4%)\nREF-002,Doc Type Classification,General Notes"
    };
  }
}
