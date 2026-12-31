import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Check, CheckCircle, ChevronLeft, Flame, LockKeyhole, RotateCcw, Trophy, X, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import StreakCelebration from '@/components/StreakCelebration';
import {
  COURSE_IMAGES,
  CourseAnswer,
  CourseLesson as CourseLessonType,
  getCourseLesson,
  getLessonMistakes,
  getNextLesson,
  isLessonUnlocked,
} from '@/data/aramaicCourse';
import { useCourseProgress } from '@/hooks/useCourseProgress';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useAchievements } from '@/hooks/useAchievements';
import { useDailyQuests } from '@/hooks/useDailyQuests';
import { haptic } from '@/lib/haptics';
import { sfxCorrect, sfxIncorrect } from '@/lib/audio';

const ilDate = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });

const LessonSummary = ({
  lesson,
  answers,
  score,
  canCelebrate,
  onCelebrate,
  nextLessonId,
}: {
  lesson: CourseLessonType;
  answers: CourseAnswer[];
  score: number;
  canCelebrate: boolean;
  onCelebrate: () => void;
  nextLessonId?: string;
}) => {
  const mistakes = getLessonMistakes(answers);
  const correctCount = answers.filter((answer) => answer.correct).length;
  const nextPath = nextLessonId ? `/course/lesson/${nextLessonId}` : '/course';
  const message = score >= 90 ? 'מצוין! שליטה מלאה!' : score >= 70 ? 'יפה מאוד! כמעט שם!' : score >= 50 ? 'טוב! עוד חזרה קצרה וזה יתקבע' : 'התחלה טובה — הטעויות מחכות לכם למטה';
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="min-h-screen glass-backdrop pb-28">
      <Header title="סיכום שיעור" subtitle={lesson.title} />
      <div className="mx-auto max-w-lg px-5">
        <div className="flex flex-col items-center py-3">
          <div className="glass relative mb-5 h-44 w-44 rounded-full p-0 animate-glass-in">
            <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 192 192">
              <circle cx="96" cy="96" r={radius} stroke="currentColor" strokeWidth="12" fill="none" className="text-muted" />
              <motion.circle
                cx="96" cy="96" r={radius} stroke="currentColor" strokeWidth="12" fill="none" strokeLinecap="round"
                className="text-primary" strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: circumference - (score / 100) * circumference }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold text-foreground">{correctCount}</span>
              <span className="text-muted-foreground">מתוך {answers.length}</span>
            </div>
          </div>
          <span className="mb-2 text-4xl">{score >= 90 ? '🏆' : score >= 70 ? '🌟' : '📚'}</span>
          <h2 className="text-center text-xl font-bold text-foreground">{message}</h2>
          <p className="mt-1 text-muted-foreground">{score}% תשובות נכונות</p>
          <div className="mt-3 flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-bold text-primary">
            <CheckCircle className="h-4 w-4" /> השיעור סומן כהושלם במסלול
          </div>
        </div>

        <section className="mb-6">
          <h3 className="mb-3 text-sm font-bold text-foreground">פירוט התשובות</h3>
          <div className="glass max-h-56 overflow-y-auto rounded-2xl">
            {answers.map((answer, index) => (
              <div key={answer.stepId} className={`flex items-center gap-3 border-b border-border p-3 last:border-b-0 ${answer.correct ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${answer.correct ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-600'}`}>
                  {answer.correct ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
                </span>
                <div className="flex-1 text-right">
                  <p className="text-sm font-medium text-foreground">{answer.prompt} {index + 1}</p>
                  <p className="text-xs text-muted-foreground">{answer.correctAnswer}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-7">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground"><RotateCcw className="h-4 w-4 text-primary" /> טעויות ללימוד חוזר</h3>
          {mistakes.length === 0 ? (
            <div className="glass rounded-2xl p-5 text-center text-primary">אין טעויות — כל הכבוד! 🎉</div>
          ) : (
            <div className="space-y-3">
              {mistakes.map((mistake) => (
                <div key={mistake.stepId} className="glass rounded-2xl border-red-400/30 p-4 text-right">
                  <p className="font-bold text-foreground">{mistake.prompt}</p>
                  <p className="mt-1 text-sm text-red-600 dark:text-red-300">התשובה שלכם: {mistake.selectedAnswer}</p>
                  <p className="text-sm font-bold text-green-700 dark:text-green-300">התשובה הנכונה: {mistake.correctAnswer}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mistake.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-3">
          {canCelebrate ? (
            <Button onClick={onCelebrate} className="glass-teal glass-press h-14 w-full rounded-full text-lg">
              <Flame className="ml-2 h-5 w-5" /> המשך
            </Button>
          ) : (
            <Link to={nextPath} className="block">
              <Button className="glass-teal glass-press h-14 w-full rounded-full text-lg">
                <ChevronLeft className="ml-2 h-5 w-5" /> {nextLessonId ? 'לשיעור הבא' : 'חזרה למסלול'}
              </Button>
            </Link>
          )}
          <Link to="/course" className="block">
            <Button variant="outline" className="glass glass-press h-12 w-full rounded-full">חזרה למסלול הקורס</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

const CourseLesson = () => {
  const { lessonId } = useParams();
  const lesson = getCourseLesson(lessonId);
  const { user } = useAuth();
  const { profile, updateQuizStreak, awardScoreRewards } = useProfile();
  const { addWeeklyPoints } = useLeaderboard();
  const { checkAndUnlockAchievements } = useAchievements();
  const { updateQuestProgress } = useDailyQuests();
  const { progress, loading, completeLesson } = useCourseProgress();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<CourseAnswer[]>([]);
  const [feedback, setFeedback] = useState<CourseAnswer | null>(null);
  const [buildSelection, setBuildSelection] = useState<number[]>([]);
  const [summary, setSummary] = useState(false);
  const [score, setScore] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [pendingStreak, setPendingStreak] = useState(false);
  const [previousStreak, setPreviousStreak] = useState(0);
  const finished = useRef(false);

  if (!lesson) {
    return (
      <div className="flex min-h-screen glass-backdrop flex-col items-center justify-center p-6 text-center">
        <BookOpen className="mb-4 h-12 w-12 text-primary" />
        <h1 className="text-2xl font-bold">השיעור לא נמצא</h1>
        <Link to="/course" className="mt-4 text-primary underline">חזרה למסלול</Link>
      </div>
    );
  }

  if (loading) {
    return <div className="flex min-h-screen glass-backdrop items-center justify-center"><div className="h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  if (!isLessonUnlocked(lesson.id, progress)) {
    return (
      <div className="flex min-h-screen glass-backdrop flex-col items-center justify-center p-6 text-center">
        <LockKeyhole className="mb-4 h-12 w-12 text-muted-foreground" />
        <h1 className="text-2xl font-bold">השיעור עדיין נעול</h1>
        <p className="mt-2 text-muted-foreground">סיימו קודם את התחנה הקודמת במסלול.</p>
        <Link to="/course" className="mt-5"><Button className="rounded-full">חזרה למסלול</Button></Link>
      </div>
    );
  }

  const step = lesson.steps[stepIndex];
  const nextLesson = getNextLesson(lesson.id);

  const recordAnswer = (selectedAnswer: string, correctAnswer: string, explanation: string) => {
    if (feedback || step.type === 'learn') return;
    const correct = selectedAnswer === correctAnswer;
    const answer: CourseAnswer = {
      stepId: step.id,
      prompt: step.type === 'choice' ? `${step.prompt} ${step.word}` : step.type === 'swipe' ? `${step.word} = ${step.proposedAnswer}?` : step.prompt,
      selectedAnswer,
      correctAnswer,
      explanation,
      correct,
    };
    setAnswers((previous) => [...previous, answer]);
    setFeedback(answer);
    haptic(correct ? 15 : [35, 45, 35]);
    if (correct) sfxCorrect(); else sfxIncorrect();
  };

  const finishLesson = async () => {
    if (finished.current) return;
    finished.current = true;
    setFinishing(true);
    const finalScore = answers.length ? Math.round((answers.filter((answer) => answer.correct).length / answers.length) * 100) : 100;
    setScore(finalScore);
    try {
      await completeLesson({ lessonId: lesson.id, score: finalScore });
      if (user) {
        await awardScoreRewards(finalScore);
        await addWeeklyPoints(finalScore);
        await updateQuestProgress('earn_points', finalScore);
        const doneToday = profile?.last_quiz_date && ilDate(new Date(profile.last_quiz_date)) === ilDate(new Date());
        const previous = profile?.streak ?? 0;
        setPreviousStreak(previous);
        sessionStorage.setItem('lishna:prevStreak', String(previous));
        if (doneToday) {
          sessionStorage.removeItem('lishna:streakPending');
          setPendingStreak(false);
        } else {
          sessionStorage.setItem('lishna:streakPending', '1');
          setPendingStreak(true);
        }
        await updateQuizStreak();
        await checkAndUnlockAchievements();
      }
      setSummary(true);
    } catch (error) {
      console.error('Course completion failed:', error);
      finished.current = false;
      toast.error('לא הצלחנו לשמור את השיעור. נסו שוב.');
    } finally {
      setFinishing(false);
    }
  };

  const moveNext = () => {
    if (stepIndex === lesson.steps.length - 1) {
      void finishLesson();
      return;
    }
    setFeedback(null);
    setBuildSelection([]);
    setStepIndex((current) => current + 1);
  };

  const openCelebration = () => {
    sessionStorage.removeItem('lishna:streakPending');
    setCelebrate(true);
  };

  if (summary) {
    return (
      <>
        <LessonSummary
          lesson={lesson}
          answers={answers}
          score={score}
          canCelebrate={Boolean(user && profile && pendingStreak)}
          onCelebrate={openCelebration}
          nextLessonId={nextLesson?.id}
        />
        <StreakCelebration
          open={celebrate}
          streak={profile?.streak ?? 0}
          previous={previousStreak}
          primaryTo={nextLesson ? `/course/lesson/${nextLesson.id}` : '/course'}
          primaryLabel={nextLesson ? 'לשיעור הבא' : 'חזרה למסלול'}
          hideSecondary
        />
      </>
    );
  }

  if (!step) return null;
  const progressPercent = ((stepIndex + (feedback ? 1 : 0)) / lesson.steps.length) * 100;

  return (
    <div className="min-h-screen glass-backdrop pb-28">
      <Header title={lesson.title} subtitle={lesson.subtitle} />
      <main className="mx-auto max-w-lg px-5">
        <div className="mb-5 flex items-center justify-between text-sm">
          <Link to="/course" className="font-medium text-primary">חזרה למסלול</Link>
          <span className="text-muted-foreground">שלב {stepIndex + 1} מתוך {lesson.steps.length}</span>
        </div>
        <div className="mb-7 h-2 overflow-hidden rounded-full bg-muted">
          <motion.div className="h-full rounded-full bg-primary" animate={{ width: `${progressPercent}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </div>

        <AnimatePresence mode="wait">
          <motion.section key={step.id} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 18 }}>
            {step.type === 'learn' && (
              <div className="glass overflow-hidden rounded-[2rem] text-center">
                {step.image && <img src={COURSE_IMAGES[step.image]} alt="איור של מגילה" className="mx-auto h-52 w-full object-contain" />}
                <div className="p-6">
                  <span className="text-sm font-bold text-primary">מילה חדשה</span>
                  <h2 className="mt-2 font-display text-5xl font-bold text-foreground">{step.word.aramaic}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{step.word.pronunciation}</p>
                  <p className="mt-4 text-2xl font-bold text-primary">{step.word.hebrew}</p>
                  <p className="mt-4 leading-relaxed text-muted-foreground">{step.word.explanation}</p>
                  <div className="mt-5 rounded-2xl bg-primary/10 p-4 font-display text-lg text-foreground">{step.word.example}</div>
                </div>
              </div>
            )}

            {step.type === 'choice' && (
              <>
                <div className="glass mb-6 rounded-[2rem] p-6 text-center">
                  <p className="text-sm text-muted-foreground">{step.prompt}</p>
                  <p className="mt-2 font-display text-5xl font-bold text-foreground">{step.word}</p>
                </div>
                <div className="space-y-3">
                  {step.options.map((option, index) => {
                    const selected = feedback?.selectedAnswer === option;
                    const correct = feedback && option === step.correctAnswer;
                    return (
                      <motion.div key={option} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={Boolean(feedback)}
                          onClick={() => recordAnswer(option, step.correctAnswer, step.explanation)}
                          className={`h-14 w-full justify-start px-5 text-lg ${correct ? 'border-green-500 bg-green-100 text-green-700 ring-2 ring-green-400/50 dark:bg-green-900/30 dark:text-green-300' : selected ? 'border-red-500 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : feedback ? 'opacity-40' : 'active:scale-[0.98]'}`}
                        >
                          <span className="ml-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm">{['א', 'ב', 'ג', 'ד'][index]}</span>
                          <span className="flex-1 text-right">{option}</span>
                          {correct && <CheckCircle className="h-5 w-5" />}
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              </>
            )}

            {step.type === 'swipe' && (
              <>
                <p className="mb-4 text-center text-sm text-muted-foreground">{step.prompt}</p>
                <motion.div
                  drag={feedback ? false : 'x'}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.7}
                  dragSnapToOrigin
                  whileDrag={{ scale: 1.03, rotate: 2 }}
                  onDragEnd={(_, info) => {
                    if (Math.abs(info.offset.x) > 80) recordAnswer(info.offset.x > 0 ? 'מתאים' : 'לא מתאים', step.isMatch ? 'מתאים' : 'לא מתאים', step.explanation);
                  }}
                  className="glass cursor-grab overflow-hidden rounded-[2rem] text-center active:cursor-grabbing"
                >
                  <img src={COURSE_IMAGES[step.image]} alt="איור לכרטיס ההזזה" className="h-52 w-full object-contain" />
                  <div className="p-5">
                    <p className="font-display text-5xl font-bold text-foreground">{step.word}</p>
                    <p className="my-3 text-muted-foreground">האם פירושו</p>
                    <p className="text-2xl font-bold text-primary">{step.proposedAnswer}</p>
                  </div>
                </motion.div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Button variant="outline" disabled={Boolean(feedback)} onClick={() => recordAnswer('לא מתאים', step.isMatch ? 'מתאים' : 'לא מתאים', step.explanation)} className="h-12 rounded-full">לא מתאים</Button>
                  <Button disabled={Boolean(feedback)} onClick={() => recordAnswer('מתאים', step.isMatch ? 'מתאים' : 'לא מתאים', step.explanation)} className="glass-teal h-12 rounded-full">מתאים</Button>
                </div>
              </>
            )}

            {step.type === 'build' && (
              <div className="glass rounded-[2rem] p-5">
                <h2 className="text-center text-xl font-bold text-foreground">{step.prompt}</h2>
                <div className="my-5 flex min-h-20 flex-wrap items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-4">
                  {buildSelection.length === 0 ? <span className="text-muted-foreground">לחצו על המילים לפי הסדר</span> : buildSelection.map((tokenIndex) => (
                    <button key={tokenIndex} type="button" disabled={Boolean(feedback)} onClick={() => setBuildSelection((current) => current.filter((item) => item !== tokenIndex))} className="rounded-full bg-primary px-4 py-2 font-display text-xl text-primary-foreground">{step.tokens[tokenIndex]}</button>
                  ))}
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  {step.tokens.map((token, index) => (
                    <Button key={token} type="button" variant="outline" disabled={Boolean(feedback) || buildSelection.includes(index)} onClick={() => setBuildSelection((current) => [...current, index])} className="h-12 rounded-full px-5 font-display text-xl">{token}</Button>
                  ))}
                </div>
                <Button
                  className="mt-5 h-12 w-full rounded-full"
                  disabled={Boolean(feedback) || buildSelection.length === 0}
                  onClick={() => recordAnswer(buildSelection.map((index) => step.tokens[index]).join(' '), step.correctAnswer, step.explanation)}
                >בדיקת הביטוי</Button>
              </div>
            )}
          </motion.section>
        </AnimatePresence>

        <AnimatePresence>
          {feedback && (
            <motion.div initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="relative mt-5">
              {feedback.correct && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
                  {Array.from({ length: 12 }).map((_, index) => (
                    <motion.span key={index} className="absolute h-2 w-2 rounded-full bg-primary" style={{ left: `${8 + index * 7}%`, top: '50%' }} initial={{ y: 0, opacity: 1 }} animate={{ y: [0, -45, 20], x: [0, index % 2 ? 20 : -20], opacity: [1, 1, 0] }} transition={{ duration: 0.8, delay: index * 0.03 }} />
                  ))}
                </div>
              )}
              <div className={`rounded-2xl border p-4 text-center ${feedback.correct ? 'border-green-400 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' : 'border-red-400 bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'}`}>
                <p className="flex items-center justify-center gap-2 text-lg font-bold">
                  {feedback.correct ? <CheckCircle className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
                  {feedback.correct ? 'נכון מאוד! 🎉' : 'לא נכון — עכשיו לומדים למה'}
                </p>
                {!feedback.correct && <p className="mt-1 text-sm">התשובה הנכונה: <strong>{feedback.correctAnswer}</strong></p>}
                <p className="mt-2 text-sm leading-relaxed">{feedback.explanation}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {(step.type === 'learn' || feedback) && (
          <Button onClick={moveNext} disabled={finishing} className="glass-teal glass-press mt-6 h-14 w-full rounded-full text-lg">
            {finishing ? 'שומר את השיעור…' : step.type === 'learn' ? 'הבנתי, ממשיכים' : stepIndex === lesson.steps.length - 1 ? <><Trophy className="ml-2 h-5 w-5" /> סיום השיעור</> : <>המשך <ChevronLeft className="mr-2 h-5 w-5" /></>}
          </Button>
        )}
      </main>
    </div>
  );
};

export default CourseLesson;
