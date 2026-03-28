# Testing Monthly Document Limits

## How to Test the New System

The new monthly usage tracking system has been implemented to prevent users from bypassing document limits by deleting documents.

### Key Changes:
1. Document limits now track monthly generation count instead of total document count
2. Deleting documents no longer frees up capacity for the current month
3. Dashboard shows "Generated This Month" instead of just "This Month"

### Testing Steps:

1. **First, run the database migration:**
   ```sql
   -- Run the contents of database-migration-monthly-usage.sql in your Supabase database
   ```

2. **Test Scenario 1: Normal Usage**
   - Create a new user (trial plan = 3 documents)
   - Generate 1 document → Should show 1/3 generated this month
   - Generate 2nd document → Should show 2/3 generated this month
   - Generate 3rd document → Should show 3/3 generated this month

3. **Test Scenario 2: Delete and Try to Generate More (This is the fix)**
   - With 3/3 documents generated, delete one document
   - Total documents count goes down, but monthly generated stays at 3
   - Try to generate a new document → Should be blocked with limit reached error
   - Dashboard should still show 3/3 generated this month (usage doesn't decrease)

4. **Test Scenario 3: Monthly Reset**
   - To test monthly reset, you can manually update the monthly_document_usage table:
   ```sql
   UPDATE monthly_document_usage 
   SET month = month - 1 
   WHERE user_id = 'your-user-id';
   ```
   - This simulates the previous month, so current month shows 0/3 usage
   - User should be able to generate new documents

### Expected Behavior:

**Before the fix:** Users could delete documents and generate unlimited new ones
**After the fix:** Users are limited to their monthly generation allowance regardless of deletions

### Database Schema:

The new `monthly_document_usage` table tracks:
- `user_id`: Which user
- `year`, `month`: Which month the usage applies to  
- `documents_created`: Count of documents generated that month
- Unique constraint on (user_id, year, month) prevents duplicates

### API Changes:

- `POST /api/generate-document` now checks monthly limits before generation
- Monthly usage is incremented after successful document generation
- Proper error messages for limit exceeded scenarios

This fix ensures users can't circumvent monthly limits while maintaining good UX for legitimate document management.