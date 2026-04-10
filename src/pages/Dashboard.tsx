import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { DocumentUpload } from '@/components/DocumentUpload';
import { DocumentList } from '@/components/DocumentList';
import { 
  BookOpen, 
  FileText, 
  GraduationCap,
  LogOut, 
  Plus, 
  Sparkles,
  Brain,
  ClipboardList,
  TrendingUp
} from 'lucide-react';

interface Stats {
  totalDocuments: number;
  totalFlashcards: number;
  totalQuizzes: number;
  masteredFlashcards: number;
  averageScore: number;
}

export default function Dashboard() {
  const { user, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const [showUpload, setShowUpload] = useState(false);
  const [stats, setStats] = useState<Stats>({
    totalDocuments: 0,
    totalFlashcards: 0,
    totalQuizzes: 0,
    masteredFlashcards: 0,
    averageScore: 0,
  });
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user, refreshKey]);

  const fetchStats = async () => {
    if (!user) return;

    const [docsResult, flashcardsResult, quizzesResult] = await Promise.all([
      supabase.from('documents').select('id', { count: 'exact' }).eq('user_id', user.id),
      supabase.from('flashcards').select('id, is_mastered', { count: 'exact' }).eq('user_id', user.id),
      supabase.from('quizzes').select('score').eq('user_id', user.id).not('score', 'is', null),
    ]);

    const mastered = flashcardsResult.data?.filter(f => f.is_mastered).length || 0;
    const scores = quizzesResult.data?.map(q => q.score) || [];
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + (b || 0), 0) / scores.length : 0;

    setStats({
      totalDocuments: docsResult.count || 0,
      totalFlashcards: flashcardsResult.count || 0,
      totalQuizzes: quizzesResult.data?.length || 0,
      masteredFlashcards: mastered,
      averageScore: Math.round(avgScore),
    });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleUploadComplete = () => {
    setShowUpload(false);
    setRefreshKey(k => k + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex items-center gap-3">
          <GraduationCap className="w-8 h-8 text-primary" />
          <span className="text-xl font-display">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const statCards = [
    { 
      icon: FileText, 
      label: 'Documents', 
      value: stats.totalDocuments,
      color: 'text-primary',
      bg: 'bg-primary/10'
    },
    { 
      icon: Brain, 
      label: 'Flashcards', 
      value: stats.totalFlashcards,
      subtext: `${stats.masteredFlashcards} mastered`,
      color: 'text-secondary',
      bg: 'bg-secondary/10'
    },
    { 
      icon: ClipboardList, 
      label: 'Quizzes Taken', 
      value: stats.totalQuizzes,
      color: 'text-accent',
      bg: 'bg-accent/10'
    },
    { 
      icon: TrendingUp, 
      label: 'Average Score', 
      value: `${stats.averageScore}%`,
      color: 'text-success',
      bg: 'bg-success/10'
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-display font-bold">StudyMind</span>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground hidden sm:block">
              {user.email}
            </span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold mb-2">
            Welcome back! 👋
          </h1>
          <p className="text-muted-foreground">
            Ready to continue your learning journey?
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat, i) => (
            <Card key={i} className="border-0 shadow-soft hover:shadow-medium transition-shadow">
              <CardContent className="p-4">
                <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center mb-3`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <p className="text-2xl font-display font-bold">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                {stat.subtext && (
                  <p className="text-xs text-muted-foreground mt-1">{stat.subtext}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <Card className="mb-8 border-0 shadow-soft bg-gradient-to-r from-primary/5 to-secondary/5">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-display font-semibold mb-1">
                  Start Learning Something New
                </h2>
                <p className="text-sm text-muted-foreground">
                  Upload a PDF and let AI help you master the content
                </p>
              </div>
              <Button variant="hero" onClick={() => setShowUpload(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Upload Document
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Upload Modal */}
        {showUpload && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-lg border-0 shadow-large animate-scale-in">
              <CardHeader>
                <CardTitle className="font-display">Upload Document</CardTitle>
                <CardDescription>
                  Upload a PDF to start learning with AI assistance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DocumentUpload 
                  onUploadComplete={handleUploadComplete}
                  onCancel={() => setShowUpload(false)}
                />
              </CardContent>
            </Card>
          </div>
        )}

        {/* Documents Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-display font-semibold">Your Documents</h2>
          </div>
          <DocumentList key={refreshKey} onDocumentDeleted={() => setRefreshKey(k => k + 1)} />
        </div>
      </main>
    </div>
  );
}
