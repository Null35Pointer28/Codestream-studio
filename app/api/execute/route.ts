import { NextResponse } from 'next/server';

// Map our frontend language names to Piston's required language identifiers
const LANGUAGE_VERSIONS: Record<string, string> = {
  javascript: "18.15.0",
  python: "3.10.0",
  cpp: "10.2.0",
  java: "15.0.2",
  typescript: "5.0.3",
  sql: "3.36.0", 
};

const PISTON_LANGUAGE_MAP: Record<string, string> = {
  javascript: "javascript",
  python: "python",
  cpp: "cpp",
  java: "java",
  typescript: "typescript",
  sql: "sqlite3", 
};

export async function POST(request: Request) {
  try {
    const { language, code } = await request.json();

    const mappedLanguage = PISTON_LANGUAGE_MAP[language];
    const version = LANGUAGE_VERSIONS[language];

    if (!mappedLanguage || !version) {
      return NextResponse.json(
        { error: `Language '${language}' is not supported yet.` },
        { status: 400 }
      );
    }

    // Call the Piston API to execute the code safely
    const response = await fetch("https://emkc.org/api/v2/piston/execute", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        language: mappedLanguage,
        version: version,
        files: [
          {
            content: code,
          },
        ],
      }),
    });

    const data = await response.json();

    // Check if the execution failed or succeeded
    if (data.compile && data.compile.code !== 0) {
      return NextResponse.json({ output: data.compile.output, isError: true });
    }

    return NextResponse.json({ output: data.run.output, isError: data.run.code !== 0 });

  } catch (error) {
    console.error("Execution Error:", error);
    return NextResponse.json(
      { error: "Failed to connect to the execution engine." },
      { status: 500 }
    );
  }
}