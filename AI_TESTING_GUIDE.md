# AI Features Testing Guide

**Date:** November 6, 2025
**Status:** Ready for Testing

---

## Overview

This guide will help you test the AI features in Topic Nexus, including both success cases and error handling.

---

## Prerequisites

### Option 1: With Real API Key (Recommended for Full Testing)
1. Get an Anthropic API key from https://console.anthropic.com/
2. Add it to Vibecode ENV tab as `ANTHROPIC_API_KEY`
3. Restart the app

### Option 2: Without API Key (Test Error Handling)
- Skip the API key setup to test error messages

---

## Test Cases

### 1. AI Chat Assistant

#### Access the Feature
1. Open the app
2. Tap the "AI" tab at the bottom (Bot icon)
3. You should see the AI Assistant screen with a welcome message

#### Test: Sending a Message (Success Case)
**Prerequisites:** Real API key configured

1. Type "What is React?" in the input field
2. Tap the send button
3. **Expected:**
   - Your message appears in a purple bubble on the right
   - Loading indicator shows (Bot icon with spinner)
   - AI response appears in a dark bubble on the left
   - Haptic feedback when response arrives
   - Character counter shows at bottom

#### Test: Conversation History
**Prerequisites:** Real API key configured

1. Send first message: "What is React?"
2. Wait for response
3. Send follow-up: "What are its main benefits?"
4. **Expected:**
   - AI remembers the context (React)
   - Response is relevant to React specifically
   - Both messages show in chat history

#### Test: Quick Actions
**Prerequisites:** Real API key configured

1. On a fresh AI chat (only welcome message visible)
2. Tap one of the quick action buttons (e.g., "What's trending in AI?")
3. **Expected:**
   - Button text fills the input field
   - You can edit before sending or send immediately
   - Haptic feedback on tap

#### Test: Error Handling - No API Key
**Prerequisites:** NO API key configured

1. Send any message
2. **Expected:**
   - Error alert shows: "AI service is not configured yet. Please add your Anthropic API key in the Vibecode ENV tab."
   - Your message is removed from the chat
   - Error haptic feedback
   - You can try again after adding key

#### Test: Error Handling - Invalid API Key
**Prerequisites:** Invalid API key (e.g., "test-key-123")

1. Send any message
2. **Expected:**
   - Error alert shows: "API authentication failed. Please check your Anthropic API key in the ENV tab."
   - Your message is removed from the chat
   - Error haptic feedback

#### Test: Character Limit
1. Type or paste more than 500 characters
2. **Expected:**
   - Input stops at 500 characters
   - Character counter shows "500/500"
   - Send button still works

---

### 2. AI Repository Summaries

#### Access the Feature
1. Navigate to any repository detail screen
2. Scroll to the action buttons section
3. Look for "Generate AI Summary" button with Sparkles icon

#### Test: Generate Summary (Success Case)
**Prerequisites:** Real API key configured

1. Tap "Generate AI Summary" button
2. **Expected:**
   - Button shows loading spinner
   - After 2-5 seconds, summary appears in a card
   - Button text changes to "Hide AI Summary"
   - Summary is in plain English
   - Includes: what the project does, who uses it, key features
   - "Powered by Claude AI" attribution shown
   - Haptic feedback on completion

#### Test: Toggle Summary
**Prerequisites:** Summary already generated

1. Tap "Hide AI Summary" button
2. **Expected:** Summary card disappears
3. Tap "Show AI Summary" button
4. **Expected:** Same summary appears again (no re-generation)

#### Test: Error Handling - No API Key
**Prerequisites:** NO API key configured

1. Tap "Generate AI Summary" button
2. **Expected:**
   - Error alert shows: "AI service is not configured yet. Please add your Anthropic API key in the Vibecode ENV tab."
   - No summary appears
   - Error haptic feedback

#### Test: Error Handling - Repository Without README
**Prerequisites:** Real API key configured, repo with no README

1. Find a repo without a README
2. Tap "Generate AI Summary" button
3. **Expected:**
   - Summary still generates (uses description and metadata)
   - Summary is shorter but still useful

---

## Error Messages Reference

### Frontend Error Messages

| Error Type | Alert Title | Message | User Action |
|------------|-------------|---------|-------------|
| No API Key | "AI Error" / "AI Summary Error" | "AI service is not configured yet. Please add your Anthropic API key in the Vibecode ENV tab." | Go to ENV tab, add `ANTHROPIC_API_KEY` |
| Invalid Key | "AI Error" / "AI Summary Error" | "API authentication failed. Please check your Anthropic API key in the ENV tab." | Verify API key is correct |
| Rate Limit | "AI Error" / "AI Summary Error" | "Too many requests. Please wait a moment and try again." | Wait 1 minute, try again |
| Repo Not Found | "AI Summary Error" | "Repository not found. Please try a different repository." | Try a different repo |
| Generic Error | "AI Error" / "AI Summary Error" | "Failed to get AI response. Please try again." / "Failed to generate AI summary. Please try again." | Retry or check logs |

---

## Backend Logs to Check

### Success Logs

```
🤖 [AI Chat] User message: "What is React?..."
✅ [AI Chat] Response generated (XXX chars)
```

```
📝 [AI Summary] Generating summary for owner/repo
✅ [AI Summary] Generated summary for owner/repo
```

### Error Logs

```
❌ [AI Chat] Anthropic API error: {"type":"error","error":{"type":"authentication_error","message":"invalid x-api-key"}}
```

```
❌ [AI Summary] Anthropic API error: ...
```

---

## Testing Checklist

### AI Chat Assistant
- [ ] Screen loads with welcome message
- [ ] Can send messages
- [ ] AI responds correctly
- [ ] Conversation history works
- [ ] Quick actions populate input
- [ ] Character counter works (max 500)
- [ ] Send button disables when empty
- [ ] Send button disables while loading
- [ ] Loading indicator shows during request
- [ ] Haptic feedback on send
- [ ] Haptic feedback on response
- [ ] Error handling: no API key
- [ ] Error handling: invalid API key
- [ ] Failed messages are removed on error
- [ ] Can scroll through long conversations
- [ ] Keyboard avoidance works

### AI Repository Summaries
- [ ] Button appears on repo detail screen
- [ ] Button shows correct text (Generate/Show/Hide)
- [ ] Loading spinner shows during generation
- [ ] Summary generates successfully
- [ ] Summary is in plain English
- [ ] Summary is relevant to the repo
- [ ] Can toggle show/hide
- [ ] No re-generation on show
- [ ] Haptic feedback on generation
- [ ] Error handling: no API key
- [ ] Error handling: invalid API key
- [ ] Error handling: repo not found
- [ ] Works with repos that have READMEs
- [ ] Works with repos without READMEs

---

## Performance Expectations

- **AI Chat Response Time:** 2-5 seconds
- **AI Summary Generation Time:** 3-7 seconds
- **Rate Limit:** Depends on Anthropic API tier (typically 50 requests/minute for free tier)
- **Input Character Limit:** 500 characters for chat
- **Conversation History Limit:** Unlimited (stored in memory during session)

---

## Troubleshooting

### Issue: "AI service not configured"
- **Cause:** No API key in environment
- **Fix:** Add `ANTHROPIC_API_KEY` to ENV tab in Vibecode app

### Issue: "API authentication failed"
- **Cause:** Invalid or expired API key
- **Fix:** Get a new key from https://console.anthropic.com/ and update in ENV tab

### Issue: Long response times
- **Cause:** Claude API processing time or network latency
- **Expected:** Normal - AI takes 2-7 seconds to generate responses

### Issue: Rate limit errors
- **Cause:** Too many requests in short time
- **Fix:** Wait 1 minute and try again, or upgrade Anthropic API tier

### Issue: Generic errors
- **Check:** Backend logs at `/home/user/workspace/backend/server.log`
- **Check:** Frontend logs in LOGS tab of Vibecode app
- **Check:** Network connectivity

---

## API Key Setup (Detailed)

### Step 1: Get Anthropic API Key
1. Go to https://console.anthropic.com/
2. Sign up or log in
3. Navigate to "API Keys" section
4. Click "Create Key"
5. Copy the key (starts with `sk-ant-api03-...`)

### Step 2: Add to Vibecode
1. Open Vibecode mobile app
2. Tap "ENV" tab
3. Tap "Add Environment Variable"
4. Name: `ANTHROPIC_API_KEY`
5. Value: Paste your API key (no quotes, no spaces)
6. Tap "Save"

### Step 3: Restart App
1. Pull down to refresh
2. Or force quit and reopen
3. Backend will automatically pick up the new key

---

## Expected User Experience

### When Working Correctly
- ✅ AI responds in natural language
- ✅ Summaries are easy to understand
- ✅ Responses are relevant and helpful
- ✅ UI is smooth with proper loading states
- ✅ Haptic feedback feels natural
- ✅ Errors are clear and actionable

### What Makes This Feature Great
- **Accessibility:** Non-technical users can understand complex repositories
- **Contextual:** AI knows what topics you follow
- **Conversational:** Chat naturally without technical jargon
- **Fast:** Responses in seconds
- **Beautiful:** Polished UI that matches the app
- **Reliable:** Comprehensive error handling with helpful messages

---

## Next Steps After Testing

If all tests pass:
- ✅ AI features are production-ready
- ✅ App is 100% complete
- ✅ Ready for user testing and deployment

If issues found:
- Check logs for specific errors
- Verify API key is correct
- Test network connectivity
- Review backend/frontend error messages
- Contact support if needed

---

**Happy Testing! 🚀**
