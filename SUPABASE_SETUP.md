# Supabase Database Setup Guide

## Quick Setup Instructions

### 1. Access Supabase SQL Editor

1. Go to your Supabase project dashboard
2. Click on "SQL Editor" in the left sidebar
3. Click "New Query"

### 2. Run the Database Setup

1. Copy the entire contents of `supabase-setup.sql`
2. Paste it into the SQL Editor
3. Click "Run" to execute the script

### 3. Verify Tables Created

After running the script, you should see these tables in your Database > Tables section:

- `profiles` - User profile information
- `documents` - Generated documents
- `subscriptions` - Subscription management (for Stripe)
- `document_templates` - AI prompt templates

### 4. Test the Application

1. Register a new user account
2. Check that a profile is automatically created in the `profiles` table
3. Try creating a document to test the `documents` table

## What the Setup Script Does

### Tables Created:

- **profiles**: Stores user information (name, department, role)
- **documents**: Stores all generated documents with content and metadata
- **subscriptions**: Ready for Stripe integration
- **document_templates**: AI prompt templates for each document type

### Security:

- Enables Row Level Security (RLS) on all tables
- Creates policies so users can only access their own data
- Sets up proper permissions for authenticated users

### Automation:

- Creates a trigger that automatically creates a profile when a user signs up
- Includes sample document templates for all 4 document types
- Sets up proper indexes for performance

### Sample Data:

- Inserts default templates for IAP, Pre-Incident Plans, AAR, and Memos
- Each template includes AI prompts optimized for fire service documents

## Troubleshooting

### If you get permission errors:

1. Make sure you're running the script as the project owner
2. Check that your Supabase project has the necessary permissions

### If tables don't appear:

1. Refresh your browser
2. Check the "Logs" section in Supabase for any errors
3. Verify the script ran completely without errors

### If the trigger doesn't work:

1. Try registering a new user
2. Check the `profiles` table to see if a record was created
3. If not, the trigger may need to be recreated

## Next Steps

After setting up the database:

1. Test user registration and profile creation
2. Try creating and generating documents
3. Verify document management features work
4. Test PDF export functionality

The application should now be fully functional with proper data persistence!
