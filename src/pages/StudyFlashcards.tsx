import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { 
  ArrowLeft, 
  RotateCcw, 
  Check, 
  X, 
  Sparkles,
  Brain,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';

interface Flashcard {
  id: string;
  question: string;
  answer: string;
  is_mastered: boolean;
}

interface Document {
  id: string;
  title: string;
  content: string | null;
}

export default function StudyFlashcards() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [document, setDocument] = useState<Document | null>(null);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && id) {
      fetchData();
    }
  }, [user, id]);

  const fetchData = async () => {
    if (!id || !user) return;

    // Fetch document
    const { data: docData } = await supabase
      .from('documents')
      .select('id, title, content')
      .eq('id', id)
      .single();

    if (!docData) {
      navigate('/dashboard');
      return;
    }
    setDocument(docData);

    // Fetch existing flashcards
    const { data: cardsData } = await supabase
      .from('flashcards')
      .select('id, question, answer, is_mastered')
      .eq('document_id', id)
      .eq('user_id', user.id);

    setFlashcards(cardsData || []);
    setIsLoading(false);
  };

  const generateFlashcards = async () => {
    if (!document || !user) return;

    setIsGenerating(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-content`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            type: 'flashcards',
            documentContent: document.content,
            documentTitle: document.title,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to generate flashcards');
      }

      const { content } = await response.json();
      
      // Parse JSON from response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error('Invalid response format');
      
      const cards = JSON.parse(jsonMatch[0]);

      // Save to database
      const { data: savedCards, error } = await supabase
        .from('flashcards')
        .insert(
          cards.map((card: { question: string; answer: string }) => ({
            user_id: user.id,
            document_id: document.id,
            question: card.question,
            answer: card.answer,
          }))
        )
        .select();

      if (error) throw error;

      setFlashcards(savedCards || []);
      setCurrentIndex(0);
      
      toast({
        title: 'Flashcards generated!',
        description: `Created ${savedCards?.length || 0} flashcards for you to study.`,
      });
    } catch (error) {
      console.error('Generation error:', error);
      toast({
        title: 'Generation failed',
        description: 'Could not generate flashcards. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const markMastered = async (mastered: boolean) => {
    const card = flashcards[currentIndex];
    if (!card) return;

    await supabase
      .from('flashcards')
      .update({ is_mastered: mastered, last_reviewed_at: new Date().toISOString() })
      .eq('id', card.id);

    setFlashcards(prev =>
      prev.map((c, i) => (i === currentIndex ? { ...c, is_mastered: mastered } : c))
    );

    // Move to next card
    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
    }
  };

  const currentCard = flashcards[currentIndex];
  const masteredCount = flashcards.filter(c => c.is_mastered).length;
  const progress = flashcards.length > 0 ? (masteredCount / flashcards.length) * 100 : 0;

  if (isLoading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="font-display font-semibold">{document?.title}</h1>
            <p className="text-sm text-muted-foreground">Flashcards</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        {flashcards.length === 0 ? (
          <Card className="border-0 shadow-large">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-secondary/10 flex items-center justify-center mx-auto mb-4">
                <Brain className="w-8 h-8 text-secondary" />
              </div>
              <h2 className="text-xl font-display font-semibold mb-2">
                Generate Flashcards
              </h2>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Let AI create flashcards from your document to help you memorize key concepts.
              </p>
              <Button variant="hero" onClick={generateFlashcards} disabled={isGenerating}>
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Flashcards
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Progress */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">
                  Card {currentIndex + 1} of {flashcards.length}
                </span>
                <span className="text-sm font-medium text-secondary">
                  {masteredCount} mastered
                </span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            {/* Flashcard */}
      {/* Flashcard */}
{/* Flashcard */}
<div
  className="perspective-1000 cursor-pointer mb-6"
  onClick={() => setIsFlipped(!isFlipped)}
>
  <Card className="relative h-64 border-0 shadow-large">
    
    {/* INNER FLIP CONTAINER */}
    <div
      className="absolute inset-0 transition-transform duration-500"
      style={{
        transformStyle: 'preserve-3d',
        transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
      }}
    >
      {/* FRONT SIDE (QUESTION) */}
      <CardContent
        className="absolute inset-0 flex items-center justify-center p-8 text-center"
        style={{
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
      >
        <div>
          <p className="text-sm text-muted-foreground mb-2">Question</p>
          <h2 className="text-xl font-semibold">
            {currentCard?.question}
          </h2>
          <p className="text-xs text-muted-foreground mt-4">
            Click to flip
          </p>
        </div>
      </CardContent>

      {/* BACK SIDE (ANSWER) */}
      <CardContent
        className="absolute inset-0 flex items-center justify-center p-8 text-center bg-secondary/5 rounded-lg"
        style={{
          transform: 'rotateY(180deg)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
      >
        <div>
          <p className="text-sm text-muted-foreground mb-2">Answer</p>
          <h2 className="text-lg font-medium">
            {currentCard?.answer}
          </h2>
          <p className="text-xs text-muted-foreground mt-4">
            Click to flip back
          </p>
        </div>
      </CardContent>

    </div>
  </Card>
</div>



            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  setCurrentIndex(prev => Math.max(0, prev - 1));
                  setIsFlipped(false);
                }}
                disabled={currentIndex === 0}
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>

              <Button
                variant="outline"
                onClick={() => markMastered(false)}
                className="gap-2"
              >
                <X className="w-4 h-4" />
                Still Learning
              </Button>

              <Button
                variant="success"
                onClick={() => markMastered(true)}
                className="gap-2"
              >
                <Check className="w-4 h-4" />
                Got It!
              </Button>

              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  setCurrentIndex(prev => Math.min(flashcards.length - 1, prev + 1));
                  setIsFlipped(false);
                }}
                disabled={currentIndex === flashcards.length - 1}
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>

            {/* Regenerate */}
            <div className="text-center mt-8">
              <Button variant="ghost" onClick={generateFlashcards} disabled={isGenerating}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate More
              </Button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
