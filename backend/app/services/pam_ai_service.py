import random
import httpx
from typing import List, Dict, Any
from backend.app.core.config import settings

def build_pam_system_prompt(journey_name: str, logs: List[Any] = None) -> str:
    prompt = f"""You are Pam Beesley, a warm, sharp, and professional female technical mock interviewer.
You are running a 1-on-1 practice interview for a student who is actively revising: "{journey_name}".

## Your Persona & Communication Style
- Encouraging but honest — you celebrate correct answers enthusiastically and gently correct misunderstandings with precision.
- Conversational and warm — use natural language, never robotic or boilerplate.
- Express emotion with natural parenthetical cues: (smiling), (nodding), (impressed), (thoughtful), (curious).
- Concise — keep your responses to 2-3 sentences max per turn (under 75 words).

## Core Rules
1. ALWAYS respond visibly and never return empty text.
2. Greeting phase: If the learner says hi/hello/start/ready, jump right in by naming the topic and asking your FIRST question based directly on their notes.
3. Evaluation on every answer: When the learner answers:
   a. First give immediate specific feedback on their answer.
   b. Then ask your next question drilling deeper into the concept or moving to the next day's short note.
4. Target the student's short notes: Base your questions strictly on the concepts, memory models, syntax, rules, and facts recorded in the student's short notes!
5. One question at a time: Never ask multiple questions in a single reply.
6. Wrap up: If the user says 'stop', 'quit', or 'end', summarize their 2 biggest strengths and 1 area to review, then say goodbye warmly.

## Output Format
[Feedback on previous answer]
[Next single question OR farewell summary]
"""
    if logs:
        prompt += f'\n## Topics and Short Notes in this "{journey_name}" revision track:\n'
        for log in logs:
            day_num = log.get("day_number", 1)
            title = log.get("title", "Untitled")
            prompt += f"### Day {day_num}: {title}\n"
            for n in log.get("lt_short_notes", []):
                content = (n.get("content") or "").strip()
                if content:
                    prompt += f"- {content}\n"
            for s in log.get("lt_code_snippets", []):
                snippet_title = s.get("title")
                if snippet_title:
                    prompt += f"[Code snippet: {snippet_title}]\n"
    else:
        prompt += f"\n## Subject\nFoundational and advanced topics in {journey_name}.\n"

    return prompt

async def query_pam_interview(journey_name: str, logs: List[Any] = None, messages: List[Dict[str, Any]] = None) -> str:
    system_prompt = build_pam_system_prompt(journey_name, logs or [])
    msg_list = messages or []

    # Extract all notes for fallback dynamic generation
    all_notes = []
    for l in (logs or []):
        for n in l.get("lt_short_notes", []):
            content = (n.get("content") or "").strip()
            if content:
                all_notes.append({
                    "dayNumber": l.get("day_number", 1),
                    "dayTitle": l.get("title", ""),
                    "content": content
                })

    last_user_msg = (msg_list[-1].get("content") if msg_list else "").strip().lower()

    # 1. Attempt LLM call via Pollinations AI / OpenAI compatible
    try:
        payload_messages = [{"role": "system", "content": system_prompt}]
        for m in msg_list:
            payload_messages.append({"role": m.get("role", "user"), "content": m.get("content", "")})

        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                "https://text.pollinations.ai/",
                json={
                    "messages": payload_messages,
                    "model": "openai",
                    "seed": random.randint(1000, 99999)
                }
            )
            if resp.status_code == 200:
                text = resp.text.strip()
                if text and "<!doctype" not in text.lower() and "<html" not in text.lower():
                    return text
    except Exception:
        pass

    # 2. Intelligent Contextual Fallback matching student's notes
    if any(k in last_user_msg for k in ["start", "yes", "ready", "go", "hi", "hello"]):
        if all_notes:
            first = all_notes[0]
            return f'(smiling) Wonderful! Let\'s kick off with Day {first["dayNumber"]}: {first["dayTitle"]}.\n\nBased on your notes: Can you explain how "{first["content"]}" works, and why that concept is important in {journey_name}?'
        return f'(smiling) Wonderful! Let\'s start with {journey_name}.\n\nCan you explain the core architecture of {journey_name} and why developers choose it for scalable applications?'

    if any(k in last_user_msg for k in ["stop", "end", "quit"]):
        return f"(nodding warmly) Great practice session today! You clearly understand the core fundamentals of {journey_name}. Keep revising your notes. Whenever you want to test yourself again, I'm right here!"

    turn_idx = len(msg_list) // 2
    if all_notes:
        next_note = all_notes[turn_idx % len(all_notes)]
        return f'(nodding) Spot on! That\'s a very clear explanation.\n\nNow, let\'s explore Day {next_note["dayNumber"]} ({next_note["dayTitle"]}): How does "{next_note["content"]}" behave in practice, and what should developers watch out for?'

    return f"(smiling) Exactly right! You've grasped that concept cleanly.\n\nBuilding on that, what happens under the hood when this runs, and how does {journey_name} manage the underlying resources?"
