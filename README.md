# FireDocs AI - Fire Department Document Generation Platform

FireDocs AI is a specialized SaaS platform that uses artificial intelligence to help fire departments generate professional, NIMS-compliant documents. The platform focuses on four core document types essential for fire department operations.

## 🚀 Features

### Core Document Types

- **Incident Action Plan (IAP) Generator** - NIMS-compliant IAPs for emergency incidents
- **Pre-Incident Plans** - Detailed building and hazard assessments
- **After Action Report (AAR) Assistant** - Post-incident analysis and lessons learned
- **Communication Memo Generator** - Professional departmental communications

### Key Capabilities

- ✅ AI-powered document generation using OpenAI GPT-4
- ✅ NIMS and NFPA compliance built-in
- ✅ PDF export functionality
- ✅ User authentication and authorization
- ✅ Document management (create, read, update, delete)
- ✅ Responsive web design
- ✅ Multi-user support with role-based access
- 🔄 DOCX export (coming soon)
- 🔄 Stripe subscription integration (coming soon)
- 🔄 Custom template builder (coming soon)

## 🛠 Technology Stack

- **Frontend**: Next.js 15 with TypeScript and Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **AI**: OpenAI GPT-4 for document generation
- **Payments**: Stripe for subscription management (planned)
- **Document Generation**: jsPDF for PDFs, docx library for Word documents (planned)
- **Deployment**: Vercel with automated CI/CD

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- Node.js 18+ and npm
- A Supabase account and project
- An OpenAI API account
- A Stripe account (for payments, optional)

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/firedocs-ai.git
cd firedocs-ai
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

Copy the environment template and fill in your credentials:

```bash
cp .env.local .env.local
```

Update `.env.local` with your actual values:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key

# Stripe Configuration (Optional)
STRIPE_SECRET_KEY=your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Database Setup

Set up your Supabase database with the required tables. Run these SQL commands in your Supabase SQL editor:

```sql
-- Create profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  department_name TEXT,
  department_size TEXT,
  role TEXT DEFAULT 'user',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create documents table
CREATE TABLE documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  document_type TEXT NOT NULL,
  title TEXT NOT NULL,
  content JSONB NOT NULL,
  generated_content TEXT,
  pdf_url TEXT,
  docx_url TEXT,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create subscriptions table (for future Stripe integration)
CREATE TABLE subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  status TEXT DEFAULT 'inactive',
  plan_type TEXT DEFAULT 'basic',
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create document_templates table (for future custom templates)
CREATE TABLE document_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_type TEXT NOT NULL,
  template_name TEXT NOT NULL,
  template_structure JSONB NOT NULL,
  ai_prompt_template TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can view own documents" ON documents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own documents" ON documents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own documents" ON documents FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own documents" ON documents FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users can view own subscriptions" ON subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Everyone can view active templates" ON document_templates FOR SELECT USING (is_active = true);

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, department_name, department_size, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'department_name',
    NEW.raw_user_meta_data->>'department_size',
    COALESCE(NEW.raw_user_meta_data->>'role', 'user')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the application.

## 📁 Project Structure

```
firedocs-ai/
├── src/
│   ├── app/                    # Next.js app router
│   │   ├── api/               # API routes
│   │   ├── auth/              # Authentication pages
│   │   ├── dashboard/         # Dashboard page
│   │   ├── documents/         # Document management
│   │   ├── settings/          # User settings
│   │   └── page.tsx           # Landing page
│   ├── components/            # Reusable components
│   │   └── layout/            # Layout components
│   ├── lib/                   # Utility libraries
│   │   ├── ai/                # OpenAI integration
│   │   ├── supabase/          # Supabase client setup
│   │   └── utils/             # Utility functions
│   └── types/                 # TypeScript type definitions
├── public/                    # Static assets
├── middleware.ts              # Next.js middleware
└── package.json              # Dependencies and scripts
```

## 🔧 Configuration

### Supabase Setup

1. Create a new Supabase project
2. Run the database setup SQL commands
3. Configure authentication providers if needed
4. Update your environment variables

### OpenAI Setup

1. Create an OpenAI account
2. Generate an API key
3. Add the key to your environment variables

### Deployment

The application is configured for easy deployment on Vercel:

1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

## 📊 Subscription Plans

### Company Officer - $50/month

- 25 documents per month
- All 5 document types
- PDF downloads only
- Basic document history (6 months)
- Email support (48-hour response)
- Single user account

### Battalion Chief - $100/month

- 50 documents per month
- All features from Company Officer
- DOCX downloads included
- Custom department branding/logos
- Extended document history (2 years)
- Up to 5 user accounts per department
- Document collaboration features

### Command Staff - $200/month

- 100 documents per month
- All features from Battalion Chief
- Custom template builder
- Advanced AI with department-specific learning
- Unlimited document history
- Up to 10 user accounts per department

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- 📧 Email: support@firedocs-ai.com
- 📚 Documentation: [docs.firedocs-ai.com](https://docs.firedocs-ai.com)
- 🐛 Issues: [GitHub Issues](https://github.com/your-username/firedocs-ai/issues)

## 🗺 Roadmap

- [ ] Stripe subscription integration
- [ ] DOCX export functionality
- [ ] Custom template builder
- [ ] Mobile app (React Native)
- [ ] Advanced AI training with department-specific data
- [ ] Integration with fire department RMS systems
- [ ] Multi-language support
- [ ] Advanced reporting and analytics

---

Built with ❤️ for the fire service community.
