import schemas
from fastapi import APIRouter, HTTPException
from services.vector_db import query_context
from services.llm_service import generate_chat_response

router = APIRouter(prefix="/chat", tags=["Chatbot"])

@router.post("/", response_model=schemas.ChatResponse)
def ask_question(request: schemas.ChatRequest):
    try:
        # Retrieve context from vector db
        results = query_context(request.query, n_results=4)
        context_chunks = []
        if results['documents'] and results['documents'][0]:
            # Associate doc with filename for better LLM context
            docs = results['documents'][0]
            metas = results['metadatas'][0]
            for doc, meta in zip(docs, metas):
                fname = meta.get('filename', f"Meeting {meta['meeting_id']}")
                context_chunks.append(f"[{fname}] {doc}")
        
        # Call LLM
        answer = generate_chat_response(query=request.query, context_chunks=context_chunks)
        
        # Optionally format sources based on metadata
        sources = []
        if results['metadatas'] and results['metadatas'][0]:
             for m in results['metadatas'][0]:
                  source = m.get('filename', f"Meeting {m['meeting_id']}")
                  if source not in sources:
                      sources.append(source)

        return schemas.ChatResponse(answer=answer, sources=sources)
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
