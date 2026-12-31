import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Brain, Check, Gift, LockKeyhole, Sparkles, Trophy } from 'lucide-react';
import Header from '@/components/Header';
import PageTransition from '@/components/PageTransition';
import { ALL_COURSE_LESSONS, COURSE_IMAGES, COURSE_UNITS, isLessonUnlocked } from '@/data/aramaicCourse';
import { useCourseProgress } from '@/hooks/useCourseProgress';
import { useAuth } from '@/contexts/AuthContext';

const offsets = [0, -58, 48, -38, 58, 0, -48];

const Course = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { progress, loading, error } = useCourseProgress();
  const completedCount = ALL_COURSE_LESSONS.filter((lesson) => progress[lesson.id]).length;
  const overallPercent = Math.round((completedCount / ALL_COURSE_LESSONS.length) * 100);

  return (
    <PageTransition>
      <div className="min-h-screen glass-backdrop pb-28">
        <Header title="מסלול ארמית" subtitle="קורס שלב־אחר־שלב" />
        <main className="mx-auto max-w-xl px-4">
          <section className="glass mb-8 flex items-center justify-between gap-4 rounded-[1.75rem] p-4">
            <div className="text-right">
              <p className="font-bold text-foreground">רוצים תרגול חופשי?</p>
              <p className="text-sm text-muted-foreground">מבחן המילים הרגיל נשאר זמין כאן</p>
              <p className="mt-2 text-xs font-semibold text-primary">{completedCount} מתוך {ALL_COURSE_LESSONS.length} תחנות הושלמו · {overallPercent}%</p>
            </div>
            <Link
              to="/quiz"
              aria-label="מבחן מילים רנדומלי"
              className="glass-teal glass-press flex h-16 w-16 shrink-0 items-center justify-center rounded-full shadow-elegant"
              title="מבחן מילים רנדומלי"
            >
              <Brain className="h-8 w-8" />
            </Link>
          </section>

          {!user && <p className="mb-5 text-center text-sm text-muted-foreground">אפשר להתנסות בקורס. <Link to="/auth" className="font-bold text-primary underline">התחברו</Link> כדי לשמור התקדמות ורצף יומי.</p>}
          {error && <p role="alert" className="mb-5 text-center text-destructive">לא הצלחנו לטעון את ההתקדמות. נסו לרענן לפני תחילת שיעור.</p>}

          {loading ? (
            <div className="flex justify-center py-20" aria-label="טוען את הקורס">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : (
            COURSE_UNITS.map((unit) => {
              const unitCompleted = unit.lessons.filter((lesson) => progress[lesson.id]).length;
              const unitLocked = !isLessonUnlocked(unit.lessons[0].id, progress);
              return (
                <motion.section
                  key={unit.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: (unit.number - 1) * 0.12 }}
                  className="mb-12"
                >
                  <div className="glass sticky top-3 z-20 mb-4 overflow-hidden rounded-[2rem] p-5">
                    <div className="flex items-center gap-4">
                      <img src={COURSE_IMAGES[unit.image]} alt="" className="h-20 w-20 rounded-2xl object-cover" />
                      <div className="flex-1 text-right">
                        <span className="text-xs font-bold text-primary">יחידה {unit.number}</span>
                        <h2 className="font-display text-2xl font-bold text-foreground">{unit.title}</h2>
                        <p className="text-sm text-muted-foreground">{unit.description}</p>
                      </div>
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${(unitCompleted / unit.lessons.length) * 100}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {unitLocked ? 'סיימו את אתגר היחידה הקודמת כדי לפתוח' : `${unitCompleted} מתוך ${unit.lessons.length} תחנות ביחידה`}
                    </p>
                  </div>

                  <div className="relative py-5">
                    <div className="absolute bottom-8 left-1/2 top-8 w-1 -translate-x-1/2 rounded-full bg-primary/15" />
                    {unit.lessons.map((lesson, index) => {
                      const completed = Boolean(progress[lesson.id]);
                      const unlocked = isLessonUnlocked(lesson.id, progress);
                      const current = unlocked && !completed;
                      const Icon = lesson.kind === 'chest' ? Gift : lesson.kind === 'challenge' ? Trophy : BookOpen;
                      const status = completed ? `הושלם · ${progress[lesson.id].bestScore}%` : current ? 'השיעור הבא' : 'נעול';
                      return (
                        <motion.div
                          key={lesson.id}
                          className="relative z-10 mx-auto mb-9 flex flex-col items-center last:mb-0"
                          style={{ x: offsets[index % offsets.length], width: 'calc(100% - 120px)' }}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => navigate(`/course/lesson/${lesson.id}`)}
                            aria-label={`${lesson.title} — ${status}`}
                            className={`glass-press relative flex h-20 w-20 items-center justify-center rounded-full border-2 shadow-elegant transition-all ${
                              completed
                                ? 'border-primary bg-primary text-primary-foreground'
                                : current
                                  ? 'animate-glass-pulse border-primary/60 bg-card text-primary'
                                  : 'border-border bg-muted/80 text-muted-foreground opacity-70'
                            } ${lesson.kind === 'chest' ? 'rounded-[1.6rem]' : ''}`}
                          >
                            {completed ? <Check className="h-9 w-9" strokeWidth={3} /> : !unlocked ? <LockKeyhole className="h-7 w-7" /> : <Icon className="h-8 w-8" />}
                            {current && <Sparkles className="absolute -left-1 -top-1 h-5 w-5 text-amber-500" />}
                          </button>
                          <div className={`mt-3 max-w-[15rem] rounded-2xl border px-4 py-2 text-center shadow-soft ${current ? 'glass border-primary/30' : 'border-border bg-card/85'}`}>
                            <p className="font-bold text-foreground">{lesson.title}</p>
                            <p className="text-xs text-muted-foreground">{lesson.subtitle}</p>
                            <p className={`mt-1 text-xs font-bold ${completed || current ? 'text-primary' : 'text-muted-foreground'}`}>{status}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.section>
              );
            })
          )}
        </main>
      </div>
    </PageTransition>
  );
};

export default Course;
