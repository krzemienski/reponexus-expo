# Topic Nexus - Setup & Troubleshooting Guide

## Current Status

✅ **GitHub Features: WORKING** (with limitations)
⚠️ **AI Features: NOT WORKING** (requires valid API key)

---

## What's Working Right Now

### ✅ Trending Topics Tab
- **Status**: WORKING
- The backend is successfully fetching trending topics from GitHub
- You should see topics like: Android, React Native, iOS, etc.
- **If you don't see topics**: Check the LOGS tab for errors

### ✅ Topic Details
- **Status**: WORKING
- Clicking on a topic shows its details
- However, the repository count may show 0 due to rate limits

### ⚠️ Topic Search
- **Status**: LIMITED
- Search endpoint returns empty results
- This is due to GitHub API rate limiting (60 requests/hour without token)

### ❌ AI Chat Assistant
- **Status**: NOT WORKING
- Shows error: "API authentication failed"
- **Reason**: The current `ANTHROPIC_API_KEY` is a test/proxy key that doesn't work

---

## How to Fix Each Issue

### 🔧 Fix 1: Add GitHub Personal Access Token

**Problem**: GitHub API rate limits causing empty search results and 403 errors

**Solution**:
1. Go to: https://github.com/settings/tokens
2. Click "Generate new token" → "Generate new token (classic)"
3. Name it: "Topic Nexus App"
4. Select scopes:
   - ✅ **public_repo**
   - ✅ **read:user**
5. Click "Generate token"
6. **Copy the token** (starts with `ghp_` or `github_pat_`)

**Add to app**:
1. Open Vibecode app
2. Go to **ENV tab**
3. Add new variable:
   - **Name**: `GITHUB_TOKEN`
   - **Value**: (paste your token)
4. Backend will restart automatically

**After adding**:
- ✅ Topic search will work
- ✅ Repository counts will be accurate
- ✅ No more 403 rate limit errors
- ✅ 5,000 requests/hour instead of 60

---

### 🔧 Fix 2: Add Real Anthropic API Key

**Problem**: AI features show "authentication failed" error

**Current Key**: `sk-ant-api03-gu2gohc4sha1Thohpeep7ro9vie1ikai-n0tr3al` (test/proxy, doesn't work)

**Solution**:
1. Go to: https://console.anthropic.com/
2. Sign up or log in
3. Navigate to **API Keys** section
4. Click "Create Key"
5. Name it: "Topic Nexus"
6. **Copy the API key** (starts with `sk-ant-api03-`)

**Add to app**:
1. Open Vibecode app
2. Go to **ENV tab**
3. Find `ANTHROPIC_API_KEY` (or add new one)
4. **Replace** the current value with your real key
5. Backend picks it up automatically (no restart needed)

**After adding**:
- ✅ AI chat will work
- ✅ Repository summaries will generate
- ✅ Trend explanations will work
- ✅ Smart search will function

---

## Testing Checklist

### Test 1: GitHub Features (After adding `GITHUB_TOKEN`)
1. Open app → **Trending tab**
2. ✅ You should see trending topics (Android, React Native, iOS, etc.)
3. Tap on a topic
4. ✅ Repository count should show real numbers (e.g., "127K repos")
5. Go to **Explore tab**
6. Search for "react"
7. ✅ You should see search results

### Test 2: AI Features (After adding real `ANTHROPIC_API_KEY`)
1. Open app → **AI tab**
2. Type: "What is React?"
3. Click Send
4. ✅ You should get an AI response explaining React
5. Try: "Find Python libraries"
6. ✅ You should get relevant suggestions

---

## How to Check If Keys Are Configured

### Method 1: Check Backend Logs
Look for these lines when backend starts:
```
🔑 GitHub Token: ✅ Configured
🤖 Anthropic API Key: ✅ Configured
```

If you see "⚠️ Not configured", the key is missing.

### Method 2: Test Endpoints Directly

**Test GitHub**:
```bash
curl "http://localhost:3000/api/topics/trending?timeframe=weekly&limit=3"
```
- ✅ If returns topics: GitHub working
- ❌ If returns empty: GitHub rate limited

**Test AI**:
```bash
curl -X POST "http://localhost:3000/api/ai/chat" \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello"}'
```
- ✅ If returns response: AI working
- ❌ If returns "authentication error": API key invalid

---

## Frequently Asked Questions

### Q: Why do I see topics in Trending but not in Search?
**A**: Search requires more API calls and hits rate limits faster. Add `GITHUB_TOKEN` to fix.

### Q: Do I need both API keys?
**A**:
- `GITHUB_TOKEN`: **Required** for core features (topics, repos, search)
- `ANTHROPIC_API_KEY`: **Optional** but needed for AI features (chat, summaries)

### Q: Where do I add these keys?
**A**: In the Vibecode mobile app → **ENV tab** → Add or update environment variables

### Q: Will my keys be safe?
**A**: Yes, they're stored as environment variables and not exposed to the frontend.

### Q: How much do these cost?
**A**:
- GitHub Token: **FREE** (personal access token)
- Anthropic API: **Pay-as-you-go** (first $5 is usually free for new accounts)

### Q: Can I use the app without any keys?
**A**: Yes, but with limitations:
- ✅ UI and navigation work
- ✅ Some trending topics show
- ⚠️ Search doesn't work
- ❌ AI features don't work

---

## Quick Summary

**To make the app fully functional:**

1. **Get GitHub Token** → https://github.com/settings/tokens
   - Add to ENV tab as: `GITHUB_TOKEN`
   - Required for: Topics, Search, Repos

2. **Get Anthropic Key** → https://console.anthropic.com/
   - Add to ENV tab as: `ANTHROPIC_API_KEY`
   - Required for: AI Chat, Summaries

**Total time: ~5 minutes**

Once both are added, **all 60+ features will work perfectly!** 🎉
