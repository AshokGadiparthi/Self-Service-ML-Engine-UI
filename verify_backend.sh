#!/bin/bash

# EDA Tab Backend Verification Script
# Tests all 3 API endpoints used by the EDA tab
# Usage: bash verify_backend.sh <dataset_id>

BACKEND_URL="http://192.168.1.147:8001/api/v1/agent"
DATASET_ID="${1:-8f2b4f94-41e8-43c9-9278-ca86959bcfd4}"

echo "🧪 Testing EDA Tab Backend Integration"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Backend URL: $BACKEND_URL"
echo "Dataset ID: $DATASET_ID"
echo ""

# Test 1: Insights
echo "📡 TEST 1: POST /insights"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
INSIGHTS_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BACKEND_URL/insights" \
  -H "Content-Type: application/json" \
  -d "{
    \"screen\": \"eda\",
    \"dataset_id\": \"$DATASET_ID\",
    \"project_id\": \"test-project\",
    \"user_id\": \"ashok\",
    \"use_llm\": \"never\"
  }")

HTTP_CODE=$(echo "$INSIGHTS_RESPONSE" | tail -n1)
INSIGHTS_DATA=$(echo "$INSIGHTS_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Status: $HTTP_CODE OK"
    echo "$INSIGHTS_DATA" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    print(f'📊 Insights: {d.get(\"counts\", {}).get(\"total\", 0)} total')
    print(f'   - Critical: {d.get(\"counts\", {}).get(\"critical\", 0)}')
    print(f'   - Warning: {d.get(\"counts\", {}).get(\"warning\", 0)}')
    print(f'   - Patterns: {len(d.get(\"patterns\", []))}')
    print(f'📈 Dataset: {d.get(\"context_summary\", {}).get(\"rows\", \"?\")} rows × {d.get(\"context_summary\", {}).get(\"columns\", \"?\")} cols')
    print(f'✨ Quality: {d.get(\"context_summary\", {}).get(\"quality_score\", 0):.1f}/100')
    print(f'🎯 Source: {d.get(\"source\", \"?\")}')
    print(f'⏱️  Time: {sum(d.get(\"timing\", {}).values()):.0f}ms')
    print('')
    if d.get('insights'):
        print('Top 5 Insights:')
        for i, insight in enumerate(d['insights'][:5], 1):
            severity_icon = {'critical': '🔴', 'warning': '⚠️', 'info': '💡', 'tip': '💡', 'success': '✅'}.get(insight.get('severity', 'info'), '💡')
            print(f'  {severity_icon} [{insight.get(\"rule_id\", \"?\")}] {insight.get(\"title\", \"?\")}')
except Exception as e:
    print(f'❌ Error parsing JSON: {e}')
    print(sys.stdin.read())
"
else
    echo "❌ Status: $HTTP_CODE FAILED"
    echo "$INSIGHTS_DATA"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Test 2: Recommendations
echo "📡 TEST 2: POST /recommend"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RECS_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BACKEND_URL/recommend" \
  -H "Content-Type: application/json" \
  -d "{
    \"screen\": \"eda\",
    \"dataset_id\": \"$DATASET_ID\",
    \"project_id\": \"test-project\"
  }")

HTTP_CODE=$(echo "$RECS_RESPONSE" | tail -n1)
RECS_DATA=$(echo "$RECS_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Status: $HTTP_CODE OK"
    echo "$RECS_DATA" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    print(f'🤖 Algorithms: {len(d.get(\"algorithms\", []))}')
    for i, algo in enumerate(d.get('algorithms', []), 1):
        print(f'   #{i} {algo.get(\"algorithm\", \"?\")} ({algo.get(\"tier\", \"?\")})')
    fs = d.get('feature_selection', {})
    print(f'📊 Features: {fs.get(\"total_features\", \"?\")} → {fs.get(\"features_after_dropping\", \"?\")}')
    print(f'⚖️  Scaling: {d.get(\"scaling\", {}).get(\"recommended\", \"?\")}')
    print(f'💉 Imputation: {d.get(\"imputation\", {}).get(\"overall_mechanism\", \"?\")}')
    print(f'⏱️  Time: {sum(d.get(\"timing\", {}).values()):.0f}ms')
except Exception as e:
    print(f'❌ Error parsing JSON: {e}')
    print(sys.stdin.read())
"
else
    echo "❌ Status: $HTTP_CODE FAILED"
    echo "$RECS_DATA"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Test 3: Readiness
echo "📡 TEST 3: GET /readiness"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
READINESS_RESPONSE=$(curl -s -w "\n%{http_code}" "$BACKEND_URL/readiness?dataset_id=$DATASET_ID")

HTTP_CODE=$(echo "$READINESS_RESPONSE" | tail -n1)
READINESS_DATA=$(echo "$READINESS_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Status: $HTTP_CODE OK"
    echo "$READINESS_DATA" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    print(f'📊 Overall Score: {d.get(\"overall_score\", 0):.1f}/100')
    print(f'🎯 Difficulty: {d.get(\"estimated_difficulty\", \"?\")}')
    print(f'📈 Component Scores:')
    print(f'   - Completeness: {d.get(\"completeness_score\", 0):.0f}/100')
    print(f'   - Quality: {d.get(\"quality_score\", 0):.0f}/100')
    print(f'   - Features: {d.get(\"feature_score\", 0):.0f}/100')
    print(f'   - Target: {d.get(\"target_score\", 0):.0f}/100')
    print(f'   - Complexity: {d.get(\"complexity_score\", 0):.0f}/100')
    if d.get('strengths'):
        print(f'✅ Strengths: {len(d[\"strengths\"])}')
        for s in d['strengths'][:3]:
            print(f'   • {s}')
    if d.get('bottlenecks'):
        print(f'⚠️  Bottlenecks: {len(d[\"bottlenecks\"])}')
        for b in d['bottlenecks'][:3]:
            print(f'   • {b}')
except Exception as e:
    print(f'❌ Error parsing JSON: {e}')
    print(sys.stdin.read())
"
else
    echo "❌ Status: $HTTP_CODE FAILED"
    echo "$READINESS_DATA"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Test 4: Ask (Optional)
echo "📡 TEST 4: POST /ask (Optional - with user context)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
ASK_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$BACKEND_URL/ask" \
  -H "Content-Type: application/json" \
  -d "{
    \"screen\": \"eda\",
    \"question\": \"What are the main data quality issues?\",
    \"dataset_id\": \"$DATASET_ID\",
    \"project_id\": \"test-project\",
    \"user_id\": \"ashok\",
    \"use_llm\": \"always\"
  }")

HTTP_CODE=$(echo "$ASK_RESPONSE" | tail -n1)
ASK_DATA=$(echo "$ASK_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Status: $HTTP_CODE OK"
    echo "$ASK_DATA" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    answer = d.get('answer', '')
    print(f'💬 Answer Length: {len(answer)} chars')
    print(f'🎯 Source: {d.get(\"source\", \"?\")}')
    print(f'📊 Confidence: {d.get(\"confidence\", 0)*100:.0f}%')
    print(f'❓ Follow-ups: {len(d.get(\"follow_up_questions\", []))}')
    if d.get('follow_up_questions'):
        for q in d['follow_up_questions'][:3]:
            print(f'   • {q}')
    print(f'⏱️  Time: {sum(d.get(\"timing\", {}).values()):.0f}ms')
except Exception as e:
    print(f'❌ Error parsing JSON: {e}')
    print(sys.stdin.read())
"
else
    echo "❌ Status: $HTTP_CODE FAILED"
    echo "$ASK_DATA"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "✅ Backend Verification Complete!"
echo ""
echo "If all tests show ✅, your backend is ready for the EDA tab."
echo "If any show ❌, check your backend logs and fix the issue."
