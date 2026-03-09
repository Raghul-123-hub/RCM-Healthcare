# RCM Denial Prediction Engine - Testing Guide

## 🧪 Complete Testing Guide

This document provides comprehensive test cases and expected responses for the RCM Denial Prediction Engine.

---

## ✅ Pre-Testing Checklist

Before testing, ensure:
- [ ] `npm install` completed successfully
- [ ] `npm run build` passed without errors
- [ ] Development server running: `npm run dev`
- [ ] Browser open at: http://localhost:3000
- [ ] Network tab open (F12 → Network)
- [ ] Console clear of errors (F12 → Console)

---

## 🎯 Test Cases

### Test Case 1: LOW RISK CLAIM ✅ PASS

**Scenario**: All conditions favorable for claim approval

**Input Values**:
```
Payer Name:         Medicare
CPT Code:           99214
ICD-10 Codes:       I10, E11.9
Billed Amount:      $250
Patient Age:        67
Provider NPI:       1234567890
Place of Service:   11
Prior Auth:         ✓ CHECKED
Notes:              (empty)
```

**Expected Output**:
```json
{
  "riskScore": 15,
  "confidence": 0.94,
  "predictedDenialReasons": ["No major issues detected"],
  "preventionActions": ["Standard submission process"],
  "summary": "Low Risk: Claim appears clean for submission."
}
```

**UI Behavior**:
- Risk Score displays: **15%**
- Progress bar: 15% filled (teal)
- Risk Level: **Low** (green indicator)
- Confidence: **94%**
- Status: **Analyzed**
- Action: Just one item "Standard submission process"

**Steps**:
1. Page loads with pre-filled form
2. Click "Predict Denial Risk"
3. Wait ~800ms
4. See results appear in right panel
5. Verify score is 15%

**Common Issue**: If score is different, check that prior auth checkbox IS checked.

---

### Test Case 2: MODERATE RISK CLAIM ⚠️ PASS

**Scenario**: Missing prior authorization (common denial reason)

**Input Values**:
```
Payer Name:         Medicare
CPT Code:           99214
ICD-10 Codes:       I10, E11.9
Billed Amount:      $250
Patient Age:        67
Provider NPI:       1234567890
Place of Service:   11
Prior Auth:         ☐ UNCHECKED  ← KEY CHANGE
Notes:              (empty)
```

**Expected Output**:
```json
{
  "riskScore": 60,
  "confidence": 0.94,
  "predictedDenialReasons": [
    "Prior authorization missing for payer requirement"
  ],
  "preventionActions": [
    "Verify payer policy and submit prior auth request immediately"
  ],
  "summary": "Moderate Risk: Review recommended before submission."
}
```

**UI Behavior**:
- Risk Score: **60%**
- Progress bar: 60% filled (orange/yellow)
- Risk Level: **Moderate** (yellow indicator)
- Denial Reasons: Shows auth-related issue
- Actions: Shows auth submission recommendation

**Steps**:
1. Form loads with prior auth checked
2. **Click to UNCHECK** the prior auth checkbox
3. Click "Predict Denial Risk"
4. See score jump from 15% to 60%
5. Verify warning about missing auth appears

---

### Test Case 3: HIGH RISK CLAIM 🚨 PASS

**Scenario**: Multiple risk factors combined

**Input Values**:
```
Payer Name:         Medicare
CPT Code:           99214
ICD-10 Codes:       I10, E11.9, J45.901, F10.20, M79.3
Billed Amount:      $2500  ← INCREASED
Patient Age:        67
Provider NPI:       1234567890
Place of Service:   11
Prior Auth:         ☐ UNCHECKED
Notes:              Complex case
```

**Expected Output**:
```json
{
  "riskScore": 90,
  "confidence": 0.94,
  "predictedDenialReasons": [
    "Prior authorization missing for payer requirement",
    "High dollar amount triggers manual review",
    "Multiple diagnosis codes increase complexity",
    "Medicare LCD/NCD policy alignment check needed"
  ],
  "preventionActions": [
    "Verify payer policy and submit prior auth request immediately",
    "Attach detailed operative notes and medical necessity letter",
    "Ensure primary diagnosis matches primary procedure",
    "Cross-reference procedure with Local Coverage Determination"
  ],
  "summary": "High Risk: Claim likely to be denied without intervention."
}
```

**UI Behavior**:
- Risk Score: **90%** (bright red)
- Progress bar: 90% filled (red)
- Risk Level: **High**
- Multiple denial reasons shown
- Multiple action steps provided
- Insights section shows all risk factors

**Steps**:
1. Start with form
2. Change ICD-10 to multiple codes: `I10, E11.9, J45.901, F10.20, M79.3`
3. Change amount to: `2500`
4. Ensure prior auth: **unchecked**
5. Click predict
6. See score reach 90%

---

### Test Case 4: INPUT VALIDATION ERROR ❌ FAIL

**Scenario**: Invalid CPT code format

**Input Values**:
```
Payer Name:         Medicare
CPT Code:           999   ← INVALID (only 3 digits, needs 5)
ICD-10 Codes:       I10
Billed Amount:      250
Patient Age:        67
Provider NPI:       1234567890
Place of Service:   11
Prior Auth:         ✓
```

**Expected Output**:
```json
{
  "error": "Validation failed",
  "details": {
    "fieldErrors": {
      "cptCode": ["CPT must be 5 digits"]
    }
  }
}
```

**UI Behavior**:
- Error message appears: **"Validation failed"**
- Result panel stays empty
- No risk score displayed
- User sees red error text below button

**Steps**:
1. Change CPT code to `999`
2. Click predict
3. Error appears below button
4. Try with `99214` - validates
5. Try with `ABC12` - validation fails
6. Try with `00000` - valid format, low risk

**Valid CPT Codes to Test**:
- `99214` ✅
- `99215` ✅
- `00001` ✅
- `99999` ✅
- `999` ❌
- `992141` ❌
- `9921a` ❌

---

### Test Case 5: INVALID ICD-10 CODES ❌ FAIL

**Scenario**: Invalid diagnosis code format

**Input Values**:
```
CPT Code:           99214
ICD-10 Codes:       I10, INVALID, E11.9  ← INVALID CODE
```

**Expected Output**:
```json
{
  "error": "Validation failed",
  "details": {
    "fieldErrors": {
      "icd10Codes": ["all elements must match schema"]
    }
  }
}
```

**Valid ICD-10 Formats**:
- `I10` ✅ (3 chars, valid start)
- `I10.9` ✅ (with decimal)
- `E11.9` ✅
- `F10.20` ✅ (with decimal extension)
- `invalid` ❌ (doesn't start with letter A-Z, V-Z)
- `I` ❌ (too short)
- `I1000` ❌ (invalid format)

---

### Test Case 6: RATE LIMITING TEST 🔒 N/A

**Scenario**: Exceed 30 requests per minute

**Note**: Only visible in production or with Redis configured.

**Expected Response (429)**:
```json
{
  "error": "Too many requests"
}
```

**How to Test**:
1. This requires sending 30+ requests in 60 seconds
2. Development mode uses memory-based limiting
3. Click button rapidly 31+ times within 60 seconds
4. 31st request gets 429 error

**Steps** (advanced):
```bash
# Terminal: Send 31 requests in loop
for i in {1..31}; do
  curl -X POST http://localhost:3000/api/predict \
    -H "Content-Type: application/json" \
    -d '{"payerName":"Medicare","cptCode":"99214","icd10Codes":["I10"],"billedAmount":250,"patientAge":67,"providerNpi":"1234567890","placeOfService":"11","priorAuthObtained":true}'
done
```

---

### Test Case 7: MISSING REQUIRED FIELDS ❌ FAIL

**Scenario**: Empty payer name

**Input Values**:
```
Payer Name:         (empty)  ← INVALID
CPT Code:           99214
ICD-10 Codes:       I10
```

**Expected Output**:
```json
{
  "error": "Validation failed",
  "details": {
    "fieldErrors": {
      "payerName": ["String must contain at least 2 character(s)"]
    }
  }
}
```

**Try These**:
- Empty payer: ❌ Requires minimum 2 chars
- Empty CPT: ❌ Requires 5 digits
- Empty NPI: ❌ Requires 10 digits
- Empty ICD-10: ❌ Requires at least 1 code

---

### Test Case 8: XSS ATTACK PREVENTION 🛡️

**Scenario**: Attempt HTML/JavaScript injection

**Input Values**:
```
Payer Name:    <script>alert('XSS')</script>
CPT Code:      99214
```

**Expected Behavior**:
- Script injection sanitized
- Input cleaned of dangerous HTML
- Stored as plain text
- No alert dialog appears
- Claim analyses normally as "Script..." text

**Advanced Testing**:
```html
<!-- Try these XSS payloads in payer name field -->
<img src=x onerror=alert('xss')>
<svg onload=alert('xss')>
<iframe src="javascript:alert('xss')">
```

**Result**: All sanitized, no execution. No alert boxes appear.

---

### Test Case 9: TYPE SAFETY 🔒

**Scenario**: Browser console shows no TypeScript errors

**Steps**:
1. Open http://localhost:3000
2. Press F12 (Developer Tools)
3. Go to Console tab
4. Verify: No red errors about types
5. Verify: No undefined references
6. Click buttons and fill form
7. Should see: Only info messages, no errors

**Expected Console Output**:
```
✓ No red error messages
✓ No TypeScript errors
✓ Only info/debug messages
✓ Network requests show 200 OK
```

---

### Test Case 10: MOBILE RESPONSIVENESS 📱

**Scenario**: Test on small screens

**Steps**:
1. Open http://localhost:3000
2. Press F12 (Developer Tools)
3. Click Device Toggle (mobile icon)
4. Select: iPhone X (375px)
5. Verify layout reflows:
   - Form above results (stacked)
   - Buttons full width
   - Text readable
   - No horizontal scroll

**Screen Sizes to Test**:
- Mobile: 375px (iPhone)
- Tablet: 768px (iPad)
- Laptop: 1024px+ (Desktop)
- Desktop: 1440px (Large)

**All should look good!**

---

## 🧬 API Endpoint Testing

### Using Fetch API (Browser Console)

```javascript
// Copy and paste in browser console (F12)

// Test Case 1: Low Risk
fetch('/api/predict', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    payerName: 'Medicare',
    cptCode: '99214',
    icd10Codes: ['I10', 'E11.9'],
    billedAmount: 250,
    patientAge: 67,
    providerNpi: '1234567890',
    placeOfService: '11',
    priorAuthObtained: true
  })
})
.then(r => r.json())
.then(d => console.log(d))
.catch(e => console.error('Error:', e))
```

**Expected Console Output**:
```javascript
{
  riskScore: 15,
  confidence: 0.94,
  predictedDenialReasons: Array(1),
  preventionActions: Array(1),
  summary: "Low Risk: Claim appears clean for submission."
}
```

### Using cURL (Command Line)

```bash
curl -X POST http://localhost:3000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "payerName": "Medicare",
    "cptCode": "99214",
    "icd10Codes": ["I10", "E11.9"],
    "billedAmount": 250,
    "patientAge": 67,
    "providerNpi": "1234567890",
    "placeOfService": "11",
    "priorAuthObtained": true
  }'
```

### Using Postman

1. **Method**: POST
2. **URL**: http://localhost:3000/api/predict
3. **Headers**:
   - Key: `Content-Type`
   - Value: `application/json`
4. **Body** (raw JSON):
```json
{
  "payerName": "Medicare",
  "cptCode": "99214",
  "icd10Codes": ["I10", "E11.9"],
  "billedAmount": 250,
  "patientAge": 67,
  "providerNpi": "1234567890",
  "placeOfService": "11",
  "priorAuthObtained": true
}
```

5. **Click Send**
6. **Check Response** (should be 200 OK)

---

## 📊 Performance Testing

### Page Load Time

1. Open DevTools (F12)
2. Go to Network tab
3. Hard refresh (Ctrl+Shift+R)
4. Check:
   - **DOMContentLoaded**: Should be < 1 second
   - **Largest Contentful Paint (LCP)**: < 2.5 seconds
   - **Total page load**: < 3 seconds

### API Response Time

1. Go to Network tab
2. Click "Predict Denial Risk"
3. Watch for request to `/api/predict`
4. Expected: 700-900ms response time
5. This includes AI processing

### Bundle Size

```bash
# Terminal:
npm run build
# Check output size

# Expected:
# Route (/) ........................ ~89.5 kB (First Load JS)
# CSS ............................ ~3-5 kB
```

---

## 🔍 Common Test Scenarios

### Scenario 1: Authorization Denial
**Goal**: Show high risk due to missing prior auth

1. Uncheck "Prior Auth" checkbox ✓
2. Keep all other fields default
3. Click predict
4. Expected score: ~60%
5. Action: "Submit prior auth request immediately"

### Scenario 2: Coding Error
**Goal**: Show multiple diagnosis codes

1. Change ICD-10 to: `I10, E11.9, J45.901, F10.20, M79.3`
2. Click predict
3. Expected: Message about coding complexity
4. Action: "Ensure primary diagnosis matches procedure"

### Scenario 3: High Dollar Claim
**Goal**: Show high-dollar triggers manual review

1. Change amount to: `5000`
2. Keep prior auth checked
3. Click predict
4. Expected: Mention of manual review
5. Action: "Attach medical necessity letter"

### Scenario 4: Medicare Specific
**Goal**: Show payer-specific rules

1. Payer: "Medicare" ✓ (already set)
2. Click predict
3. Expected: Mention of LCD/NCD policy
4. Action: "Cross-reference with Local Coverage Determination"

---

## ✅ Success Criteria Checklist

Test is **PASSED** when:

- [x] Form accepts input without freezing
- [x] Validation works for invalid entries
- [x] API returns 200 on valid requests
- [x] Risk scores appear correctly
- [x] UI updates without page reload
- [x] Error messages are helpful
- [x] Mobile layout works on small screens
- [x] Buttons have hover effects
- [x] Progress bar animates smoothly
- [x] No console errors
- [x] Response time < 1 second
- [x] XSS prevention works
- [x] All form fields validate
- [x] Results display all information

---

## 🐛 Debugging Tips

### Issue: "Cannot POST /api/predict"
**Solution**: Ensure Next.js dev server is running (`npm run dev`)

### Issue: Form stuck on "Analyzing..."
**Solution**: Check Network tab for failed request. Restart server.

### Issue: Wrong risk score
**Solution**: 
- Verify prior auth checkbox state
- Check all input values match test case
- Clear form and try again

### Issue: Validation error for valid input
**Solution**:
- Check ICD-10 format: Must start with letter A-Z
- Check CPT: Must be exactly 5 digits
- Check NPI: Must be exactly 10 digits

### Issue: Styles not loading
**Solution**: 
- Hard refresh: Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (Mac)
- Clear browser cache
- Rebuild: `npm run build`

### Issue: TypeScript errors in console
**Solution**:
- Stop dev server
- Run: `npm run build`
- Check for real errors
- Restart: `npm run dev`

---

## 📋 Test Report Template

Use this when testing:

```
TEST EXECUTION REPORT
====================
Date: ___________
Tester: _________
Version: 1.0.0

Test Case 1: LOW RISK
Status: ☐ PASS ☐ FAIL
Score Expected: 15%, Got: ____
Issue (if any): _______________

Test Case 2: MODERATE RISK
Status: ☐ PASS ☐ FAIL
Score Expected: 60%, Got: ____
Issue (if any): _______________

Test Case 3: HIGH RISK
Status: ☐ PASS ☐ FAIL
Score Expected: 90%, Got: ____
Issue (if any): _______________

[Continue for all test cases...]

Overall: ☐ PASS ☐ FAIL

Notes: _______________________
```

---

## 🎯 Quick Test Script

Run this in browser console to test multiple cases:

```javascript
async function testRCM() {
  console.log('🧪 Starting RCM Tests...')
  
  const tests = [
    {
      name: 'Low Risk',
      data: {payerName: 'Medicare', cptCode: '99214', icd10Codes: ['I10'], billedAmount: 250, patientAge: 67, providerNpi: '1234567890', placeOfService: '11', priorAuthObtained: true},
      expectedScore: 15
    },
    {
      name: 'High Risk',
      data: {payerName: 'Medicare', cptCode: '99214', icd10Codes: ['I10'], billedAmount: 250, patientAge: 67, providerNpi: '1234567890', placeOfService: '11', priorAuthObtained: false},
      expectedScore: 60
    }
  ]
  
  for (const test of tests) {
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(test.data)
      })
      const data = await res.json()
      const pass = data.riskScore === test.expectedScore ? '✅' : '❌'
      console.log(`${pass} ${test.name}: Expected ${test.expectedScore}, Got ${data.riskScore}`)
    } catch(e) {
      console.error(`❌ ${test.name}: ${e.message}`)
    }
  }
}

testRCM()
```

---

**Happy Testing! 🚀**

For any issues, check the error message in the UI or browser console for details.
