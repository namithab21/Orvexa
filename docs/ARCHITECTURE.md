# ScamSense AI — Architecture & Design

## Overview

ScamSense AI follows a modular, offline-capable, privacy-first architecture designed to run smoothly on standard Windows laptops without paid API keys.

## Fraud Intelligence Pipeline (`backend/app/ai/`)

1. **Module 1 (`language_detector.py`)**: Detects English, Kannada (`\u0C80-\u0CFF` + Romanized markers), Hindi (`\u0900-\u097F` + Hinglish markers), and mixed-language messages while preserving the original input verbatim.
2. **Module 3 (`manipulation_detector.py`)**: Evaluates 10 psychological manipulation strategies (Fear Induction, Artificial Urgency, Authority Impersonation, Reward Baiting, Trust Exploitation, Secrecy Enforcement, Financial Pressure, Emotional Manipulation, Threat-Based Coercion, Credential Extraction) and extracts exact verbatim evidence snippets. Includes protective-negation guards so legitimate bank warnings ("Never share your OTP") are not misclassified.
3. **Module 2 (`fraud_classifier.py`)**: Evaluates 12 Indian and global fraud categories using strong multilingual phrases, structural cues (shortened URLs, `.apk` references, UPI handles), and contextual rules. Single isolated keywords never trigger high-risk fraud labels alone.
4. **Module 4 (`risk_engine.py`)**: Computes an explainable `0–100` risk score strictly from documented risk factors and maps it to `LOW`, `SUSPICIOUS`, `HIGH RISK`, or `CRITICAL`, while clearly stating that confirmed fraud requires independent verification.
5. **Module 5 (`response_generator.py`)**: Generates localized explanations, short voice scripts, immediate actions, actions to avoid, and Indian reporting guidance (`1930` & `cybercrime.gov.in`) in English, Kannada, and Hindi from the versioned knowledge base (`fraud_kb.json`).
6. **Optional Local LLM (`llm_provider.py`)**: Supports optional local Ollama enrichment with strict untrusted-data isolation and prompt-injection filtering. Disabled by default so the entire system runs deterministically offline.

## Interactive Safety Assistant (`backend/app/services/assistant_service.py`)

**Talk to ScamSense** supports multi-turn session context and 8 grounded safety workflows:
- Received suspicious message
- Clicked suspicious link
- Asking for OTP
- Already shared OTP (Emergency)
- Shared banking credentials / PIN (Emergency)
- Transferred money (Emergency)
- Installed suspicious / screen-sharing app (Emergency)
- Threatening / Digital Arrest call (Emergency)
- Shared personal KYC info

## Privacy & Security Controls (`backend/app/core/security.py`)

- Validates text length, image extensions + Pillow decoding, and audio extensions + magic-byte headers.
- Never persists uploaded image or audio binaries to disk.
- Redacts numeric codes (OTPs/account numbers) and UPI IDs before storing history previews in SQLite.
- Never exposes internal stack traces on errors.

