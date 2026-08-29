# UrbanGaon Assist — Internal Helpdesk & Policy Knowledge Hub

**UrbanGaon Assist** is an AI-powered internal HR, IT, and Company Policy knowledge assistant. It allows HR and admins to upload company policy PDFs directly to Google Drive, automatically extracts and caches document text in MongoDB, indexes vector embeddings via Gemini, and provides real-time streaming RAG (Retrieval-Augmented Generation) answers to employee queries.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    A[Admin / HR] -->|Upload Policy PDF| B[/api/documents/upload]
    B -->|Service Account JWT| C[Google Drive API]
    C -->|Return driveFileId| B
    B -->|Extract Text| D[pdf-parse]
    B -->|Chunk & Embed| E[Gemini Embedding Model]
    E -->|768-dim Vector Chunks| F[(MongoDB Atlas)]
    B -->|Mongoose Schema Validation| F

    G[Employee] -->|Ask Policy / HR Question| H[/api/chat]
    H -->|Query Embedding| E
    H -->|Atlas $vectorSearch / In-Memory Cosine| F
    F -->|Retrieve Relevant Policy Sections| H
    H -->|Prompt + Context| I[Gemini 2.5 Flash]
    I -->|Token-by-token Stream + Needs HR| G
```

---

## 📁 Repository Structure

```text
├── app/
│   ├── api/
│   │   ├── auth/sync/route.js            # Syncs Firebase auth events with MongoDB audit logs
│   │   ├── chat/route.js                 # Gemini 2.5 Flash streaming chat with Policy RAG
│   │   ├── conversations/route.js        # User conversation history list
│   │   ├── conversations/[id]/route.js   # Single conversation thread retriever
│   │   ├── documents/route.js            # List & Delete company policy documents
│   │   └── documents/upload/route.js     # Uploads to Google Drive, extracts PDF, generates RAG chunks
│   ├── components/
│   │   └── KnowledgeBasePortal.jsx       # Policy upload, categories, Drive links & indexing UI
│   ├── login/page.jsx                    # Firebase authentication sign-in screen
│   ├── register/page.jsx                 # User self-registration screen
│   ├── globals.css                       # Global styles, Tailwind CSS, typography
│   ├── layout.jsx                        # Root layout with AuthProvider & Geist font
│   └── page.jsx                          # Main UI with Helpdesk Chat & Knowledge Base switcher
├── context/
│   └── AuthContext.jsx                   # Firebase Auth state listener and React Context
├── documents/                            # Static policy PDFs and pre-extracted cache
├── lib/
│   ├── embeddings.js                     # Text chunking, Gemini embeddings & RAG retrieval
│   ├── firebase.js                       # Client-side Firebase App & Auth initialization
│   ├── googleDrive.js                    # Service Account Drive upload & buffer downloader
│   ├── loadDocuments.js                  # Local documents parser and JSON cache loader
│   ├── mongodb.js                        # Native MongoClient connection cache
│   ├── mongoose.js                       # Cached Mongoose connection helper
│   ├── pdfExtractor.js                   # Safe PDF text extraction via pdf-parse
│   └── whatsapp.js                       # WhatsApp HR escalation link generator
├── models/
│   ├── CompanyDocument.js                # Mongoose schema for Company Policies & Drive metadata
│   └── PolicyChunk.js                    # Mongoose schema for RAG chunks & 768-dim embeddings
├── .env.example                          # Template for required environment variables
├── .env.local                            # Local environment secrets (gitignored)
└── package.json                          # Dependencies and scripts
```

---

## ⚙️ Environment Variables Setup

Create a `.env.local` file in the root directory:

```env
# --- Gemini AI (Google AI Studio) ---
GEMINI_API_KEY=your_gemini_api_key

# --- MongoDB Atlas ---
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/dbname

# --- Google Drive API (Service Account) ---
GOOGLE_SERVICE_ACCOUNT_EMAIL=urbangaon-drive-bot@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_DRIVE_FOLDER_ID=your_google_drive_folder_id

# --- HR Escalation ---
NEXT_PUBLIC_HR_WHATSAPP_NUMBER=919261201068

# --- Firebase Authentication ---
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id
```

---

## 🚀 Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run development server**:
   ```bash
   npm run dev
   ```

3. **Build for production**:
   ```bash
   npm run build
   npm start
   ```

---

## 🛡️ Security & Reliability Decisions

1. **Least-Privilege Drive Access**: Uses scoped permissions (`https://www.googleapis.com/auth/drive.file`).
2. **MongoDB Mongoose Validation**: Enforces strict typing, unique indexes, and sanitized inputs.
3. **Cache-First Architecture**: Extracted text and embeddings are cached in MongoDB Atlas to avoid redundant Google Drive downloads.
4. **Resilient Vector Retrieval**: Implements MongoDB Atlas `$vectorSearch` with automatic fallback to in-memory cosine similarity ranking.
