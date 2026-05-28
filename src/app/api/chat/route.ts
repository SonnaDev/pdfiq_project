import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { openai } from '@/lib/openai';

export async function POST(req: NextRequest) {
  try {
    const isMock = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                   process.env.NEXT_PUBLIC_SUPABASE_URL.includes("dummy-supabase-project") || 
                   process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-id");

    if (isMock) {
      const { messages } = await req.json();
      const lastMessage = messages[messages.length - 1]?.content || "";
      
      const mockReply = `This is a simulated AI response answering your query: "${lastMessage}".
      
Since you are running PDFIQ in Local Mock Mode, I don't have access to an active OpenAI API key or Supabase vector store, but I can still simulate the workspace chat!
Here are some document facts I've simulated:
- **File status**: Fully simulated
- **Analysis context**: Invoices, contracts, resumes, and study sheets can be fully tested.
- **Export status**: Tabular grids and CSV values are generated dynamically on upload.

You can configure real OpenAI and Supabase credentials in \`.env.local\` to enable live GPT-4o analysis and Q&A chat.`;

      const encoder = new TextEncoder();
      const customStream = new ReadableStream({
        async start(controller) {
          const words = mockReply.split(" ");
          for (const word of words) {
            controller.enqueue(encoder.encode(word + " "));
            await new Promise(resolve => setTimeout(resolve, 80));
          }
          controller.close();
        },
      });

      return new Response(customStream, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
        },
      });
    }

    const supabase = await createClient();

    // 1. Authenticate user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse request body
    const { documentId, messages } = await req.json();
    if (!documentId || !messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Missing documentId or messages' }, { status: 400 });
    }

    // 3. Fetch document details to get text context
    const { data: document, error: dbError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', user.id)
      .single();

    if (dbError || !document) {
      return NextResponse.json({ error: 'Document not found or access denied' }, { status: 404 });
    }

    if (!document.extracted_text) {
      return NextResponse.json({
        error: 'Document text context is empty. Please run analysis first.'
      }, { status: 400 });
    }

    // 4. Build message payload for OpenAI
    const systemMessage = {
      role: 'system' as const,
      content: `You are PDFIQ, a powerful document intelligence assistant.
You are chatting with a user about their uploaded document: "${document.file_name}".
Here is the complete extracted text of the document:
---
${document.extracted_text}
---
Answer the user's questions contextually, using ONLY facts directly from the document above.
If the answer cannot be found in the document, reply: "I couldn't find that information in the document." and then give a polite, brief explanation based on general knowledge if appropriate, but clearly distinguish it from document content.
Keep your responses clean, readable (use Markdown formatting like bolding, lists, and code blocks), and direct.`
    };

    // Keep only the last 10 messages for token context management
    const conversationHistory = messages.slice(-10).map((msg: any) => ({
      role: (msg.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user',
      content: String(msg.content),
    }));

    // 5. Call OpenAI streaming API
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [systemMessage, ...conversationHistory],
      stream: true,
      temperature: 0.2, // Low temperature for high factual accuracy
    });

    // 6. Create streaming response
    const encoder = new TextEncoder();
    const customStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of response) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              controller.enqueue(encoder.encode(content));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(customStream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });

  } catch (error: any) {
    console.error('Chat API route error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
