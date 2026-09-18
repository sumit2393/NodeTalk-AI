# NodeTalk — AI Data Intelligence Platform


NodeTalk is a production-grade multi-tenant SaaS platform where teams upload CSV data and interact with it using natural language — powered by RAG (Retrieval Augmented Generation).

**"Which product had the highest revenue last quarter?"**
→ AI analyzes your data and responds instantly. No SQL. No analysts needed.

---

## Tech Stack

**Backend:** Node.js · TypeScript · Express  
**Databases:** PostgreSQL · MongoDB · Redis  
**AI Layer:** Groq (Llama 3.3) · Hugging Face Embeddings · pgvector  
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

---

## License

MIT © 2026 Sumit Kumar