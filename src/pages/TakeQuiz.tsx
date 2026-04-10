import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { 
  ArrowLeft, 
  Sparkles, 
  Loader2,
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  ClipboardList
} from 'lucide-react';

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface Document {
  id: string;
  title: string;
  content: string | null;
}

export default function TakeQuiz() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [document, setDocument] = useState<Document | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && id) {
      fetchDocument();
    }
  }, [user, id]);

  const fetchDocument = async () => {
    if (!id) return;

    const { data } = await supabase
      .from('documents')
      .select('id, title, content')
      .eq('id', id)
      .single();

    if (!data) {
      navigate('/dashboard');
      return;
    }

    setDocument(data);
    setIsLoading(false);
  };

  const generateQuiz = async () => {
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
            type: 'quiz',
            documentContent: document.content,
            documentTitle: document.title,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to generate quiz');
      }

      const { content } = await response.json();
      
      // Parse JSON from response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error('Invalid response format');
      
      const quizQuestions = JSON.parse(jsonMatch[0]);
      setQuestions(quizQuestions);
      setAnswers(new Array(quizQuestions.length).fill(null));
      setCurrentIndex(0);
      setSelectedAnswer(null);
      setShowResult(false);
      setIsComplete(false);

      // Save quiz to database
      await supabase.from('quizzes').insert({
        user_id: user.id,
        document_id: document.id,
        title: `Quiz: ${document.title}`,
        questions: quizQuestions,
      });

      toast({
        title: 'Quiz generated!',
        description: `Created a ${quizQuestions.length}-question quiz.`,
      });
    } catch (error) {
      console.error('Generation error:', error);
      toast({
        title: 'Generation failed',
        description: 'Could not generate quiz. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnswer = (optionIndex: number) => {
    if (showResult) return;
    setSelectedAnswer(optionIndex);
  };

  const submitAnswer = () => {
    if (selectedAnswer === null) return;

    const newAnswers = [...answers];
    newAnswers[currentIndex] = selectedAnswer;
    setAnswers(newAnswers);
    setShowResult(true);
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setIsComplete(true);
      saveScore();
    }
  };

  const saveScore = async () => {
    if (!user || !document) return;

    const correctCount = answers.reduce((count, answer, index) => {
      return answer === questions[index]?.correctIndex ? count + 1 : count;
    }, 0);

    const score = Math.round((correctCount / questions.length) * 100);

    // Update the most recent quiz with score
    await supabase
      .from('quizzes')
      .update({ 
        score, 
        completed_at: new Date().toISOString() 
      })
      .eq('user_id', user.id)
      .eq('document_id', document.id)
      .is('completed_at', null)
      .order('created_at', { ascending: false })
      .limit(1);
  };

  const restartQuiz = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setAnswers(new Array(questions.length).fill(null));
    setIsComplete(false);
  };

  const currentQuestion = questions[currentIndex];
  const correctCount = answers.reduce((count, answer, index) => {
    return answer === questions[index]?.correctIndex ? count + 1 : count;
  }, 0);
  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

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
            <p className="text-sm text-muted-foreground">Quiz</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        {questions.length === 0 ? (
          <Card className="border-0 shadow-large">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
                <ClipboardList className="w-8 h-8 text-accent" />
              </div>
              <h2 className="text-xl font-display font-semibold mb-2">
                Generate a Quiz
              </h2>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Test your knowledge with an AI-generated quiz based on your document.
              </p>
              <Button variant="hero" onClick={generateQuiz} disabled={isGenerating}>
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Quiz
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ) : isComplete ? (
          <Card className="border-0 shadow-large">
            <CardContent className="p-12 text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${
                score >= 80 ? 'bg-success/10' : score >= 60 ? 'bg-warning/10' : 'bg-destructive/10'
              }`}>
                <Trophy className={`w-10 h-10 ${
                  score >= 80 ? 'text-success' : score >= 60 ? 'text-warning' : 'text-destructive'
                }`} />
              </div>
              <h2 className="text-3xl font-display font-bold mb-2">
                {score}%
              </h2>
              <p className="text-muted-foreground mb-2">
                You got {correctCount} out of {questions.length} questions correct
              </p>
              <p className="text-lg font-medium mb-8">
                {score >= 80 ? 'Excellent work! 🎉' : score >= 60 ? 'Good effort! 👍' : 'Keep practicing! 💪'}
              </p>
              <div className="flex gap-4 justify-center">
                <Button variant="outline" onClick={restartQuiz}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
                <Button onClick={generateQuiz} disabled={isGenerating}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  New Quiz
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Progress */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">
                  Question {currentIndex + 1} of {questions.length}
                </span>
              </div>
              <Progress value={((currentIndex + 1) / questions.length) * 100} className="h-2" />
            </div>

            {/* Question Card */}
            <Card className="border-0 shadow-large mb-6">
              <CardHeader>
                <CardTitle className="text-lg font-display">
                  {currentQuestion?.question}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {currentQuestion?.options.map((option, index) => {
                  const isCorrect = index === currentQuestion.correctIndex;
                  const isSelected = index === selectedAnswer;
                  
                  let bgClass = 'bg-card hover:bg-muted/50';
                  if (showResult) {
                    if (isCorrect) bgClass = 'bg-success/10 border-success';
                    else if (isSelected) bgClass = 'bg-destructive/10 border-destructive';
                  } else if (isSelected) {
                    bgClass = 'bg-primary/10 border-primary';
                  }

                  return (
                    <button
                      key={index}
                      onClick={() => handleAnswer(index)}
                      disabled={showResult}
                      className={`w-full p-4 rounded-lg border text-left transition-all flex items-center gap-3 ${bgClass}`}
                    >
                      <span className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium flex-shrink-0">
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span className="flex-1">{option}</span>
                      {showResult && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                      )}
                      {showResult && isSelected && !isCorrect && (
                        <XCircle className="w-5 h-5 text-destructive flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Explanation */}
            {showResult && currentQuestion?.explanation && (
              <Card className="border-0 shadow-soft mb-6 bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-sm">
                    <span className="font-medium">Explanation: </span>
                    {currentQuestion.explanation}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Action Button */}
            <div className="flex justify-center">
              {!showResult ? (
                <Button 
                  onClick={submitAnswer} 
                  disabled={selectedAnswer === null}
                  size="lg"
                >
                  Submit Answer
                </Button>
              ) : (
                <Button onClick={nextQuestion} size="lg">
                  {currentIndex < questions.length - 1 ? 'Next Question' : 'See Results'}
                </Button>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
