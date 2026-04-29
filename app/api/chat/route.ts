import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '@/lib/supabase'; 

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
  try {
    const { message, code, language, userId, chatId } = await req.json();

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ reply: "⚠️ Error: GEMINI_API_KEY is missing in your .env.local file." });
    }

    // FIX: Added "-latest" to resolve the 404 Not Found error
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
      You are 'CodeStream AI', an expert programming assistant built into a Web IDE.
      The user is currently writing code in ${language}.
      
      Here is their current code editor content:
      \`\`\`${language}
      ${code}
      \`\`\`

      User's question: "${message}"

      Please provide a highly helpful, concise answer. If providing code, use proper markdown blocks.
    `;

    const result = await model.generateContent(prompt);
    const aiReply = result.response.text();

    if (userId) {
      if (chatId) {
        const { data: existingChat } = await supabase.from('chat_history').select('messages').eq('id', chatId).single();
        if (existingChat) {
          const updatedMessages = [
            ...existingChat.messages, 
            { role: 'user', content: message }, 
            { role: 'ai', content: aiReply }
          ];
          await supabase.from('chat_history').update({ messages: updatedMessages, updated_at: new Date().toISOString() }).eq('id', chatId);
        }
      } else {
        const title = message.length > 30 ? message.substring(0, 30) + '...' : message;
        await supabase.from('chat_history').insert({
          user_id: userId,
          title: title,
          messages: [
            { role: 'ai', content: "Hello! I can see your code. How can I help you today?" },
            { role: 'user', content: message },
            { role: 'ai', content: aiReply }
          ],
          updated_at: new Date().toISOString()
        });
      }
    }

    return NextResponse.json({ reply: aiReply });

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json({ reply: `⚠️ AI Backend Error: ${error.message}` }, { status: 500 });
  }
}