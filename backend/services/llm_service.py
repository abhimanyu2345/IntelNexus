# transcript_analysis_gemini.py
import os
import re
import json
import time
from typing import List, Optional
from pydantic import BaseModel, Field
from transformers import pipeline
from dotenv import load_dotenv
import google.genai as genai
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

load_dotenv()

emotion_classifier = pipeline(
    "text-classification",
    model="j-hartmann/emotion-english-distilroberta-base",
    return_all_scores=False
)
# ───────────────────────────────────────────────────────────────
# Heuristic Helpers (MUST BE ABOVE)
# ───────────────────────────────────────────────────────────────

NEGATION_WORDS = ["not", "won't", "don't", "no"]

def _normalize(text: str) -> str:
    return re.sub(r'\W+', ' ', text.lower()).strip()

def _is_negated(text: str) -> bool:
    return any(word in text.lower() for word in NEGATION_WORDS)

def _detect_priority(text: str) -> str:
    text = text.lower()
    if any(w in text for w in ["asap", "urgent", "immediately", "critical"]):
        return "high"
    if any(w in text for w in ["later", "eventually", "low priority"]):
        return "low"
    return "medium"

def _extract_deadline(text: str):
    patterns = [
        r"by (monday|tuesday|wednesday|thursday|friday|saturday|sunday)",
        r"by (\d{1,2}(?:st|nd|rd|th)?)",
        r"before (\w+)",
        r"(next week|tomorrow|today|asap|immediately)",
    ]
    for p in patterns:
        m = re.search(p, text, re.IGNORECASE)
        if m:
            return m.group(0)
    return None
# ───────────────────────────────────────────────────────────────
# Sentiment Model (Transformers)
# ───────────────────────────────────────────────────────────────
sentiment_classifier = pipeline(
    "sentiment-analysis",
    model="distilbert-base-uncased-finetuned-sst-2-english",
    return_all_scores=False
)

# ───────────────────────────────────────────────────────────────
# Knowledge Graph Extraction (Local REBEL)
# ───────────────────────────────────────────────────────────────
rebel_model_name = "Babelscape/rebel-large"
rebel_tokenizer = AutoTokenizer.from_pretrained(rebel_model_name)
rebel_model = AutoModelForSeq2SeqLM.from_pretrained(rebel_model_name)

def _extract_triplets(text):
    """Helper to parse REBEL output into structured (subject, relation, object) triples."""
    triplets = []
    relation, subject, object_ = '', '', ''
    text = text.strip()
    current = 'x'
    for token in text.replace("<s>", "").replace("</s>", "").split():
        if token == "<triplet>":
            current = 't'
            if relation:
                triplets.append({'head': subject.strip(), 'type': relation.strip(), 'tail': object_.strip()})
                relation = ''
            subject = ''
        elif token == "<subj>":
            current = 's'
            if relation:
                triplets.append({'head': subject.strip(), 'type': relation.strip(), 'tail': object_.strip()})
                relation = ''
            object_ = ''
        elif token == "<obj>":
            current = 'o'
            relation = ''
        else:
            if current == 't':
                subject += ' ' + token
            elif current == 's':
                object_ += ' ' + token
            elif current == 'o':
                relation += ' ' + token
                
    if subject and relation and object_:
        triplets.append({'head': subject.strip(), 'type': relation.strip(), 'tail': object_.strip()})
    return triplets

# ───────────────────────────────────────────────────────────────
# Pydantic Models
# ───────────────────────────────────────────────────────────────
class ActionItemExtracted(BaseModel):
    description: str
    assignee: Optional[str] = None
    deadline: Optional[str] = None

class DecisionExtracted(BaseModel):
    description: str

class GraphNode(BaseModel):
    id: str
    label: str
    type: str = "Common"

class GraphLink(BaseModel):
    source: str
    target: str
    relation: str

class SentimentSegment(BaseModel):
    text: str
    sentiment: str
    score: float

class TranscriptAnalysis(BaseModel):
    summary: str
    sentiment: str = Field(description="Overall sentiment: Positive, Neutral, Negative")
    sentiment_segments: List[SentimentSegment] = [] # Segmented results
    action_items: list[ActionItemExtracted]
    decisions: list[DecisionExtracted]
    graph_nodes: List[GraphNode] = []
    graph_links: List[GraphLink] = []

class EmotionSegmentExtracted(BaseModel):
    text: str
    emotion: str

# ───────────────────────────────────────────────────────────────
# Sentiment Analysis
# ───────────────────────────────────────────────────────────────
def _get_sentiment(text: str) -> List[SentimentSegment]:
    """Segmented sentiment analysis across the transcript."""
    segments = _split_into_segments(text) # Corrected to use 'text'
    results = []
    
    try:
        outputs = sentiment_classifier(
            [seg[:512] for seg in segments],
            truncation=True
        )
        
        for seg, out in zip(segments, outputs):
            label = out["label"].lower()
            sentiment = "Neutral"
            if label in ["positive", "pos"]:
                sentiment = "Positive"
            elif label in ["negative", "neg"]:
                sentiment = "Negative"
            
            results.append(SentimentSegment(
                text=seg,
                sentiment=sentiment,
                score=float(out["score"])
            ))
            
    except Exception as e:
        print(f"Segment sentiment error: {e}")
        # Always return at least one segment if empty to avoid crashes
        if not segments: segments = ["No content."]
        results = [SentimentSegment(text=s, sentiment="Neutral", score=0.0) for s in segments]
    
    return results

# ───────────────────────────────────────────────────────────────
# Emotion Detection
# ───────────────────────────────────────────────────────────────
def _map_label(label: str) -> str:
    mapping = {
        "joy": "happy",
        "anger": "angry",
        "sadness": "sad",
        "fear": "frustrated",
        "surprise": "excited",
        "disgust": "angry",
        "neutral": "neutral",
    }
    return mapping.get(label.lower(), "neutral")

def _split_into_segments(text: str) -> List[str]:
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    sentences = [s.strip() for s in sentences if len(s.strip()) > 5]
    segments = []
    for i in range(0, len(sentences), 2):
        segments.append(" ".join(sentences[i:i+2]))
    return segments if segments else [text]

def analyze_emotions(transcript_text: str) -> List[EmotionSegmentExtracted]:
    segments = _split_into_segments(transcript_text)
    try:
        results = emotion_classifier([seg[:512] for seg in segments], truncation=True)
        emotions = [_map_label(r["label"]) for r in results]
    except Exception as e:
        print(f"Emotion model error: {e}")
        emotions = ["neutral"] * len(segments)
    return [EmotionSegmentExtracted(text=seg, emotion=emo) for seg, emo in zip(segments, emotions)]

# ───────────────────────────────────────────────────────────────
# Gemini-based Extraction & Summarization
API_KEY =    os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=API_KEY)

def _gemini_chat(prompt: str, retries: int = 3) -> str:
    """Generate text using Gemini with exponential backoff for rate limits."""
    for i in range(retries):
        try:
            response = client.models.generate_content(
                model="gemini-2.0-flash",
                contents=prompt,
            )
            return response.text
        except Exception as e:
            err_msg = str(e)
            if "429" in err_msg or "RESOURCE_EXHAUSTED" in err_msg:
                if i < retries - 1:
                    wait_time = (2 ** i) + 2  # 2s, 4s, 6s...
                    print(f"[*] Gemini rate limit hit. Retrying in {wait_time}s... (Attempt {i+1}/{retries})")
                    time.sleep(wait_time)
                    continue
                print(f"[!] Gemini Rate Limit (429) persistent. Falling back to heuristics.")
            else:
                print(f"[!] Gemini generate error: {e}")
            break
    return ""

def _get_chunks(text: str, chunk_size: int = 15000) -> List[str]:
    """Splits text into chunks of roughly chunk_size characters, avoiding splitting words."""
    if len(text) <= chunk_size:
        return [text]
    
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        if end >= len(text):
            chunks.append(text[start:])
            break
            
        # Try to find a good split point (newline or space)
        split_point = text.rfind('\n', start, end)
        if split_point == -1 or split_point < start + (chunk_size // 2):
            split_point = text.rfind(' ', start, end)
            
        if split_point == -1 or split_point < start + (chunk_size // 2):
            split_point = end
            
        chunks.append(text[start:split_point].strip())
        start = split_point
        
    return chunks

def _heuristic_summarize(text: str) -> str:
    """Fallback: Detailed summary using the beginning, middle, and end of the transcript."""
    lines = [l.strip() for l in text.split('\n') if len(l.strip()) > 30]
    if len(lines) < 3:
        return text[:500] + "..."
    
    # Grab snippets from start, middle, and end
    start = " ".join(lines[:3])
    mid = " ".join(lines[len(lines)//2 : len(lines)//2 + 2])
    end = " ".join(lines[-2:])
    
    return f"{start}\n\n[TRANSCRIPT MIDLINE]\n{mid}\n\n[TRANSCRIPT END]\n{end}"

def _heuristic_extract_action_items(text: str) -> List[ActionItemExtracted]:
    ACTION_PATTERNS = [
        r"([A-Z][a-z]+) will ([^.]+)",
        r"([A-Z][a-z]+) is going to ([^.]+)",
        r"([A-Z][a-z]+) should ([^.]+)",
        r"(?:we need to|we should|let's)\s+([^.]+)",
        r"(?:action item|task|to-do|next step):\s*(.*)",
        r"(?:assigned to)\s+([A-Z][a-z]+)\s*(?:to)?\s*([^.]+)",
        r"(?:this needs to be done|this has to be done)\s*([^.]+)",
    ]

    lines = re.split(r'[.\n]', text)
    items = []

    for line in lines:
        line = line.strip()
        if len(line) < 5:
            continue

        for pattern in ACTION_PATTERNS:
            match = re.search(pattern, line, re.IGNORECASE)
            if not match:
                continue

            assignee = None
            description = None

            if len(match.groups()) == 2:
                assignee = match.group(1)
                description = match.group(2)
            else:
                description = match.group(1)

            if not description or _is_negated(description):
                continue

            # Extract deadline from the same line if possible
            deadline = _extract_deadline(line)

            items.append(ActionItemExtracted(
                description=description.strip(),
                assignee=assignee,
                deadline=deadline
            ))

    # Dedup
    seen = set()
    final_items = []
    for item in items:
        key = _normalize(item.description)
        if key not in seen:
            seen.add(key)
            final_items.append(item)

    return final_items[:15]
def _heuristic_extract_decisions(text: str) -> List[DecisionExtracted]:
    DECISION_PATTERNS = [
        r"(?:we decided to|we have decided to|the team decided to)\s+([^.]+)",
        r"(?:it was decided that|it is decided that)\s+([^.]+)",
        r"(?:final decision is|the decision is)\s+([^.]+)",
        r"(?:we agreed to|agreed to|everyone agreed to)\s+([^.]+)",
        r"(?:we will go with|let's go with|we are going with)\s+([^.]+)",
        r"(?:we choose|we chose|chosen option is)\s+([^.]+)",
        r"(?:resolved to|resolution is)\s+([^.]+)",
        r"(?:so we will|therefore we will|this means we will)\s+([^.]+)",
    ]

    CONSENSUS_PATTERNS = [
        r"\bokay\b",
        r"\balright\b",
        r"\bsounds good\b",
        r"\bworks for me\b",
        r"\blet's do it\b",
        r"\bgo ahead\b",
        r"\byep\b",
        r"\byes\b",
        r"\bagreed\b",
    ]

    lines = re.split(r'[.\n]', text)
    decisions = []

    for i, line in enumerate(lines):
        line_clean = line.strip()
        if len(line_clean) < 5:
            continue

        # 🔹 Explicit decisions
        for pattern in DECISION_PATTERNS:
            match = re.search(pattern, line_clean, re.IGNORECASE)
            if match:
                desc = match.group(1).strip()
                if not _is_negated(desc):
                    decisions.append({
                        "description": desc,
                        "confidence": 0.9,
                        "type": "explicit"
                    })

        # 🔹 Implicit decisions (consensus)
        for pattern in CONSENSUS_PATTERNS:
            if re.search(pattern, line_clean, re.IGNORECASE):
                if i > 0:
                    prev_line = lines[i - 1].strip()
                    if len(prev_line) > 5 and not _is_negated(prev_line):
                        decisions.append({
                            "description": prev_line,
                            "confidence": 0.6,
                            "type": "implicit"
                        })

    # Dedup
    seen = set()
    final = []
    for d in decisions:
        key = _normalize(d["description"])
        if key not in seen:
            seen.add(key)
            final.append(DecisionExtracted(description=d["description"]))

    return final[:15]

def extract_action_items_gemini(transcript_text: str) -> List[ActionItemExtracted]:
    """Extract action items, processing large transcripts in chunks if necessary."""
    chunks = _get_chunks(transcript_text)
    all_items = []
    
    for chunk in chunks:
        prompt = f"""
You are an assistant that extracts action items from a meeting transcript.
Return a JSON list of objects with "description", optional "assignee", and optional "deadline" (By When).
Transcript:
\"\"\"{chunk}\"\"\"
"""
        text = _gemini_chat(prompt)
        if not text:
            # Try heuristic for this chunk
            all_items.extend(_heuristic_extract_action_items(chunk))
            continue
            
        try:
            data = json.loads(text)
            all_items.extend([ActionItemExtracted(**item) for item in data])
        except Exception as e:
            print(f"Gemini action extraction error for chunk: {e}")
            all_items.extend(_heuristic_extract_action_items(chunk))
            
    # Remove duplicates (simple description matching)
    seen = set()
    final_items = []
    for item in all_items:
        if item.description.lower() not in seen:
            final_items.append(item)
            seen.add(item.description.lower())
            
    return final_items[:20] # Limit results for dashboard

def extract_decisions_gemini(transcript_text: str) -> List[DecisionExtracted]:
    """Extract decisions, processing large transcripts in chunks if necessary."""
    chunks = _get_chunks(transcript_text)
    all_decisions = []
    
    for chunk in chunks:
        prompt = f"""
You are an assistant that extracts decisions from a meeting transcript.
Return a JSON list of objects with "description".
Transcript:
\"\"\"{chunk}\"\"\"
"""
        text = _gemini_chat(prompt)
        if not text:
            # Try heuristic for this chunk
            all_decisions.extend(_heuristic_extract_decisions(chunk))
            continue
            
        try:
            data = json.loads(text)
            all_decisions.extend([DecisionExtracted(**item) for item in data])
        except Exception as e:
            print(f"Gemini decision extraction error for chunk: {e}")
            all_decisions.extend(_heuristic_extract_decisions(chunk))
            
    # Remove duplicates
    seen = set()
    final_decisions = []
    for dec in all_decisions:
        if dec.description.lower() not in seen:
            final_decisions.append(dec)
            seen.add(dec.description.lower())
            
    return final_decisions[:20]

def summarize_gemini(transcript_text: str) -> str:
    """Summarize the transcript, potentially in chunks for large files."""
    chunks = _get_chunks(transcript_text, chunk_size=30000)
    if len(chunks) == 1:
        prompt = f"""
Provide a comprehensive and highly detailed summary of the following meeting transcript. 
The summary MUST follow this structure:
1. **Overview**: A 3-sentence high-level summary.
2. **Key Discussion Points**: A bulleted list (5-10 items) covering all major topics in depth.
3. **Decisions & Conclusions**: A summary of what was final.

Transcript:
\"\"\"{chunks[0]}\"\"\""""
        text = _gemini_chat(prompt)
        return text if text else _heuristic_summarize(transcript_text)
        
    # Multiple chunks: Summarize each and then combine
    chunk_summaries = []
    for i, chunk in enumerate(chunks):
        prompt = f"""Capture all important details in a brief summary of this section (Part {i+1}).\nTranscript:\n\"\"\"{chunk}\"\"\""""
        summary = _gemini_chat(prompt)
        if summary: 
            chunk_summaries.append(summary)
            
    if not chunk_summaries:
        return _heuristic_summarize(transcript_text)
        
    # Final meta-summary
    combined_prompt = f"""
The following are detailed summaries from different parts of a long meeting. 
Synthesize them into a rich, structured final summary.
Include an **Overview**, **Key Highlights** (bullet points), and **Final Takeaways**.

Summaries:
\"\"\"{"\n".join(chunk_summaries)}\"\"\""""
    final_text = _gemini_chat(combined_prompt)
    return final_text if final_text else "\n\n".join(chunk_summaries[:5])

def generate_chat_response(query: str, context_chunks: List[str]) -> str:
    """Generate a chat response, with a local fallback if Gemini is rate-limited."""
    prompt = f"""
You are a helpful assistant. Answer the question based on the context below.
If context doesn't have the answer, say "No information available."

Context:
\"\"\"{"\n".join(context_chunks)}\"\"\"

Question: {query}

Instructions:
1. Provide a detailed answer.
2. Include citations in the answer (e.g., "[Meeting: Project Kickoff]").
3. If multiple meetings are involved, cite each one.
"""
    text = _gemini_chat(prompt)
    if text:
        return text
        
    # Local Fallback for 429
    if not context_chunks:
        return "I'm currently experiencing high traffic (AI rate limit). Please try again in 1 minute."
        
    fallback_msg = "Note: AI rate limit reached. Showing relevant meeting segments found:\n\n"
    
    # Simple Deduplication (by content)
    unique_chunks = []
    seen = set()
    for chunk in context_chunks:
        # Check first 50 chars to detect near-duplicates in overlapping chunks
        fingerprint = chunk[:100].strip().lower()
        if fingerprint not in seen:
            seen.add(fingerprint)
            unique_chunks.append(chunk)

    for chunk in unique_chunks[:3]:
        # Show more context for the user 
        fallback_msg += f"- \"...{chunk[:500]}...\"\n\n"
    
    return fallback_msg + "(Please wait a moment before asking another question.)"

def extract_graph_rebel(text: str):
    """Local Knowledge Graph extraction using REBEL."""
    # Process in chunks of 512 chars (REBEL limit)
    chunk_size = 500
    subtexts = [text[i:i+chunk_size] for i in range(0, len(text), chunk_size)][:12] # Limit for performance
    
    nodes = {}
    links = []
    
    for sub in subtexts:
        try:
            inputs = rebel_tokenizer(sub, max_length=512, padding="max_length", truncation=True, return_tensors="pt")
            gen_kwargs = {"max_length": 256, "length_penalty": 0, "num_beams": 3, "num_return_sequences": 1}
            generated_tokens = rebel_model.generate(
                inputs["input_ids"].to(rebel_model.device),
                attention_mask=inputs["attention_mask"].to(rebel_model.device),
                **gen_kwargs,
            )
            decoded = rebel_tokenizer.batch_decode(generated_tokens, skip_special_tokens=False)[0]
            triplets = _extract_triplets(decoded)
            
            for tri in triplets:
                h, r, t = tri['head'], tri['type'], tri['tail']
                if not h or not r or not t: continue
                
                # Standardize node names
                h_id = h.lower().replace(" ", "_")
                t_id = t.lower().replace(" ", "_")
                
                if h_id not in nodes: nodes[h_id] = GraphNode(id=h_id, label=h)
                if t_id not in nodes: nodes[t_id] = GraphNode(id=t_id, label=t)
                
                links.append(GraphLink(source=h_id, target=t_id, relation=r))
        except Exception as e:
            print(f"[!] Graph extraction segment failed: {e}")
            
    return list(nodes.values()), links

# ───────────────────────────────────────────────────────────────
# Complete Transcript Analysis
# ───────────────────────────────────────────────────────────────
def analyze_transcript(transcript_text: str) -> TranscriptAnalysis:
    summary = summarize_gemini(transcript_text)
    sentiment_segments = _get_sentiment(transcript_text)
    
    # Calculate overall sentiment
    pos = len([s for s in sentiment_segments if s.sentiment == "Positive"])
    neg = len([s for s in sentiment_segments if s.sentiment == "Negative"])
    overall = "Neutral"
    if pos > neg: overall = "Positive"
    elif neg > pos: overall = "Negative"

    action_items = extract_action_items_gemini(transcript_text)
    decisions = extract_decisions_gemini(transcript_text)

    # 1. Base Graph from REBEL
    print("[*] Building Knowledge Graph (REBEL)...")
    g_nodes, g_links = extract_graph_rebel(transcript_text)
    
    # 2. Enrich with Decisions and Actions
    node_map = {n.id: n for n in g_nodes}
    
    # Inject Decisions
    for i, dec in enumerate(decisions):
        d_id = f"dec_{i}"
        node_map[d_id] = GraphNode(id=d_id, label=f"Decision: {dec.description[:50]}...", type="Decision")
        # Optimization: Link to everything found in the decision text if it matches a node
        for nid, n in node_map.items():
            if n.label.lower() in dec.description.lower() and n.type != "Decision":
                g_links.append(GraphLink(source=nid, target=d_id, relation="decided"))

    # Inject Actions
    for i, ai in enumerate(action_items):
        a_id = f"task_{i}"
        node_map[a_id] = GraphNode(id=a_id, label=f"Task: {ai.description[:50]}...", type="Action")
        
        # Link to assignee if they exist in the graph
        if ai.assignee:
            assignee_id = ai.assignee.lower().replace(" ", "_")
            if assignee_id in node_map:
                g_links.append(GraphLink(source=assignee_id, target=a_id, relation="assigned"))
            else:
                # Add assignee as a participant node if missing but mentioned
                node_map[assignee_id] = GraphNode(id=assignee_id, label=ai.assignee, type="Participant")
                g_links.append(GraphLink(source=assignee_id, target=a_id, relation="assigned"))

    return TranscriptAnalysis(
        summary=summary,
        sentiment=overall,
        sentiment_segments=sentiment_segments,
        action_items=action_items,
        decisions=decisions,
        graph_nodes=list(node_map.values()),
        graph_links=g_links
    )

# ───────────────────────────────────────────────────────────────
# Example Usage
# ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    
    transcript ="hello my name is johny. i ama the managere of this project"
    
    analysis = analyze_transcript(transcript)
    emotions = analyze_emotions(transcript)
    chat_response = generate_chat_response(
        "Who is responsible for the new project?",
        [analysis.summary]
    )
    
    print("=== Transcript Analysis ===")
    print(analysis.model_dump_json(indent=2))
    
    print("\n=== Emotion Segments ===")
    for seg in emotions:
        print(seg.model_dump_json(indent=2))
    
    print("\n=== Chat Response ===")
    print(chat_response)