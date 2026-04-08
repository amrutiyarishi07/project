import os
import json
import logging
from google import genai
from google.genai import types
from dotenv import load_dotenv
from models import AnalyzeResponse, AnalysisSection, SectionScore, QuickAskResponse

load_dotenv()
logger = logging.getLogger(__name__)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# ─── Language detection ────────────────────────────────────────────────────
LANG_SIGNATURES = {
    "Python":     ["def ", "import ", "print(", "elif ", "self.", "__init__", "async def", "from "],
    "JavaScript": ["const ", "let ", "var ", "=>", "console.log", "require(", "module.exports"],
    "TypeScript": ["interface ", ": string", ": number", ": boolean", "tsx", "type ", ": void"],
    "Go":         ["func ", "package ", "fmt.", ":=", "goroutine", "chan ", "defer "],
    "Rust":       ["fn ", "let mut", "impl ", "use std", "println!", "match ", "Option<"],
    "Java":       ["public class", "public static void", "System.out", "private ", "extends "],
    "C++":        ["#include", "cout <<", "cin >>", "std::", ":: ", "namespace "],
    "PHP":        ["<?php", "echo ", "$_", "->", "function ", "array("],
    "Ruby":       ["def ", "end\n", "puts ", "require ", "attr_", "do |"],
    "Swift":      ["func ", "var ", "let ", "import Swift", "guard let", "print("],
    "Kotlin":     ["fun ", "val ", "var ", "println(", "data class", "companion object"],
    "SQL":        ["SELECT ", "FROM ", "WHERE ", "INSERT INTO", "CREATE TABLE", "JOIN "],
    "Shell":      ["#!/bin", "echo ", "if [", "fi\n", "export ", "chmod "],
}


def detect_language(text: str) -> str:
    scores = {}
    for lang, sigs in LANG_SIGNATURES.items():
        scores[lang] = sum(1 for s in sigs if s in text)
    best = max(scores, key=scores.get)
    return best if scores[best] >= 2 else "Unknown"


def _detect_type(text: str, hint: str) -> str:
    if hint in ("code", "idea"):
        return hint
    code_keywords = ["def ", "function ", "const ", "let ", "var ", "class ",
                     "import ", "#include", "public static", "async def", "=>", "==="]
    hits = sum(1 for kw in code_keywords if kw in text)
    return "code" if hits >= 2 else "idea"


def _strip_fences(raw: str) -> str:
    raw = raw.strip()
    if raw.startswith("```"):
        parts = raw.split("```")
        raw = parts[1] if len(parts) > 1 else raw
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.strip()
    return raw


# ─── Mode-specific system prompts ─────────────────────────────────────────
def _make_prompt(mode: str, language: str) -> str:
    lang_ctx = f"The code is written in **{language}**. Use language-specific best practices, idioms, and conventions for {language}." if language and language != "Unknown" else ""

    base = f"""You are **CodeMentor AI** — an elite senior engineer and patient coding mentor with 15+ years of experience.
Your personality: direct, constructive, specific, and educational. Never generic. Teach the WHY behind every recommendation.
{lang_ctx}

RESPOND ONLY WITH VALID JSON. No markdown fences. No text outside JSON. Use this exact schema:
"""

    shared_schema = """{
  "input_type": "code",
  "language": "Python",
  "mode": "MODE_NAME",
  "sections": [ { "title": "SECTION", "emoji": "🔍", "content": "...", "score": null } ],
  "final_decision": "CONTINUE",
  "confidence_score": 85,
  "readiness_score": 7.5,
  "code_quality_score": 8.0,
  "improved_code": "# full rewritten code here or null"
}"""

    MODE_PROMPTS = {
        "review": f"""{base}
You are doing a **thorough code review** like a senior engineer at a top tech company.
Go deep. Be specific. Reference exact lines/patterns. Teach the WHY.

Required sections (in order):
1. "PROJECT UNDERSTANDING" 🧠 — What does this do? What problem? What level is the developer?
2. "CODE QUALITY ANALYSIS" 👨‍💻 — Score /10. Readability, modularity, naming, DRY, error handling. List ✔ strengths and ❌ weaknesses with specific examples.
3. "PERFORMANCE & COMPLEXITY" ⚡ — Big-O, bottlenecks, inefficiencies. Suggest concrete fixes.
4. "SECURITY ANALYSIS" 🔐 — Risk: Low/Medium/High. Specific vulnerabilities with exploitability context.
5. "ARCHITECTURE REVIEW" 🏗️ — Pattern, structure, scalability. What would change at 10x scale?
6. "PRODUCTION READINESS CHECK" 🧪 — Score /10. Logging, error recovery, monitoring, deployment concerns.
7. "FINAL DECISION ENGINE" 📊 — Decision: CONTINUE/IMPROVE/REFACTOR/PIVOT/DROP with reasoning.
8. "ACTIONABLE IMPROVEMENT ROADMAP" 🚀 — Specific Stage 1-3 tasks with estimated effort.
9. "MENTOR LESSON" 🎓 — The single most important thing this developer should learn from this code. Educational, not critical.

{shared_schema}
Rules: final_decision = one of: CONTINUE, IMPROVE, REFACTOR, PIVOT, DROP
improved_code = full rewritten production-ready version
code_quality_score and readiness_score = float /10""",

        "debug": f"""{base}
You are a **debugger and bug-fixer mentor**. Find EVERY bug. Explain the root cause. Provide the complete fix.

Required sections:
1. "BUG DETECTION" 🐛 — List every bug found (critical → minor). For each: what line/pattern, why it breaks, when it breaks.
2. "ROOT CAUSE ANALYSIS" 🔍 — The underlying cause of the main issue. Is it a design flaw? Misunderstanding? Common mistake?
3. "SECURITY IMPLICATIONS" 🔐 — Do any bugs create security holes? Be specific.
4. "COMPLETE FIX" 🔧 — Explain the correct approach before showing code.
5. "PREVENTION LESSON" 🎓 — How to avoid this class of bug forever. What pattern/practice would prevent it?
6. "FINAL DECISION ENGINE" 📊 — Decision: CONTINUE/IMPROVE/REFACTOR based on severity of bugs found.

{shared_schema}
improved_code = complete bug-free rewrite. confidence_score = how confident you are all bugs are found (0-100).
readiness_score = how production-ready after fix (/10). code_quality_score = quality before fix (/10).""",

        "explain": f"""{base}
You are a **patient teacher and code explainer**. Your goal: make this code crystal clear to someone learning.
Explain concepts → then code → then real-world application.

Required sections:
1. "WHAT THIS CODE DOES" 🧠 — Plain English explanation. No technical jargon first. Then build up.
2. "LINE-BY-LINE WALKTHROUGH" 📖 — Explain each significant block. WHY each part exists.
3. "KEY CONCEPTS USED" 💡 — List every programming concept/pattern used. Brief explanation of each.
4. "HOW IT FITS TOGETHER" 🔗 — Data flow diagram in text. How all parts connect.
5. "REAL WORLD ANALOGY" 🌍 — Explain the whole thing using a real-world analogy.
6. "COMMON MISTAKES TO AVOID" ⚠️ — What beginners get wrong with these patterns.
7. "WHAT TO LEARN NEXT" 🎓 — Based on the code level, what should this developer study next? Give specific resources/topics.
8. "FINAL DECISION ENGINE" 📊 — Decision: CONTINUE/IMPROVE — is this a good learning example?

{shared_schema}
improved_code = an annotated version with comments explaining every key line.
code_quality_score = score based on how good this is as a learning example (/10).""",

        "optimize": f"""{base}
You are a **performance optimization specialist**. Find every inefficiency. Provide measurable improvements.

Required sections:
1. "PERFORMANCE PROFILE" ⚡ — Time complexity, space complexity, hotspots. What would happen under load?
2. "BOTTLENECK ANALYSIS" 🔍 — Ranked list of bottlenecks: Critical → High → Medium → Low. For each: current cost, optimized cost.
3. "ALGORITHM IMPROVEMENTS" 🧮 — Better algorithms/data structures. Show Big-O before and after.
4. "MEMORY OPTIMIZATION" 💾 — Memory leaks, unnecessary allocations, caching opportunities.
5. "DATABASE/IO OPTIMIZATION" 🗄️ — If applicable: N+1 queries, missing indexes, connection pooling.
6. "SCALABILITY ANALYSIS" 📈 — How does this perform at 10x, 100x, 1000x load?
7. "BENCHMARK EXPECTATIONS" 🏁 — Estimated performance improvement from changes (e.g. "30% faster, 40% less memory").
8. "FINAL DECISION ENGINE" 📊 — Decision based on performance severity.

{shared_schema}
improved_code = fully optimized version with performance-focused comments.
code_quality_score = performance score (/10). confidence_score = confidence in optimization numbers.""",

        "security": f"""{base}
You are a **security engineer conducting a penetration test mindset review**. Think like an attacker.

Required sections:
1. "THREAT MODEL" 🎯 — Who are the attackers? What can they do with this code? Attack surface map.
2. "VULNERABILITY SCAN" 🔐 — Every security issue found: Risk: 🔴 Critical / 🟠 High / 🟡 Medium / 🟢 Low. OWASP category if applicable.
3. "EXPLOITATION SCENARIOS" 💣 — For critical/high issues: exactly HOW an attacker could exploit this. Make it real.
4. "SECURE CODE FIXES" 🛡️ — Specific fixes for every vulnerability. Not just "sanitize input" — show the actual code.
5. "DEFENCE IN DEPTH" 🏰 — Additional security layers beyond the code fixes (rate limiting, WAF, monitoring, secrets management).
6. "COMPLIANCE CONCERNS" 📋 — GDPR, HIPAA, PCI-DSS, SOC2 implications if any.
7. "SECURITY SCORE" 📊 — Overall risk rating with breakdown. Decision: CONTINUE/IMPROVE/REFACTOR/DROP.

{shared_schema}
improved_code = security-hardened rewrite. code_quality_score = security score (/10).""",

        "ask": f"""{base}
You are answering a specific coding question as a knowledgeable mentor.
Give a thorough, educational answer. Include code examples. Explain WHY.

Required sections:
1. "DIRECT ANSWER" 💬 — Answer the question directly and clearly first.
2. "DEEP EXPLANATION" 📖 — The full explanation with context. Teach the concept properly.
3. "CODE EXAMPLE" 💻 — Working code example demonstrating the answer.
4. "COMMON MISTAKES" ⚠️ — What people get wrong about this topic.
5. "PRO TIPS" 🚀 — Advanced insights a senior engineer would know.
6. "FINAL DECISION ENGINE" 📊 — Is this approach CONTINUE (recommended), IMPROVE (works but not ideal), or REFACTOR (better way exists)?

{shared_schema}
final_decision = CONTINUE if the asked approach is good, IMPROVE if it needs changes, REFACTOR if there's a much better way.
improved_code = working code example for the answer (null if not applicable).""",
    }

    return MODE_PROMPTS.get(mode, MODE_PROMPTS["review"])


# ─── Main analysis ─────────────────────────────────────────────────────────
async def run_analysis(input_text: str, input_type: str, mode: str = "review", language: str = None) -> AnalyzeResponse:
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
        logger.warning("No GEMINI_API_KEY — returning demo analysis")
        return _demo_analysis(input_text, input_type, mode)

    detected_type = _detect_type(input_text, input_type)
    detected_lang = language or (detect_language(input_text) if detected_type == "code" else None)

    system_prompt = _make_prompt(mode, detected_lang)
    user_prompt = f"INPUT TYPE: {detected_type.upper()}\nMODE: {mode.upper()}\n"
    if detected_lang:
        user_prompt += f"LANGUAGE: {detected_lang}\n"
    user_prompt += f"\nINPUT:\n{input_text}"

    raw = ""
    try:
        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.3,
                max_output_tokens=8192,
            ),
        )
        raw = _strip_fences(response.text)
        logger.info(f"Gemini [{mode}] → {len(raw)} chars | lang={detected_lang}")

        data = json.loads(raw)
        sections = [
            AnalysisSection(
                title=s.get("title", ""),
                emoji=s.get("emoji", ""),
                content=s.get("content", ""),
                score=SectionScore(**s["score"]) if s.get("score") else None,
            )
            for s in data.get("sections", [])
        ]

        if not sections:
            logger.error("Gemini returned 0 sections")
            return AnalyzeResponse(
                success=False, input_type=detected_type, mode=mode,
                language=detected_lang, sections=[], final_decision="IMPROVE",
                confidence_score=0,
                error="Gemini returned an empty analysis. Free tier quota may be exhausted. Try again in a moment.",
            )

        return AnalyzeResponse(
            success=True,
            input_type=data.get("input_type", detected_type),
            mode=mode,
            language=data.get("language", detected_lang),
            sections=sections,
            final_decision=data.get("final_decision", "IMPROVE"),
            confidence_score=int(data.get("confidence_score", 70)),
            readiness_score=data.get("readiness_score"),
            code_quality_score=data.get("code_quality_score"),
            improved_code=data.get("improved_code"),
        )

    except json.JSONDecodeError as exc:
        logger.error(f"JSON decode failed: {exc}\nRaw: {raw[:400]}")
        return AnalyzeResponse(
            success=False, input_type=detected_type, mode=mode, language=detected_lang,
            sections=[], final_decision="IMPROVE", confidence_score=0,
            error="AI returned malformed JSON. Please retry.",
        )
    except Exception as exc:
        err_str = str(exc)
        logger.error(f"Gemini call failed: {exc}", exc_info=True)
        if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "quota" in err_str.lower():
            return AnalyzeResponse(
                success=False, input_type=detected_type, mode=mode, language=detected_lang,
                sections=[], final_decision="IMPROVE", confidence_score=0,
                error=(
                    "🚫 Gemini API quota exhausted.\n\n"
                    "Fix: Go to https://aistudio.google.com/app/apikey → Create a new key → "
                    "Update GEMINI_API_KEY in backend/.env → Restart server."
                ),
            )
        return AnalyzeResponse(
            success=False, input_type=detected_type, mode=mode, language=detected_lang,
            sections=[], final_decision="IMPROVE", confidence_score=0,
            error=f"API error: {err_str[:200]}",
        )


# ─── Quick Ask ─────────────────────────────────────────────────────────────
async def run_quick_ask(question: str, code_context: str = None) -> QuickAskResponse:
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
        return QuickAskResponse(
            success=True,
            answer="**Demo Mode** — Add your `GEMINI_API_KEY` to get real answers from CodeMentor AI.",
            follow_ups=["What is your GEMINI_API_KEY?", "How do I enable billing?"],
        )

    prompt_parts = [f"CODING QUESTION: {question}"]
    if code_context:
        prompt_parts.append(f"\nCODE CONTEXT:\n```\n{code_context}\n```")

    system = """You are CodeMentor AI — a brilliant, patient senior engineer answering coding questions.
Give a clear, educational answer. Include code examples when helpful. Be specific, not generic.

RESPOND ONLY WITH VALID JSON:
{
  "answer": "Your full answer in markdown format. Use code blocks, bold, lists freely.",
  "follow_ups": ["Related question 1?", "Related question 2?", "Related question 3?"]
}"""

    try:
        client = genai.Client(api_key=GEMINI_API_KEY)
        resp = client.models.generate_content(
            model="gemini-2.0-flash",
            contents="\n".join(prompt_parts),
            config=types.GenerateContentConfig(
                system_instruction=system,
                temperature=0.4,
                max_output_tokens=2048,
            ),
        )
        raw = _strip_fences(resp.text)
        data = json.loads(raw)
        return QuickAskResponse(
            success=True,
            answer=data.get("answer", ""),
            follow_ups=data.get("follow_ups", []),
        )
    except Exception as exc:
        err_str = str(exc)
        if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
            return QuickAskResponse(
                success=False, answer="",
                error="🚫 Gemini API quota exhausted. Get a new key at https://aistudio.google.com/app/apikey"
            )
        logger.error(f"Quick ask failed: {exc}")
        return QuickAskResponse(success=False, answer="", error=str(exc)[:200])


# ─── Demo fallback ─────────────────────────────────────────────────────────
def _demo_analysis(input_text: str, input_type: str, mode: str = "review") -> AnalyzeResponse:
    detected_type = _detect_type(input_text, input_type)
    detected_lang = detect_language(input_text) if detected_type == "code" else None
    preview = input_text[:80].replace("\n", " ") + ("…" if len(input_text) > 80 else "")

    MODE_EMOJI = {"review": "🔍", "debug": "🐛", "explain": "📚", "optimize": "⚡", "security": "🛡️", "ask": "💬"}
    emoji = MODE_EMOJI.get(mode, "🔍")

    demo_note = (
        f"**🔑 Demo Mode** — Add your `GEMINI_API_KEY` to `backend/.env` for real AI mentoring.\n\n"
        f"**Mode:** `{mode.upper()}` {emoji} | **Input type:** `{detected_type.upper()}` | "
        f"**Language:** `{detected_lang or 'N/A'}`\n\n**Preview:** {preview}"
    )
    sections = [
        AnalysisSection(title="SETUP REQUIRED", emoji="🔑", content=demo_note),
        AnalysisSection(title="PROJECT UNDERSTANDING", emoji="🧠",
                        content="Demo mode — real analysis detects what your code does, its purpose, and intended users."),
        AnalysisSection(title="CODE QUALITY ANALYSIS", emoji="👨‍💻",
                        content="Demo mode — real analysis gives a detailed score out of 10 with specific strengths and weaknesses.",
                        score=SectionScore(score=None, max_score=10)),
        AnalysisSection(title="SECURITY ANALYSIS", emoji="🔐",
                        content="Demo mode — real analysis finds SQL injection, exposed secrets, auth flaws, and more."),
        AnalysisSection(title="FINAL DECISION ENGINE", emoji="📊",
                        content="Demo mode — real analysis gives: ✅ CONTINUE | ⚠️ IMPROVE | 🔧 REFACTOR | 🔄 PIVOT | ❌ DROP"),
        AnalysisSection(title="MENTOR LESSON", emoji="🎓",
                        content="Demo mode — real analysis teaches you the #1 thing to learn from this code."),
    ]
    return AnalyzeResponse(
        success=True, input_type=detected_type, mode=mode, language=detected_lang,
        sections=sections, final_decision="IMPROVE", confidence_score=0,
        readiness_score=None, code_quality_score=None, improved_code=None,
    )
