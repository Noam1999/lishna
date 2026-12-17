import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Flame, Sparkles, Languages, Trophy } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { haptic } from '@/lib/haptics';
import { sfxCoin } from '@/lib/audio';

const TOUR_KEY = 'lishna:tour-completed:v1';
const TOUR_EVENT = 'lishna:open-tour';
export const openSiteTour = () => window.dispatchEvent(new Event(TOUR_EVENT));
const steps = [
  { title: 'ברוכים הבאים ללישנא', icon: BookOpen, text: 'לומדים ארמית בבלית, מבינים את הגמרא ומתקדמים בקצב שלכם. בסיור קצר נכיר את הכלים שמחכים לכם.', hint: 'אפשר לדלג בכל רגע ולפתוח את המדריך שוב בהגדרות.' },
  { title: 'מילים, מבחנים והרצף שלך', icon: Flame, text: 'תרגלו בכרטיסיות הלמידה ובמבחני המילים. בסיכום תראו מה ידעתם ומה כדאי לחזק. השלמת מבחן מילים רגיל שומרת על הרצף היומי.', hint: 'לחיצה על הלהבה בבית פותחת את לוח הרצף. ליגות ודירוגים מוסיפים אתגר.' },
  { title: 'לימוד חווייתי וחברותא AI', icon: Sparkles, text: 'בחרו תלמוד, סדר, מסכת ועמוד בלימוד החופשי. לחצו על מילים מודגשות לפירוש, ולמדו עם חברותא AI ששומרת שיחות בחשבון שלכם.', hint: 'ב״המסלול שלי״ קובעים יעד שבועי, עוקבים אחרי ההתקדמות ונבחנים על ההבנה בעזרת AI.' },
  { title: 'מתרגם ארמית חכם', icon: Languages, text: 'חפשו מילים במילון, או הזינו משפט לתרגום והסבר דקדוקי ב־AI. היסטוריית פירושי ה־AI נשמרת בחשבון וניתנת לפתיחה מחדש.', hint: 'כלי ה־AI זמינים למשתמשים מחוברים: 3 שימושים חינמיים משותפים, ואחר כך יהלום אחד לשימוש נוסף.' },
  { title: 'לומדים יחד ומתקדמים', icon: Trophy, text: 'צוברים נקודות ומטבעות, מגלים פריטים בחנות ובארון הבגדים, מסובבים את גלגל המזל ומאתגרים חברים בדואל. בביה״ס שלי מצטרפים לכיתות ומבצעים מטלות.', hint: 'חברים, צ׳אט ותיבת דואר מחברים אתכם ללומדים אחרים. בפאס תמצאו יעדים ופרסים נוספים.' },
];

const SiteTourDialog = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const launch = () => { setStep(0); setOpen(true); };
    const autoLaunch = () => {
      if (pathname === '/' && !localStorage.getItem(TOUR_KEY) && sessionStorage.getItem('lishna_beta_popup_dismissed')) launch();
    };
    autoLaunch();
    window.addEventListener(TOUR_EVENT, launch);
    window.addEventListener('lishna:beta-dismissed', autoLaunch);
    return () => { window.removeEventListener(TOUR_EVENT, launch); window.removeEventListener('lishna:beta-dismissed', autoLaunch); };
  }, [pathname]);
  const finish = () => { localStorage.setItem(TOUR_KEY, '1'); setOpen(false); };
  const move = (next: number) => { haptic(); sfxCoin(); setStep(next); };
  const current = steps[step];
  const Icon = current.icon;
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) finish(); }}>
      <DialogContent className="glass !rounded-[2rem] max-w-lg w-[calc(100%-2rem)] overflow-hidden p-6 sm:p-8" dir="rtl">
        <DialogTitle className="sr-only">סיור היכרות בלישנא</DialogTitle>
        <DialogDescription className="sr-only">מדריך קצר לכלי הלימוד והתרגול באתר</DialogDescription>
        <p className="text-xs text-primary font-semibold">מכירים את לישנא · {step + 1} מתוך {steps.length}</p>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.2 }} className="text-center space-y-4 py-3">
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }} className="glass mx-auto rounded-3xl w-20 h-20 flex items-center justify-center bg-primary/10">
              <Icon className="w-10 h-10 text-primary" />
            </motion.div>
            <h2 className="text-2xl font-display font-bold text-foreground">{current.title}</h2>
            <p className="text-sm leading-7 text-foreground">{current.text}</p>
            <p className="glass rounded-2xl p-3 text-xs leading-6 text-muted-foreground">{current.hint}</p>
          </motion.div>
        </AnimatePresence>
        <div className="flex justify-center gap-2" aria-label="התקדמות הסיור">
          {steps.map((s, i) => <span key={s.title} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-7 bg-primary' : 'w-1.5 bg-primary/20'}`} />)}
        </div>
        <div className="flex flex-wrap justify-between items-center gap-2 mt-3">
          <Button variant="ghost" className="rounded-full text-muted-foreground" onClick={finish}>דלג</Button>
          <div className="flex gap-2">
            {step > 0 && <Button variant="outline" className="glass rounded-full" onClick={() => move(step - 1)}>הקודם</Button>}
            <Button className="rounded-full" onClick={() => { if (step < steps.length - 1) move(step + 1); else { haptic(); sfxCoin(); finish(); } }}>{step === steps.length - 1 ? 'בואו נתחיל!' : 'הבא'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
export default SiteTourDialog;