import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { 
  GraduationCap, 
  BookOpen, 
  Sparkles, 
  Brain, 
  ClipboardList,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';

export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  const features = [
    {
      icon: BookOpen,
      title: 'Upload Any PDF',
      description: 'Upload your study materials, textbooks, or research papers.',
    },
    {
      icon: Sparkles,
      title: 'AI-Powered Chat',
      description: 'Ask questions and get instant, accurate answers from your documents.',
    },
    {
      icon: Brain,
      title: 'Smart Flashcards',
      description: 'Auto-generate flashcards to memorize key concepts efficiently.',
    },
    {
      icon: ClipboardList,
      title: 'Interactive Quizzes',
      description: 'Test your knowledge with AI-created quizzes and track your progress.',
    },
  ];

  const benefits = [
    'Powered by Google Gemini AI',
    'Instant summaries and explanations',
    'Progress tracking dashboard',
    'Works with any PDF document',
  ];

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navigation */}
      <nav className="container mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-display font-bold">StudyMind</span>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/auth')}>
            Sign In
          </Button>
          <Button onClick={() => navigate('/auth')}>
            Get Started
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 lg:py-24">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8 animate-slide-up">
            <Sparkles className="w-4 h-4" />
            AI-Powered Learning Platform
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-6 leading-tight animate-slide-up-delay-1">
            Master Any Subject with{' '}
            <span className="gradient-text">AI-Powered</span> Study Tools
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-slide-up-delay-2">
            Upload your documents, chat with AI, and accelerate your learning with auto-generated summaries, flashcards, and quizzes.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up-delay-3">
            <Button variant="hero" size="xl" onClick={() => navigate('/auth')}>
              Start Learning Free
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button variant="outline" size="xl" onClick={() => navigate('/auth')}>
              See How It Works
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16 lg:py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
            Everything You Need to Study Smarter
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Powerful AI tools designed to help you understand, memorize, and master any material.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="group p-6 rounded-2xl bg-card border border-border hover:border-primary/50 hover:shadow-large transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary group-hover:scale-110 transition-all">
                <feature.icon className="w-6 h-6 text-primary group-hover:text-white" />
              </div>
              <h3 className="text-lg font-display font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="container mx-auto px-4 py-16 lg:py-24">
        <div className="max-w-4xl mx-auto bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 rounded-3xl p-8 lg:p-12">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-3xl font-display font-bold mb-6">
                Why Choose StudyMind?
              </h2>
              <ul className="space-y-4">
                {benefits.map((benefit, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-secondary flex-shrink-0" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl blur-3xl" />
              <div className="relative bg-card rounded-2xl p-6 shadow-large">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium">AI Assistant</p>
                    <p className="text-sm text-muted-foreground">Ready to help</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="bg-muted rounded-lg p-3 text-sm">
                    "What are the main themes in Chapter 3?"
                  </div>
                  <div className="bg-primary/10 rounded-lg p-3 text-sm">
                    "Chapter 3 explores three main themes: the development of..."
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 lg:py-24 text-center">
        <h2 className="text-3xl md:text-4xl font-display font-bold mb-6">
          Ready to Transform Your Learning?
        </h2>
        <p className="text-muted-foreground text-lg mb-10 max-w-xl mx-auto">
          Join thousands of students using AI to study smarter, not harder.
        </p>
        <Button variant="hero" size="xl" onClick={() => navigate('/auth')}>
          Get Started for Free
          <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" />
            <span className="font-display font-semibold">StudyMind</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 StudyMind. Powered by AI.
          </p>
        </div>
      </footer>
    </div>
  );
}
