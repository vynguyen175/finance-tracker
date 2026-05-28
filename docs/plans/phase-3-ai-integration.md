# Phase 3: AI Integration Implementation Plan

**Goal:** Auto-categorize transactions on import using keyword matching (local) with Claude API upgrade path (production).

**Architecture:** Two-layer categorization. Layer 1: keyword-based matching runs locally with no API key. Layer 2: Claude API for ambiguous transactions when API key is available. User can review and override all categorizations before confirming import.

**Tech Stack:** Next.js 14, TypeScript, Anthropic SDK (optional)

---

## Tasks

### Task 1: Keyword Categorizer
- Create src/lib/categorizer.ts
- Map common Canadian merchants/keywords to categories
- Returns category name for each transaction description

### Task 2: Claude API Categorizer
- Add Claude API integration to categorizer.ts
- Falls back to keyword matching when no API key
- Batch processing (20-30 descriptions per request)

### Task 3: Categorization API Route
- POST /api/categorize
- Accepts array of descriptions, returns categories
- Uses keyword or AI based on API key availability

### Task 4: Update Import Flow
- Add categorization step between preview and confirm
- Show category badges on each transaction in preview
- User can change categories before importing
- "Categorize" button triggers categorization

### Task 5: End-to-End Test
