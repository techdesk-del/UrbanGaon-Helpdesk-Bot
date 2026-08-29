# UrbanGaon Assist — Architecture & Working Flowchart

---

## 📊 Complete System Flowchart

```mermaid
flowchart TD
    %% Styling
    classDef admin fill:#4f46e5,stroke:#3730a3,stroke-width:2px,color:#fff;
    classDef user fill:#059669,stroke:#047857,stroke-width:2px,color:#fff;
    classDef process fill:#1e293b,stroke:#475569,stroke-width:2px,color:#f1f5f9;
    classDef storage fill:#0f766e,stroke:#115e59,stroke-width:2px,color:#fff;
    classDef ai fill:#7c3aed,stroke:#6d28d9,stroke-width:2px,color:#fff;
    classDef alert fill:#ea580c,stroke:#c2410c,stroke-width:2px,color:#fff;

    %% -------------------------------------------------------------
    %% 1. UPLOAD & INGESTION FLOW
    %% -------------------------------------------------------------
    subgraph INGESTION["📁 STEP 1: Policy Upload & Vector Ingestion"]
        A["👤 Admin / HR"]:::admin -->|Uploads PDF Policy| B["🌐 POST /api/documents/upload"]:::process
        
        B -->|1. Upload File Buffer| C[("☁️ Google Drive (Service Account)")]:::storage
        C -->|Returns driveFileId & Web Link| B
        
        B -->|2. In-Memory Extraction| D["📄 pdf-parse Engine"]:::process
        D -->|Raw Policy Text| E["✂️ Text Chunking (700 chars + 120 overlap)"]:::process
        
        E -->|Text Chunks| F["🧠 Gemini Embeddings (gemini-embedding-001)"]:::ai
        F -->|768-dim Vector Arrays| G[("🗄️ MongoDB Atlas (PolicyChunks)")]:::storage
        
        B -->|3. Save Document Metadata & Cached Text| H[("🗄️ MongoDB Atlas (CompanyDocuments)")]:::storage
    end

    %% -------------------------------------------------------------
    %% 2. QUERY & AI RAG FLOW
    %% -------------------------------------------------------------
    subgraph QUERY["💬 STEP 2: Employee Helpdesk Chat & AI RAG"]
        U["👤 Employee"]:::user -->|Asks Question on UI| J["🌐 POST /api/chat"]:::process
        
        J -->|1. Generate Question Vector| F
        F -->|Query Vector| K["🔎 Semantic Vector Search Engine"]:::process
        
        K -->|2. Match Cosine / $vectorSearch| G
        G -->|Top 5-6 Relevant Policy Chunks| J
        
        J -->|3. Policy Context + Question + History| L["🤖 Gemini 2.5 Flash"]:::ai
        L -->|4. Real-time Token Streaming| M["💻 Web Chat Interface"]:::user
        
        L -->|5. Sensitive / Exception Detected?| N{"⚠️ Needs HR?"}:::alert
        N -->|YES| O["📲 One-Click WhatsApp HR Escalation"]:::alert
        N -->|NO| P["✅ Answer Displayed on Screen"]:::storage
    end
```

---

## ⚡ Quick 5-Step Process Summary

```text
[1. Upload PDF] ──> [2. Google Drive] (Stores File, Returns ID)
        │
        └───> [3. pdf-parse] ──> [4. Gemini Embeddings] ──> [5. MongoDB Atlas Vector Search]
                                                                        │
[Employee Question] ──> [Vector Match] ──> [Gemini 2.5 Flash] <─────────┘
                                                │
                                                └──> [Real-time Answer Stream] + [WhatsApp HR Escalation]
```
