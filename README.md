# NodeTalk — AI Data Intelligence Platform


NodeTalk is a production-grade multi-tenant SaaS platform where teams upload CSV data and interact with it using natural language — powered by RAG (Retrieval Augmented Generation).

**"Which product had the highest revenue last quarter?"**
→ AI analyzes your data and responds instantly. No SQL. No analysts needed.

---

## Tech Stack

**Backend:** Node.js · TypeScript · Express  
**Databases:** PostgreSQL · MongoDB · Redis  
**AI Layer:** Ollama (Llama 3.2 · all-minilm) · pgvector  
**Infrastructure:** AWS ECS Fargate · RDS · ALB · ECR · S3  
**Auth:** JWT · Redis token blacklist · Role-based access control  
**DevOps:** Docker · GitHub Actions CI/CD  

---

## Key Highlights

- Multi-tenant architecture with org-based data isolation
- RAG pipeline — CSV → chunked embeddings → semantic search → LLM response
- JWT auth with refresh token rotation and Redis blacklisting
- Deployed on AWS ECS Fargate with Application Load Balancer
- Containerized with Docker, automated CI/CD via GitHub Actions

## Local RAG models

The API uses Ollama locally for chat and embeddings. Start Ollama and download the default models before using the RAG endpoints:

```bash
ollama pull llama3.2:3b
ollama pull all-minilm
```

By default, the API expects Ollama at `http://127.0.0.1:11434`. Override `OLLAMA_BASE_URL`, `OLLAMA_CHAT_MODEL`, or `OLLAMA_EMBEDDING_MODEL` to use different local settings.

---

## License

MIT © 2026 Sumit Kumar