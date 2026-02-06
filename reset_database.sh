#!/bin/bash

echo "🗑️  Resetting Database - Deleting All Tasks"
echo "=========================================="
echo ""

BASE_URL="http://localhost:8000"

# Get all tasks
echo "📋 Fetching all tasks..."
TASKS=$(curl -s "$BASE_URL/tasks")
TASK_IDS=$(echo $TASKS | python3 -c "import sys, json; tasks = json.load(sys.stdin); print(' '.join(str(t['id']) for t in tasks))")

if [ -z "$TASK_IDS" ]; then
    echo "✅ Database is already empty!"
    exit 0
fi

TASK_COUNT=$(echo $TASK_IDS | wc -w | tr -d ' ')
echo "Found $TASK_COUNT task(s) to delete"
echo ""

# Delete each task
for TASK_ID in $TASK_IDS; do
    echo "��️  Deleting task #$TASK_ID..."
    curl -s -X DELETE "$BASE_URL/tasks/$TASK_ID" > /dev/null
    if [ $? -eq 0 ]; then
        echo "   ✅ Deleted task #$TASK_ID"
    else
        echo "   ❌ Failed to delete task #$TASK_ID"
    fi
done

echo ""
echo "=========================================="
echo "✅ Database reset complete!"
echo "All tasks have been deleted."
echo ""

# Verify
REMAINING=$(curl -s "$BASE_URL/tasks" | python3 -c "import sys, json; print(len(json.load(sys.stdin)))")
echo "Remaining tasks: $REMAINING"
