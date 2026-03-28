import Link from "next/link";
import Image from "next/image";
import {
  Zap,
  CheckCircle,
  BookOpen,
  Check,
  ArrowRight,
  Shield,
  Clock,
  Users,
  FileText,
  BarChart3,
  Star,
  Flame,
  Wrench,
  Target,
} from "lucide-react";
import PricingSection from "@/components/PricingSection";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section with Dark Background */}
      <div className="relative bg-secondary overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-500/5 to-secondary-500/5"></div>

        {/* Navigation */}
        <nav className="relative bg-transparent  top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-20">
              <div className="flex items-center">
                <div className="flex-shrink-0 flex items-center">
                  <Image
                    src="/images/FireDocs-White.png"
                    alt="FireDocs Logo"
                    width={48}
                    height={48}
                    className="mr-3"
                  />
                  <h1 className="text-2xl uppercase tracking-[0.3rem] text-white font-outfit">
                    <span className="text-primary">Fire</span>Docs
                  </h1>
                </div>
              </div>
              <div className="hidden md:flex items-center space-x-8">
                <a
                  href="#features"
                  className="text-white hover:text-gray-100 text-sm font-medium transition-colors"
                >
                  Features
                </a>
                <a
                  href="#pricing"
                  className="text-white hover:text-gray-100 text-sm font-medium transition-colors"
                >
                  Pricing
                </a>
                <a
                  href="#about"
                  className="text-white hover:text-gray-100 text-sm font-medium transition-colors"
                >
                  About
                </a>
                <Link
                  href="/login"
                  className="text-white hover:text-gray-100 px-3 py-2 text-sm font-medium transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="bg-primary hover:bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Content */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="pt-20 pb-16 md:pt-28 md:pb-20 lg:pt-32 lg:pb-28">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left Side - Text Content */}
              <div className="text-left">
                <div className="mb-8">
                  <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-primary text-white ">
                    <Shield className="w-4 h-4 mr-2 text-white" />
                    AI-Powered Fire Document Suite
                  </span>
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 font-outfit leading-tight">
                  <span className="font-light">Create</span> SOPs, IAPs, AARs{" "}
                  <span className="font-light">& more in</span>
                  <br />
                  <span className="text-primary">Minutes—Not Hours</span>
                </h1>
                <p className="text-xl text-gray-100 mb-8 leading-relaxed">
                  FireDocs turns your bullet points into fully-formatted,
                  professional documents, so you spend less time writing and
                  more time leading.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 mb-12">
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-white bg-primary hover:bg-primary-600 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    Start Free Trial
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Link>
                  <Link
                    href="#demo"
                    className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-secondary bg-white hover:bg-gray-50 rounded-xl border border-gray-200 transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    Watch 90-Second Demo
                  </Link>
                </div>

                {/* Trust Indicators */}
                <div className="flex flex-col sm:flex-row items-start gap-6 text-sm text-white/70">
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                    120k+ documents generated
                  </div>
                  <div className="flex items-center">
                    <Users className="w-5 h-5 text-blue-500 mr-2" />
                    Used by departments in 20+ states
                  </div>
                  <div className="flex items-center">
                    <Shield className="w-5 h-5 text-primary-500 mr-2" />
                    First draft in under 15 seconds
                  </div>
                </div>
              </div>

              {/* Right Side - Hero Image */}
              <div className="relative lg:block hidden">
                <div className="relative">
                  {/* Mock Document/Dashboard Image */}
                  <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 transform rotate-3 shadow-2xl">
                    <div className="bg-white rounded-xl p-6 shadow-lg">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center">
                          <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                          <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        </div>
                        <div className="text-sm text-gray-500">
                          FireDocs Dashboard
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                        <div className="h-4 bg-primary-200 rounded w-full"></div>
                        <div className="h-8 bg-gray-100 rounded flex items-center px-3">
                          <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                          <div className="text-xs text-gray-600">
                            Document Generated
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Floating Elements */}
                  <div className="absolute -top-4 -right-4 w-16 h-16 bg-primary/20 rounded-full animate-pulse"></div>
                  <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-white/10 rounded-full animate-pulse delay-1000"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-secondary-900 mb-2">
                120k+
              </div>
              <div className="text-secondary-600">Documents Created</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-secondary-900 mb-2">
                3×
              </div>
              <div className="text-secondary-600">
                Faster Than Manual Drafting
              </div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-secondary-900 mb-2">
                50%
              </div>
              <div className="text-secondary-600">Fewer Formatting Errors</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-secondary-900 mb-2">
                15s
              </div>
              <div className="text-secondary-600">Average Draft Time</div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div id="features" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-4 font-outfit">
              Essential Documents for <br />
              Fire Service Operations
            </h2>
            <p className="text-xl text-secondary-600 max-w-3xl mx-auto">
              Generate the documents your department needs most, with AI that
              understands fire service operations and NIMS standards.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mb-6">
                <FileText className="w-6 h-6 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-secondary-900 mb-3">
                Incident Action Plans
              </h3>
              <p className="text-secondary-600 mb-4">
                Generate clear objectives, resource lists and safety notes
                before the first unit arrives.
              </p>
              <div className="text-sm text-primary-600 font-medium">
                NIMS Compliant →
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-6">
                <Shield className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-secondary-900 mb-3">
                Pre-Incident Plans
              </h3>
              <p className="text-secondary-600 mb-4">
                Capture hazards, hydrants and tactical details so every crew
                rolls in with the same intel.
              </p>
              <div className="text-sm text-blue-600 font-medium">
                Risk Assessment →
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-6">
                <BarChart3 className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-secondary-900 mb-3">
                After Action Reports
              </h3>
              <p className="text-secondary-600 mb-4">
                Turn run sheets into concise summaries that drive training and
                improvement.
              </p>
              <div className="text-sm text-green-600 font-medium">
                Continuous Improvement →
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Document Showcase */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-4 font-outfit">
              See FireDocs in Action
            </h2>
            <p className="text-xl text-secondary-600 max-w-3xl mx-auto">
              Watch an SOP draft itself line-by-line, track progress in real
              time, then export a polished PDF or Word file with one click.
            </p>
          </div>

          {/* Mock Document Preview */}
          <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-3xl p-8 mb-16">
            <div className="bg-white rounded-2xl shadow-xl p-6 max-w-4xl mx-auto">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
                <div className="text-sm text-secondary-500">
                  Incident Action Plan - Draft
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-semibold text-secondary-900">
                      Incident Information
                    </div>
                    <div className="text-sm text-secondary-600">
                      Multi-unit structure fire - 123 Main St
                    </div>
                  </div>
                  <div className="text-green-600 text-sm">✓ Generated</div>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-semibold text-secondary-900">
                      Tactical Assignments
                    </div>
                    <div className="text-sm text-secondary-600">
                      Engine 1: Primary attack, Engine 2: Water supply
                    </div>
                  </div>
                  <div className="text-green-600 text-sm">✓ Generated</div>
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-semibold text-secondary-900">
                      Safety Considerations
                    </div>
                    <div className="text-sm text-secondary-600">
                      Structural concerns, electrical hazards identified
                    </div>
                  </div>
                  <div className="text-green-600 text-sm">✓ Generated</div>
                </div>
              </div>

              <div className="mt-6 flex justify-between items-center">
                <div className="text-sm text-secondary-500">
                  Generated in 12 seconds
                </div>
                <button className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium">
                  Export PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <div className="py-20 bg-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 font-outfit">
              What Departments Are Saying
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm">
              <div className="flex items-center mb-4">
                <div className="flex text-yellow-400">
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                </div>
              </div>
              <p className="text-secondary-700 mb-6">
                "We cut SOP turnaround from two weeks to two days."
              </p>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                  <span className="text-primary-600 font-semibold text-sm">
                    JD
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-secondary-900">
                    Chief Lisa Reyes
                  </div>
                  <div className="text-secondary-600 text-sm">Valley FD</div>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm">
              <div className="flex items-center mb-4">
                <div className="flex text-yellow-400">
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                </div>
              </div>
              <p className="text-secondary-700 mb-6">
                "The AI suggestions read like they were written by a senior
                captain."
              </p>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                  <span className="text-blue-600 font-semibold text-sm">
                    SM
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-secondary-900">
                    Captain Mark Dalton
                  </div>
                  <div className="text-secondary-600 text-sm">
                    River City Fire
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm">
              <div className="flex items-center mb-4">
                <div className="flex text-yellow-400">
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                </div>
              </div>
              <p className="text-secondary-700 mb-6">
                "Our pre-plans finally look consistent across all three
                stations."
              </p>
              <div className="flex items-center">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-3">
                  <span className="text-green-600 font-semibold text-sm">
                    RT
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-secondary-900">
                    Training Officer Jamie Nguyen
                  </div>
                  <div className="text-secondary-600 text-sm">
                    Metro Fire District
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 bg-gradient-to-br from-primary-50 to-secondary-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-6 font-outfit">
            Try FireDocs Free for 14 Days
          </h2>
          <p className="text-xl text-secondary-600 mb-8 max-w-2xl mx-auto">
            No credit card. No commitment. Just faster paperwork.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/register"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-white bg-primary hover:bg-primary-600 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Start Free Trial
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
            <Link
              href="#contact"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-secondary bg-white hover:bg-gray-50 rounded-xl border border-gray-200 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <PricingSection />

      {/* More Features */}
      <div className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-4 font-outfit">
              Advanced Features for <br />
              Modern Fire Departments
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-gradient-to-br from-primary to-primary-600 rounded-2xl p-6 text-white relative overflow-hidden">
              <div className="absolute top-4 right-4 opacity-20">
                <Target className="w-16 h-16" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Smart Prompts</h3>
              <p className="text-sm opacity-90">
                Built-in guidance covers every critical detail from objectives
                to resource assignments.
              </p>
            </div>

            <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 text-white relative overflow-hidden">
              <div className="absolute top-4 right-4 opacity-20">
                <Clock className="w-16 h-16" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Version Control</h3>
              <p className="text-sm opacity-90">
                Every edit is tracked so you can roll back or compare drafts any
                time.
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl p-6 text-white relative overflow-hidden">
              <div className="absolute top-4 right-4 opacity-20">
                <Shield className="w-16 h-16" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Role-Based Access</h3>
              <p className="text-sm opacity-90">
                Assign authors, reviewers and viewers to keep documents
                organized.
              </p>
            </div>

            <div className="bg-gradient-to-br from-secondary to-secondary-800 rounded-2xl p-6 text-white relative overflow-hidden">
              <div className="absolute top-4 right-4 opacity-20">
                <BarChart3 className="w-16 h-16" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Instant Exports</h3>
              <p className="text-sm opacity-90">
                Download polished PDFs or Word files ready for sharing.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="py-20 bg-gradient-to-r from-primary to-secondary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 font-outfit">
            Raise the Bar for Your Department's Documentation
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            Join the crews replacing clunky templates with smart, AI-assisted
            drafts.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/register"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-primary bg-white hover:bg-gray-50 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Start Free Trial
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
            <Link
              href="#demo"
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-white border-2 border-white/30 hover:border-white/50 rounded-xl transition-all duration-200"
            >
              Watch Demo
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Features */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-secondary-900 mb-4 font-outfit">
              Everything You Need for <br />
              Professional Fire Documents
            </h2>
            <p className="text-xl text-secondary-600 max-w-3xl mx-auto">
              Complete fire department documentation solution, powered by AI
              that understands the fire service.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="space-y-8">
                <div className="flex items-start">
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mr-4 flex-shrink-0">
                    <Wrench className="w-6 h-6 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-secondary-900 mb-2">
                      Custom Department Setup
                    </h3>
                    <p className="text-secondary-600">
                      Add station details, logos and roles once—FireDocs re-uses
                      them across every document.
                    </p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mr-4 flex-shrink-0">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-secondary-900 mb-2">
                      Multi-User Access
                    </h3>
                    <p className="text-secondary-600">
                      Invite chiefs, captains or administrative staff to draft
                      and review based on plan level.
                    </p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mr-4 flex-shrink-0">
                    <Shield className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-secondary-900 mb-2">
                      Secure Cloud Hosting
                    </h3>
                    <p className="text-secondary-600">
                      Documents are stored on encrypted servers with daily
                      backups.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-3xl p-8">
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-secondary-900">
                    Activity Dashboard
                  </h4>
                  <div className="text-sm text-green-600 font-medium">
                    +23% This Month
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-secondary-600">
                      IAPs Generated
                    </span>
                    <span className="font-semibold">142</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-secondary-600">
                      Pre-Plans Created
                    </span>
                    <span className="font-semibold">89</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-secondary-600">
                      AARs Completed
                    </span>
                    <span className="font-semibold">67</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-secondary-600">
                      Avg. Time Saved
                    </span>
                    <span className="font-semibold text-green-600">
                      2.3 hrs
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-secondary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center mb-4">
                <Image
                  src="/images/FireDocs-White.png"
                  alt="FireDocs Logo"
                  width={32}
                  height={32}
                  className="mr-3"
                />
                <h1 className="text-xl uppercase tracking-[0.3rem] font-outfit">
                  <span className="text-primary">Fire</span>Docs
                </h1>
              </div>
              <p className="text-secondary-300 mb-6 max-w-md">
                Paperwork made easy for the fire service.
              </p>
              <div className="flex space-x-4">
                <div className="w-10 h-10 bg-secondary-800 rounded-lg flex items-center justify-center cursor-pointer hover:bg-secondary-700 transition-colors">
                  <span className="text-sm">📧</span>
                </div>
                <div className="w-10 h-10 bg-secondary-800 rounded-lg flex items-center justify-center cursor-pointer hover:bg-secondary-700 transition-colors">
                  <span className="text-sm">📱</span>
                </div>
                <div className="w-10 h-10 bg-secondary-800 rounded-lg flex items-center justify-center cursor-pointer hover:bg-secondary-700 transition-colors">
                  <span className="text-sm">🐨</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-secondary-300">
                <li>
                  <a
                    href="#features"
                    className="hover:text-white transition-colors"
                  >
                    Features
                  </a>
                </li>
                <li>
                  <a
                    href="#pricing"
                    className="hover:text-white transition-colors"
                  >
                    Pricing
                  </a>
                </li>
                <li>
                  <a
                    href="#about"
                    className="hover:text-white transition-colors"
                  >
                    About
                  </a>
                </li>
                <li>
                  <a
                    href="#demo"
                    className="hover:text-white transition-colors"
                  >
                    Demo
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-secondary-300">
                <li>
                  <Link
                    href="/contact"
                    className="hover:text-white transition-colors"
                  >
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    href="/help"
                    className="hover:text-white transition-colors"
                  >
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="hover:text-white transition-colors"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="hover:text-white transition-colors"
                  >
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-secondary-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-secondary-400 text-sm">
              © 2025 FireDocs. All rights reserved.
            </p>
            <div className="flex items-center space-x-4 mt-4 md:mt-0">
              <span className="text-secondary-500 text-sm">
                Find on more...
              </span>
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <div className="w-2 h-2 bg-pink-500 rounded-full"></div>
                <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
