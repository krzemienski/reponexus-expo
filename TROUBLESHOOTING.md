# 🔧 Topic Nexus - Troubleshooting Guide

> **Last Updated:** November 6, 2025
> **Purpose:** Common issues and their solutions

---

## 📋 Table of Contents

1. [GitHub OAuth Issues](#github-oauth-issues)
2. [API Rate Limiting](#api-rate-limiting)
3. [AI Features Not Working](#ai-features-not-working)
4. [Authentication Problems](#authentication-problems)
5. [App Performance Issues](#app-performance-issues)
6. [Common Error Messages](#common-error-messages)

---

## 🔐 GitHub OAuth Issues

### Problem: "GitHub Connection Required" when starring repos

**Symptoms:**
- Error message appears when trying to star a repository
- "Sign in with GitHub" button doesn't work
- Can't sync GitHub profile

**Solutions:**

#### 1. Check if GitHub OAuth is configured

**In Vibecode App:**
1. Open app → ENV tab
2. Check if these exist:
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
3. If missing → [Follow OAuth setup guide](./README.md#-github-oauth-optional---unlock-star--sync-features)

#### 2. Verify OAuth callback URL

**In GitHub OAuth App Settings:**
1. Go to https://github.com/settings/developers
2. Click your OAuth app
3. Check "Authorization callback URL"
4. Must be exactly: `vibecode://`
5. If different → Update and save

#### 3. Sign in with GitHub (not email/password)

**Problem:** You're signed in with email/password
**Solution:**
1. Go to Profile tab
2. Tap "Sign Out"
3. Tap "Sign In"
4. Tap "Sign in with GitHub" button (black button with GitHub logo)
5. Authorize on GitHub
6. You should be redirected back

#### 4. Clear app cache

1. Go to Profile → Settings
2. Sign out
3. Close and reopen app
4. Sign in with GitHub again

---

### Problem: GitHub OAuth redirect doesn't work

**Symptoms:**
- After authorizing on GitHub, not redirected back to app
- Stuck on GitHub authorization page
- Returns to browser instead of app

**Solutions:**

#### 1. Check app.json scheme

**File:** `/app.json`
```json
{
  "expo": {
    "scheme": "vibecode"  // ← Must be "vibecode"
  }
}
```

#### 2. Verify OAuth callback URL matches scheme

- OAuth callback URL: `vibecode://`
- App scheme: `vibecode`
- These MUST match

#### 3. Test deep linking

In terminal:
```bash
# iOS
xcrun simctl openurl booted vibecode://

# Android
adb shell am start -W -a android.intent.action.VIEW -d "vibecode://"
```

If app doesn't open → deep linking is broken

---

## 🚦 API Rate Limiting

### Problem: "API rate limit exceeded" errors

**Symptoms:**
- Topics won't load
- Repositories show errors
- Search doesn't work

**Explanation:**
GitHub API limits:
- Without token: 60 requests/hour per IP
- With token: 5,000 requests/hour

**Solutions:**

#### 1. Add GitHub Personal Access Token

**In Vibecode App:**
1. Open app → ENV tab
2. Add: `GITHUB_TOKEN` = your token
3. [Get token here](https://github.com/settings/tokens)

#### 2. Wait for rate limit reset

**Check when it resets:**
```bash
curl -I https://api.github.com/users/octocat
# Look for: X-RateLimit-Reset header
```

Rate limit resets every hour

#### 3. Use app caching

The app caches responses for 5 minutes. If you hit rate limits:
1. Pull-to-refresh won't work during limit
2. Cached data will still display
3. Wait 5-10 minutes before trying again

---

## 🤖 AI Features Not Working

### Problem: AI chat returns errors

**Symptoms:**
- "AI service not configured" error
- "Authentication failed" error
- AI responses don't appear

**Solutions:**

#### 1. Check Anthropic API key

**In Vibecode App:**
1. Open app → ENV tab
2. Check if `ANTHROPIC_API_KEY` exists
3. Should start with `sk-ant-`

**If missing:**
1. Get key from https://console.anthropic.com/
2. Add to ENV tab
3. Restart app

#### 2. Verify API key is valid

**Test in terminal:**
```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: YOUR_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 100,
    "messages": [{"role": "user", "content": "Hi"}]
  }'
```

If error → Key is invalid

#### 3. Check backend logs

**In Vibecode App:**
1. Go to LOGS tab
2. Look for errors mentioning "Anthropic" or "AI"
3. Common errors:
   - `invalid API key` → Wrong key
   - `rate limit` → Too many requests
   - `model not found` → Model name wrong

---

## 🔑 Authentication Problems

### Problem: Can't sign in with email/password

**Symptoms:**
- "Sign In" button doesn't work
- Error after entering credentials
- "User not found" error

**Solutions:**

#### 1. Create account first

Email/password auth requires sign up:
1. Tap "Sign In"
2. Tap "Don't have an account? Sign Up"
3. Enter name, email, password
4. Tap "Sign Up"
5. Then sign in

#### 2. Check password requirements

Passwords must be:
- At least 8 characters
- Contain letters and numbers
- No special requirements

#### 3. Check database

**Backend logs:**
```
Look for: "User created" or "Sign in successful"
```

If no logs → Database connection issue

---

### Problem: Session expires immediately

**Symptoms:**
- Signed out after closing app
- Have to sign in every time
- Session doesn't persist

**Solutions:**

#### 1. Check Better Auth secret

**In backend ENV:**
- `BETTER_AUTH_SECRET` must be at least 32 characters
- Should be random string
- Don't change it (will invalidate sessions)

#### 2. Clear app data

Sometimes old sessions corrupt:
1. Sign out
2. Close app completely
3. Reopen app
4. Sign in again

---

## 📱 App Performance Issues

### Problem: App is slow or laggy

**Symptoms:**
- Scrolling is choppy
- Screens take long to load
- App freezes

**Solutions:**

#### 1. Check network connection

Most features require internet:
- Topics load from GitHub API
- AI requires Anthropic API
- Images load from GitHub

**Test:**
```bash
# In Vibecode app → LOGS tab
# Should see API requests completing
```

#### 2. Clear React Query cache

**In code (temporary fix):**
```typescript
// In any screen
const queryClient = useQueryClient();
queryClient.clear(); // Clears all cached data
```

#### 3. Restart app

1. Close app completely (swipe up from multitasking)
2. Reopen app
3. Should be faster

---

### Problem: Images don't load

**Symptoms:**
- Profile pictures missing
- Repository logos missing
- Placeholder icons everywhere

**Solutions:**

#### 1. Check image URLs

GitHub images require internet access. Check:
- Network connection
- GitHub API is responding

#### 2. Check CORS

Images load from `github.com` and `githubusercontent.com`:
- Should work without configuration
- If blocked → Network/firewall issue

---

## ⚠️ Common Error Messages

### "Unauthorized"

**Means:** Not signed in or session expired

**Fix:**
1. Go to Profile tab
2. Sign in again
3. If already signed in → Sign out and sign in

---

### "GitHub account not connected"

**Means:** Trying to use GitHub feature without OAuth

**Fix:**
1. Sign out
2. Sign in with GitHub (not email/password)
3. Or follow OAuth setup guide

---

### "Failed to fetch"

**Means:** Network error or backend offline

**Fix:**
1. Check internet connection
2. Check backend is running (should auto-restart)
3. Check LOGS tab for backend errors

---

### "API rate limit exceeded"

**Means:** Too many GitHub API requests

**Fix:**
1. Add `GITHUB_TOKEN` to ENV tab
2. Wait 1 hour for reset
3. Use cached data in meantime

---

### "AI service error"

**Means:** Anthropic API issue

**Fix:**
1. Check `ANTHROPIC_API_KEY` in ENV tab
2. Verify key is valid at console.anthropic.com
3. Check backend logs for details

---

### "Failed to star repository"

**Means:** GitHub OAuth not configured or expired

**Fix:**
1. Check OAuth credentials in ENV tab
2. Sign out and sign in with GitHub
3. Try starring again

---

## 🔍 Debugging Tips

### Check Backend Logs

**In Vibecode App:**
1. Go to LOGS tab
2. Look for errors (red text)
3. Common patterns:
   - `❌` = Error
   - `⚠️` = Warning
   - `✅` = Success
   - `🔐` = Auth related
   - `🤖` = AI related
   - `📊` = API call

### Check Frontend Logs

**In Expo:**
```
Look for console.error() messages
Check network tab for failed requests
```

### Test API Endpoints

**Backend health:**
```bash
curl http://localhost:3000/health
# Should return: {"status":"ok"}
```

**Test trending:**
```bash
curl http://localhost:3000/api/topics/trending
# Should return JSON with topics array
```

**Test AI:**
```bash
curl -X POST http://localhost:3000/api/ai/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"test"}'
# Should return AI response
```

---

## 📞 Still Need Help?

### Information to Provide

When reporting issues, include:
1. **What you were doing** - Step-by-step
2. **What happened** - Exact error message
3. **Backend logs** - From LOGS tab
4. **Environment** - iOS or Android?
5. **Setup** - OAuth configured? Token added?

### Check These First

Before reporting:
- [ ] Restarted the app
- [ ] Checked ENV variables are set
- [ ] Tested with good internet connection
- [ ] Checked backend logs
- [ ] Followed relevant troubleshooting steps above

---

## 🆘 Emergency Reset

If nothing works:

1. **Clear everything:**
   ```bash
   # In app
   - Sign out
   - Close app
   - Reopen app
   ```

2. **Reset backend:**
   ```bash
   # Backend will auto-restart
   # Or manually restart if needed
   ```

3. **Reset database:**
   ```bash
   cd backend
   rm prisma/dev.db
   bunx prisma migrate deploy
   ```

4. **Start fresh:**
   - Sign in again
   - Follow topics again
   - Test features one by one

---

**Last Resort:** Delete app data and reinstall
