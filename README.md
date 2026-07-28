# 🚀 CodeStream Studio

**CodeStream Studio** is a powerful, full-stack, cloud-based Web IDE designed for developers and learners. It combines a multi-language code editor, live web previews, a built-in execution terminal, YouTube tutorial integration, and a context-aware AI assistant into one seamless workspace.

---

## ✨ Key Features

* 💻 **Multi-Language Editor:** Powered by Monaco Editor. Supports Python, C++, Java, JavaScript, TypeScript, SQL, HTML, and CSS.
* ⚡ **Live Code Execution:** Run backend languages directly in the browser via a built-in terminal using the Judge0 API. Includes an Interactive Input (stdin) tab.
* 🌐 **Smart Web Bundler:** Instantly compiles HTML, CSS, and JS files together and renders them in a Live Web Preview tab.
* 🤖 **Context-Aware AI Assistant:** Integrated with Google's Gemini AI. The AI reads your current code to answer questions, debug errors, and suggest improvements.
* 📺 **Integrated Video Player:** Paste any YouTube link to watch tutorials side-by-side with your code. Includes an auto-saving history that fetches real video thumbnails and titles.
* ☁️ **Cloud Sync & Auth:** Secure user authentication, synced Markdown notes, and chat histories using Supabase.
* 🌗 **Day/Night Mode:** Beautiful, responsive light (dimmed slate) and dark themes.
* 🎛️ **Modern UI/UX:** Built with resizable workspace panels, custom toast notifications, and sleek modal dialogs (No native browser alerts!).

---

## 🛠️ Tech Stack

* **Framework:** Next.js 14 (App Router) & React
* **Styling:** Tailwind CSS & Lucide React (Icons)
* **Editor:** `@monaco-editor/react` (Engine behind VS Code)
* **Backend & Database:** Supabase (PostgreSQL & Authentication)
* **Code Compiler API:** Judge0 (via RapidAPI/Custom Server)
* **AI Integration:** Google Gemini API
* **UI Components:** `react-resizable-panels`

---

## 🧠 How the Code Works (Architecture)

The core workspace is built inside a main React component (`WorkspaceContent`). It utilizes extensive state management to handle the complex IDE environment without reloading the page.

### 1. State Management (`useState`)
The application relies heavily on React state to manage the IDE's moving parts:
* **Files State:** A dictionary holding all virtual files (`index.html`, `main.py`, etc.), their content, and their active language.
* **UI States:** Toggles for the AI Chat, History Sidebars, Modals (New File, Save Notes, Delete), and Theme toggles.
* **Execution States:** Terminal output text, active tab selection (Terminal vs Preview vs Input), and loading spinners.

### 2. Live Web Preview Logic
When running frontend code (HTML/CSS/JS), the app intercepts the "Run" command. It takes the active HTML, dynamically injects the CSS into `<style>` tags and the JS into `<script>` tags, and passes the bundled result into an `iframe`'s `srcDoc` property for instant rendering.

### 3. Backend Execution Logic
When running backend code (Python, C++, Java), the app grabs the `activeFile.value` and the `userStdin` (custom inputs), bundles them into a JSON payload, and sends a POST request to the local `/api/runcode` route (which talks to the Judge0 compiler). The result is streamed back into the Terminal panel.

### 4. Database Syncing (Supabase)
Using `useEffect` hooks, the app listens for authentication state changes. Once a user logs in:
* It fetches their saved notes, chat histories, and video histories from PostgreSQL tables.
* It uses Row Level Security (RLS) to ensure users can only query and delete their own data.

---

## 🚀 Getting Started (Local Development)

Follow these steps to set up the project locally on your machine.

### 1. Clone the repository
```bash
git clone [https://github.com/YOUR_USERNAME/codestream-studio.git](https://github.com/YOUR_USERNAME/codestream-studio.git)
cd codestream-studio
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up Environment Variables
Create a `.env.local` file in the root directory of the project and add your API keys:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_google_gemini_api_key
```

### 4. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

---

## ⌨️ Keyboard Shortcuts

* `F5` - Instantly run your code / refresh the Web Preview.
* `Shift + Enter` - Add a new line in the AI Chat input (without sending).
* `Enter` (in Input Tab) - Instantly submit custom inputs and run the code.
* `Ctrl + A` (in Terminal) - Select only the terminal execution output.

---

## 🔒 Database Security (Supabase)
To ensure user data remains private in production, make sure to enable **Row Level Security (RLS)** in your Supabase dashboard for the `notes` and `chat_history` tables:
```sql
-- RLS Policy: Users can only view/manage their own data
(auth.uid() = user_id)
```

---

## 📝 License
This project is licensed under the MIT License.