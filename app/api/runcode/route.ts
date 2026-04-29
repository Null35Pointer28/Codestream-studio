import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { language, code } = await req.json();

    // Prevent frontend languages from hitting the backend
    if (language === 'html' || language === 'css') {
      return NextResponse.json({ output: "HTML and CSS run in the Web Preview tab, not the terminal." });
    }

    // Mapping for Judge0 (Demo Server IDs)
    const languageMap: Record<string, number> = {
      python: 71,      // Python 3.8.1
      javascript: 63,  // Node.js 12.14.0 (for backend JS testing)
      cpp: 54,         // C++ (GCC 9.2.0)
      java: 62,        // Java (OpenJDK 13.0.1)
      typescript: 74,  // TypeScript 3.7.4
      sql: 82          // SQLite 3.31.1
    };

    const languageId = languageMap[language];
    if (!languageId) return NextResponse.json({ output: `Language ${language} not supported.` });

    // Send to the Judge0 Free Community Server
    const response = await fetch("https://ce.judge0.com/submissions?base64_encoded=false&wait=true", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_code: code,
        language_id: languageId,
      })
    });

    if (!response.ok) {
        return NextResponse.json({ output: `Judge0 Server Error: ${response.statusText}` });
    }

    const data = await response.json();

    // Standard Judge0 output fields
    const output = data.stdout || data.stderr || data.compile_output || "Execution finished successfully with no printed output.";
    
    return NextResponse.json({ output });

  } catch (error: any) {
    return NextResponse.json({ output: `System Error: ${error.message}` });
  }
}