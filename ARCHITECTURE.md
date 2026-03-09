# RCM Denial Prediction Engine - Architecture & Flow Documentation

## 📊 Application Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER (PORT 3000)                │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              NEXT.JS APP ROUTER                      │   │
│  │  (app/ directory - React Server Components)          │   │
│  └──────────────────────────────────────────────────────┘   │
│                            │                                 │
│        ┌───────────────────┼───────────────────┐            │
│        ▼                   ▼                   ▼            │
│   ┌─────────┐      ┌─────────────┐    ┌────────────┐      │
│   │ Layout  │      │  Page (/)   │    │ Globals    │      │
│   │ (Root)  │      │  Component  │    │ CSS        │      │
│   └─────────┘      └─────────────┘    └────────────┘      │
│                            │                                 │
│                    ┌───────┴────────┐                       │
│                    ▼                ▼                        │
│            ┌──────────────┐  ┌──────────────┐              │
│            │ Form Inputs  │  │ UI Display   │              │
│            │ (React State)│  │ (Results)    │              │
│            └──────┬───────┘  └──────────────┘              │
│                   │                  ▲                       │
│                   │ (fetch POST)      │ (JSON)               │
│                   ▼                  │                       │
│            ┌──────────────────────────────┐                │
│            │  /api/predict ENDPOINT       │                │
│            │  (HTTP POST)                 │                │
│            └──────┬───────────────────────┘                │
└─────────────────┼──────────────────────────────────────────┘
                  │
┌─────────────────┼──────────────────────────────────────────┐
│  BACKEND / API LAYER (NODE.JS RUNTIME)                     │
├─────────────────┼──────────────────────────────────────────┤
│                 ▼                                            │
│        ┌────────────────────┐                              │
│        │  API Route Handler │                              │
│        │  /api/predict      │                              │
│        │  (route.ts)        │                              │
│        └────────┬───────────┘                              │
│                 │                                            │
│     ┌───────────┼───────────┐                              │
│     ▼           ▼           ▼                              │
│  ┌──────┐  ┌──────────┐  ┌────────┐                       │
│  │Rate  │  │Input     │  │Security│                       │
│  │Limit │  │Validation│  │Headers │                       │
│  │Check │  │(Zod)     │  │Middle  │                       │
│  └──────┘  └────┬─────┘  └────────┘                       │
│                 │                                            │
│                 ▼                                            │
│        ┌──────────────────┐                                │
│        │ lib/validation.ts│                                │
│        │ - Santize input  │                                │
│        │ - Validate types │                                │
│        │ - XSS protect    │                                │
│        └────────┬─────────┘                                │
│                 │                                            │
│        ┌────────▼─────────┐                                │
│        │ lib/agents.ts    │                                │
│        │ AI Prediction    │                                │
│        │ - Rule Engine    │                                │
│        │ - Risk Scoring   │                                │
│        │ - Recommendations│                                │
│        └────────┬─────────┘                                │
│                 │                                            │
│                 ▼                                            │
│        ┌──────────────────┐                                │
│        │ Return Response  │                                │
│        │ JSON with Score  │                                │
│        └──────────────────┘                                │
└──────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow Diagram

```
USER INTERACTION:
┌────────┐
│ User   │
│ Opens  │────→ http://localhost:3000
└────────┘
   │
   ▼
┌─────────────────────────────────┐
│ Browser Renders Home Page       │
│ - Shows form with clay cards    │
│ - Pre-populated with test data  │
└─────────────────────────────────┘
   │
   ▼
┌─────────────────────────────────┐
│ User Fills/Modifies Form        │
│ - React State Updates (local)   │
│ - No API calls yet              │
└─────────────────────────────────┘
   │
   ▼
┌─────────────────────────────────────────┐
│ User Clicks "Predict Denial Risk"       │
│ Button                                  │
└─────────────────────────────────────────┘
   │
   ▼
REQUEST DATA PREPARATION:
┌──────────────────────────────────┐
│ Form State → JSON Payload        │
│ {                                │
│   payerName: "Medicare",         │
│   cptCode: "99214",              │
│   icd10Codes: ["I10", "E11.9"],  │
│   billedAmount: 250,             │
│   patientAge: 67,                │
│   providerNpi: "1234567890",     │
│   placeOfService: "11",          │
│   priorAuthObtained: true,       │
│   notes: ""                      │
│ }                                │
└──────────────────────────────────┘
   │
   ▼
HTTP REQUEST:
┌──────────────────────────────────┐
│ POST /api/predict                │
│ Headers: Content-Type: JSON      │
│ Body: Payload (above)            │
│ Timeout: 30 seconds              │
└──────────────────────────────────┘
   │
   ▼
SERVER PROCESSING:
┌──────────────────────────────┐
│ 1. Rate Limit Check          │
│    - Get client IP           │
│    - Check 30 req/min limit  │
│    - If exceeded: return 429 │
└──────────────────────────────┘
   │
   ▼
┌──────────────────────────────┐
│ 2. Parse JSON Body           │
│    - Parse JSON string       │
│    - Catch parse errors      │
│    - Return 400 if invalid   │
└──────────────────────────────┘
   │
   ▼
┌──────────────────────────────┐
│ 3. Validate with Zod         │
│    - Check all types         │
│    - Validate formats        │
│    - Sanitize text (XSS)     │
│    - Return 400 if invalid   │
└──────────────────────────────┘
   │
   ▼
┌──────────────────────────────┐
│ 4. Run AI Agent              │
│    - Load prediction engine  │
│    - Apply rule 1-4          │
│    - Calculate risk score    │
│    - Generate recommendations│
│    - Return 500 on error     │
└──────────────────────────────┘
   │
   ▼
RESPONSE DATA:
┌────────────────────────────┐
│ Success Response (200 OK)  │
│ {                          │
│   riskScore: 25,           │
│   confidence: 0.94,        │
│   predictedDenialReasons:[ │
│     "No issues detected"   │
│   ],                       │
│   preventionActions: [ ... │
│   ],                       │
│   summary: "Low Risk..."   │
│ }                          │
└────────────────────────────┘
   │
   ▼
CLIENT RECEIVES RESPONSE:
┌────────────────────────────┐
│ Update React State         │
│ - result = response data   │
│ - loading = false          │
│ - error = ""               │
└────────────────────────────┘
   │
   ▼
USER SEES RESULTS:
┌────────────────────────────┐
│ UI Updates:                │
│ - Risk Score: 25%          │
│ - Progress Bar Fills       │
│ - Risk Level: "Low"        │
│ - Confidence: 94%          │
│ - Summary displays         │
│ - Prevention Actions list  │
│ - Risk Factors visible     │
└────────────────────────────┘
```

---

## 🔐 Security Flow

```
REQUEST ARRIVES
      │
      ▼
┌──────────────────────────┐
│ MIDDLEWARE               │
│ - Apply Security Headers │
│ - X-Frame-Options: DENY  │
│ - X-Content-Type-Options │
│ - CSP Policy             │
└────────┬─────────────────┘
         │
         ▼
    ┌────────────────┐
    │ Rate Limit     │
    │ - IP Check     │
    │ - 30 req/min   │
    │ - Redis or Mem │
    └──────┬─────────┘
           │
    ┌──────▼──────┐
    │ Is Limited? │
    └──────┬───┬──┘
           │   No
           │   │
      Yes  │   ▼
        429│  ┌──────────────────┐
           │  │ Parse Request    │
           │  │ - JSON.parse()   │
           │  │ - Catch errors   │
           │  └────────┬─────────┘
           │           │
           └─────────────
                       │
                ┌──────▼──────────┐
                │ Zod Validation  │
                │ - Type check    │
                │ - Format check  │
                │ - Sanitize XSS  │
                │ - Transform     │
                └────────┬────────┘
                         │
                  ┌──────▼──────┐
                  │ Is Valid?   │
                  └──────┬───┬──┘
                    400 │   │ Yes
              Invalid ◄──┘   │
                         Valid
                             │
                             ▼
                      ┌────────────────┐
                      │ Run AI Engine  │
                      │ - Safe logic   │
                      │ - No injection │
                      └────────┬───────┘
                               │
                               ▼
                      ┌────────────────┐
                      │ Return 200 OK  │
                      │ - No sensitive │
                      │   data exposed │
                      └────────────────┘
```

---

## 🤖 AI Prediction Engine Logic

```
INPUT: Validated Claim Data
{
  payerName: "Medicare",
  cptCode: "99214",
  icd10Codes: ["I10", "E11.9"],
  billedAmount: 250,
  patientAge: 67,
  providerNpi: "1234567890",
  placeOfService: "11",
  priorAuthObtained: true,
  notes: ""
}
      │
      ▼
   START SCORING
   riskScore = 15 (baseline)
   reasons = []
   actions = []
      │
      ├─────────────────────────────────────┐
      │                                     │
      ▼                                     ▼
   RULE 1:                          RULE 2:
   Prior Auth Check                High Dollar Check
      │                                │
   Is priorAuthObtained false?    Is billedAmount > 1500?
      │                                │
   YES ──→ +35 points                YES ──→ +20 points
   NO  ──→ +0 points                NO  ──→ +0 points
      │                                │
      └─────────────────────────────────┘
              │
              ├─────────────────────────────────────┐
              │                                     │
              ▼                                     ▼
           RULE 3:                          RULE 4:
           Coding Complexity               Payer-Specific
                │                              │
           icd10Codes.length > 3?        Does payerName include
                │                        "Medicare"?
           YES ──→ +15 points                 │
           NO  ──→ +0 points            YES ──→ +10 points
                │                        NO  ──→ +0 points
              └─────────────────────────────────┘
                         │
                         ▼
              NORMALIZE SCORE
              Math.min(100, Math.max(0, riskScore))
                         │
          ┌──────────────┼──────────────┐
          │              │              │
          ▼ < 40         ▼ 40-70        ▼ ≥ 70
        Low           Moderate         High
          │              │              │
          ▼              ▼              ▼
    "Low Risk:      "Moderate:      "High Risk:
    appears clean  Review before  likely to be
    for submit"    submit"        denied"
          │              │              │
          └──────────────┼──────────────┘
                         │
                         ▼
           GENERATE PREVENTION ACTIONS
           Based on detected rules
                         │
                         ▼
              RETURN OUTPUT JSON
              {
                riskScore: 25,
                confidence: 0.94,
                predictedDenialReasons: [...],
                preventionActions: [...],
                summary: "Low Risk..."
              }
```

---

## 📁 File Dependencies

```
app/page.tsx (HOME PAGE)
    │
    ├─► Imports: "use client" (Client Component)
    │   setState, fetch API
    │
    ├─► Calls: POST /api/predict
    │
    └─► Uses: globals.css classes
        - .clay-card
        - .clay-input
        - .clay-button
        - .soft-badge
        - .progress-bar


app/api/predict/route.ts (API ENDPOINT)
    │
    ├─► Imports:
    │   - NextRequest, NextResponse
    │   - checkRateLimit from lib/rate-limit.ts
    │   - ClaimPredictionSchema from lib/validation.ts
    │   - runPredictionAgent from lib/agents.ts
    │
    ├─► Process:
    │   1. Rate limit check
    │   2. JSON parse
    │   3. Zod validation
    │   4. Run AI agent
    │   5. Return response
    │
    └─► Returns: JSON or Error


lib/validation.ts (INPUT VALIDATION)
    │
    ├─► Imports:
    │   - Zod schema validation
    │   - xss HTML sanitizer
    │
    ├─► Exports:
    │   - ClaimPredictionSchema
    │   - ClaimPredictionInput type
    │
    └─► Used by:
        - /api/predict/route.ts


lib/rate-limit.ts (RATE LIMITING)
    │
    ├─► Imports:
    │   - NextRequest
    │   - Redis (optional)
    │   - Ratelimit
    │
    ├─► Exports:
    │   - checkRateLimit(request)
    │
    └─► Used by:
        - /api/predict/route.ts


lib/agents.ts (AI PREDICTION)
    │
    ├─► Imports:
    │   - ClaimPredictionInput type
    │
    ├─► Exports:
    │   - runPredictionAgent(input)
    │
    └─► Used by:
        - /api/predict/route.ts


middleware.ts (SECURITY)
    │
    └─► Runs on every request
        - Adds security headers
        - Applied globally
```

---

## 🔄 Request/Response Cycle Timeline

```
TIME    ACTION                          LOCATION
────────────────────────────────────────────────────────────
0ms     User clicks "Predict Risk"      Browser
5ms     setState({ loading: true })     React
10ms    fetch() POST to /api/predict    Network
50ms    Request arrives at server       Node.js
        Middleware adds headers
55ms    Rate limit check                lib/rate-limit.ts
60ms    JSON.parse() request            app/api/predict/route.ts
65ms    Zod validation                  lib/validation.ts
70ms    Run AI engine                   lib/agents.ts
        - Calculate score               (~700ms here)
770ms   Build response object           lib/agents.ts
775ms   Return NextResponse (200)       app/api/predict/route.ts
780ms   Response arrives at browser     Network
785ms   setResult(data)                 React
790ms   setLoading(false)               React
795ms   Component re-renders            React
800ms   User sees results               Screen
────────────────────────────────────────────────────────────
TOTAL: ~800ms from click to visible results
```

---

## 📊 Component Structure

```
RootLayout (app/layout.tsx)
│
└─► Page (app/page.tsx) [CLIENT]
    │
    ├─► Header Section
    │   ├─► Badge
    │   ├─► H1 Title
    │   └─► Stats Card (floating)
    │
    ├─► Main Grid
    │   │
    │   ├─► Left (col-span-3)
    │   │   └─► Form (clay-card)
    │   │       ├─► Inputs (8x)
    │   │       ├─► Checkbox
    │   │       └─► Submit Button
    │   │
    │   └─► Right (col-span-2)
    │       ├─► Analysis Panel (clay-card)
    │       │   ├─► Badge
    │       │   ├─► Risk Score Display
    │       │   ├─► Progress Bar
    │       │   ├─► Metrics Grid
    │       │   └─► Summary Text
    │       │
    │       └─► Prevention Panel (clay-card)
    │           └─► Actions List
    │
    ├─► Insights Section (conditional)
    │   ├─► Risk Factors Card
    │   └─► Prevention Actions Card
    │
    ├─► How It Works Section
    │   └─► 3 Step Cards
    │
    └─► Footer
```

---

## 💾 State Management

```
Initial State:
form = {
  payerName: "Medicare",
  cptCode: "99214",
  icd10Codes: "I10, E11.9",
  billedAmount: 250,
  patientAge: 67,
  providerNpi: "1234567890",
  placeOfService: "11",
  priorAuthObtained: true,
  notes: ""
}
result = null
loading = false
error = ""

On Form Change:
setForm({ ...form, [field]: value })

On Submit:
1. setLoading(true)
2. setError("")
3. setResult(null)
4. fetch POST /api/predict
5. Parse response
6. setResult(data) OR setError(err)
7. setLoading(false)

Conditional Rendering:
- If loading: show "Analyzing..."
- If error: show error message
- If result: show scores & actions
```

---

## 🎨 CSS Inheritance Chain

```
Global Variables (app/globals.css)
  │
  ├─► :root CSS Variables
  │   ├─► --medical-blue: #2f80ed
  │   ├─► --teal: #33d1c6
  │   ├─► --cyan: #7ee8fa
  │   ├─► --purple: #8b5cf6
  │   ├─► --bg-start: #eef7ff
  │   ├─► --bg-end: #ffffff
  │   ├─► --text-main: #17324d
  │   └─► --text-soft: #5f7892
  │
  ├─► Claymorphism Base Classes
  │   ├─► .clay-card
  │   ├─► .clay-panel
  │   ├─► .clay-input
  │   ├─► .clay-button
  │   └─► .soft-badge
  │
  ├─► Component Classes
  │   ├─► .progress-shell
  │   ├─► .progress-bar
  │   ├─► .floating
  │   └─► .floating-delay
  │
  └─► Animation Keyframes
      └─► @keyframes float

Tailwind CSS (tailwind.config.ts)
  │
  ├─► Content paths scan
  │   ├─► pages/**
  │   ├─► components/**
  │   └─► app/**
  │
  ├─► Theme Extensions
  │   └─► (uses defaults)
  │
  └─► Plugins
      └─► (none currently)

Responsive Classes (app/page.tsx)
  │
  ├─► md: (768px)
  │   ├─► md:grid-cols-2
  │   ├─► md:col-span-2
  │   └─► md:text-5xl
  │
  └─► lg: (1024px)
      ├─► lg:col-span-3
      ├─► lg:col-span-2
      ├─► lg:flex-row
      ├─► lg:items-end
      └─► lg:justify-between
```

---

## 🚀 Build & Deployment Flow

```
LOCAL DEVELOPMENT:
npm run dev
    │
    ▼
Next.js Dev Server (port 3000)
    │
    ├─► Hot reload enabled
    ├─► Source maps enabled
    ├─► Full error messages
    └─► Fast refresh


PRODUCTION BUILD:
npm run build
    │
    ├─► TSC Type Check
    │   └─► Check all types
    │
    ├─► Next.js Compilation
    │   ├─► Optimize code
    │   ├─► Tree shake
    │   └─► Minify CSS/JS
    │
    ├─► Static Generation
    │   ├─► Pre-render pages
    │   └─► Generate routes
    │
    └─► .next/ Output
        ├─► chunks/ (JS split)
        ├─► static/ (CSS, fonts)
        └─► server/ (API routes)


PRODUCTION START:
npm start
    │
    ▼
Next.js Server
    │
    ├─► Middleware enabled
    ├─► Security headers
    ├─► API routes ready
    └─► Optimized serving
```

---

## 📈 Monitoring Opportunities

```
Could log/monitor:

Client-Side:
- Form submissions
- API request times
- Error occurrences
- User interactions

Server-Side:
- Request count
- Rate limit triggers
- Validation errors
- API response times
- Error rates
- Risk score distribution

Analytics:
- Average risk scores
- Common denial patterns
- Provider performance
- Payer denial rates
- Time trends

This is great for future improvements!
```

---

## 🔧 Configuration Flow

```
Environment Setup:
.env.local (optional)
    │
    ├─► UPSTASH_REDIS_REST_URL (optional)
    ├─► UPSTASH_REDIS_REST_TOKEN (optional)
    ├─► MODEL_API_URL (future)
    └─► MODEL_API_KEY (future)


TypeScript Config:
tsconfig.json
    │
    ├─► Compiler options
    ├─► Module resolution
    ├─► Path aliases (@/*)
    └─► Include paths


Build Config:
next.config.js
    │
    ├─► React strict mode
    ├─► Image optimization
    ├─► API routes
    └─► Middleware


Styling Config:
tailwind.config.ts
postcss.config.js
    │
    ├─► Content scanning
    ├─► Theme extending
    ├─► Plugin loading
    └─► Auto-prefixing
```

---

This comprehensive documentation provides a complete picture of how the RCM Denial Prediction Engine works at every level!
