import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Target, Settings2, Loader2, Sparkles, CheckCircle2, XCircle, Trophy, Gem, BookOpenCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SHAS, amudimOf, gematria } from '@/data/shas';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { YERUSHALMI } from '@/data/yerushalmi';
import { haptic } from '@/lib/haptics';
import { sfxCorrect, sfxIncorrect } from '@/lib/audio';

type Corpus = 'bavli' | 'yerushalmi';
export type Goal = { corpus: Corpus; seder_id: string; masechet_id: string; pace: string; completed: Record<string, string> };
const PACES: Record<string, { label: string; target: number }> = {
  daf_week: { label: 'דף בשבוע', target: 2 },
  amud_day: { label: 'עמוד ביום', target: 7 },
  daf_day: { label: 'דף ביום', target: 14 },
};
const corpusOf = (c: Corpus) => (c === 'bavli' ? SHAS : YERUSHALMI);
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
export const amudLabel = (key: string) => `דף ${gematria(Number(key.slice(0, -1)))} ${key.endsWith('a') ? "ע\"א" : "ע\"ב"}`;

export const useStudyGoal = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ['study-goal', user?.id];
  const q = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('study_goals').select('corpus, seder_id, masechet_id, pace, completed').eq('user_id', user!.id).maybeSingle();
      if (error) throw error;
      return data as Goal | null;
    },
  });
  const save = useMutation({
    mutationFn: async (g: Goal) => {
      const { error } = await supabase.from('study_goals').upsert({ user_id: user!.id, ...g, updated_at: new Date().toISOString() });
      if (error) throw error;
      return g;
    },
    onSuccess: (g) => qc.setQueryData(key, g),
    onError: () => toast.error('לא הצלחנו לשמור את היעד'),
  });
  const deleteGoal = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sign in required');
      const { data, error } = await supabase.from('study_goals').delete().eq('user_id', user.id).select('user_id');
      if (error) throw error;
      if (!data?.length) throw new Error('Goal was not deleted');
    },
    onSuccess: () => { qc.setQueryData(key, null); toast.success('היעד נמחק. אפשר לקבוע יעד חדש'); },
    onError: () => toast.error('לא הצלחנו למחוק את היעד. נסה שוב'),
  });
  return { goal: q.data, loading: q.isLoading, save, deleteGoal };
};

interface TrackProps {
  current: string;
  onOpen: (g: Goal, dafId: string, amudId: 'a' | 'b') => void;
}

export const StudyTrack = ({ current, onOpen }: TrackProps) => {
  const { goal, loading, save, deleteGoal } = useStudyGoal();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Goal>({ corpus: 'bavli', seder_id: 'zeraim', masechet_id: 'berakhot', pace: 'daf_week', completed: {} });
  const opened = useRef(false);

  const C = corpusOf(goal?.corpus ?? 'bavli');
  const seder = C.find((s) => s.id === goal?.seder_id) ?? C[0];
  const masechet = seder.masechtot.find((m) => m.id === goal?.masechet_id) ?? seder.masechtot[0];
  const amudim = useMemo(() => amudimOf(masechet), [masechet]);
  const done = goal?.completed ?? {};
  const next = amudim.find((k) => !done[k]) ?? amudim[amudim.length - 1];
  const target = PACES[goal?.pace ?? 'daf_week']?.target ?? 2;
  const ws = weekStart();
  const weekDone = amudim.filter((k) => done[k] && Date.parse(done[k]) >= ws).length;
  const totalDone = amudim.filter((k) => done[k]).length;

  const open = (k: string) => goal && onOpen(goal, k.slice(0, -1), k.slice(-1) as 'a' | 'b');
  useEffect(() => { if (goal && next && !opened.current) { opened.current = true; open(next); } }, [goal, next]);

  if (loading) return <div className="glass rounded-3xl p-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;

  if (!goal || editing) {
    const DC = corpusOf(draft.corpus);
    const dSeder = DC.find((s) => s.id === draft.seder_id) ?? DC[0];
    const avail = dSeder.masechtot.filter((m) => m.sefaria);
    return (
      <motion.div initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="glass rounded-3xl p-5">
        <div className="flex items-center gap-3 mb-4">
          <motion.div animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 4 }} className="w-11 h-11 rounded-2xl bg-primary/15 flex items-center justify-center">
            <Target className="w-5 h-5 text-primary" />
          </motion.div>
          <div>
            <p className="font-display font-bold text-foreground">קבע לעצמך יעד לימוד</p>
            <p className="text-xs text-muted-foreground">בחר מסכת וקצב — ונתקדם יחד דף אחרי דף</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Select value={draft.corpus} onValueChange={(v) => { const c = corpusOf(v as Corpus)[0]; setDraft({ ...draft, corpus: v as Corpus, seder_id: c.id, masechet_id: c.masechtot.find((m) => m.sefaria)?.id ?? '' }); }}>
            <SelectTrigger aria-label="תלמוד"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="bavli">תלמוד בבלי</SelectItem><SelectItem value="yerushalmi">תלמוד ירושלמי</SelectItem></SelectContent>
          </Select>
          <Select value={dSeder.id} onValueChange={(v) => { const s = DC.find((x) => x.id === v)!; setDraft({ ...draft, seder_id: v, masechet_id: s.masechtot.find((m) => m.sefaria)?.id ?? '' }); }}>
            <SelectTrigger aria-label="סדר"><SelectValue /></SelectTrigger>
            <SelectContent>{DC.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={draft.masechet_id} onValueChange={(v) => setDraft({ ...draft, masechet_id: v })}>
            <SelectTrigger aria-label="מסכת"><SelectValue placeholder="מסכת" /></SelectTrigger>
            <SelectContent className="max-h-72">{avail.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={draft.pace} onValueChange={(v) => setDraft({ ...draft, pace: v })}>
            <SelectTrigger aria-label="קצב"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(PACES).map(([k, p]) => <SelectItem key={k} value={k}>{p.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex gap-2 mt-4">
          <Button className="rounded-full" disabled={!draft.masechet_id || save.isPending} onClick={() => {
            haptic();
            const same = goal && goal.masechet_id === draft.masechet_id && goal.corpus === draft.corpus;
            save.mutate({ ...draft, completed: same ? goal!.completed : {} }, { onSuccess: () => { opened.current = false; setEditing(false); toast.success('היעד נשמר! בהצלחה בלימוד 📖'); } });
          }}>{save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'שמור יעד'}</Button>
          {goal && <Button variant="outline" className="rounded-full" onClick={() => setEditing(false)}>ביטול</Button>}
        </div>
      </motion.div>
    );
  }

  const pct = Math.min(1, weekDone / target);
  return (
    <motion.div initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="glass rounded-3xl p-5">
      <div className="flex items-center gap-4">
        <div className="relative w-20 h-20 shrink-0">
          <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
            <circle cx="40" cy="40" r="34" className="stroke-primary/15" strokeWidth="8" fill="none" />
            <motion.circle cx="40" cy="40" r="34" className="stroke-primary" strokeWidth="8" fill="none" strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 34} initial={{ strokeDashoffset: 2 * Math.PI * 34 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 34 * (1 - pct) }} transition={{ duration: 1.2, ease: 'easeOut' }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-bold text-foreground leading-none">{weekDone}/{target}</span>
            <span className="text-[10px] text-muted-foreground">השבוע</span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-display font-bold text-lg text-foreground">מסכת {masechet.label}</p>
          <p className="text-xs text-muted-foreground">{PACES[goal.pace]?.label} · הושלמו {totalDone} מתוך {amudim.length} עמודים</p>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-2">
            <motion.div className="h-full bg-primary rounded-full" initial={{ width: 0 }} animate={{ width: `${(totalDone / amudim.length) * 100}%` }} transition={{ duration: 1 }} />
          </div>
          {pct >= 1 && <p className="text-xs font-semibold text-primary mt-1.5">🎉 עמדת ביעד השבועי!</p>}
        </div>
        <button onClick={() => { setDraft(goal); setEditing(true); }} className="w-9 h-9 rounded-full glass flex items-center justify-center shrink-0" aria-label="שינוי יעד">
          <Settings2 className="w-4 h-4 text-muted-foreground" />
        </button>
        <button onClick={() => setConfirmDelete(true)} className="w-9 h-9 rounded-full glass flex items-center justify-center shrink-0 text-destructive" aria-label="מחק יעד">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <div className="flex flex-wrap gap-1 mt-4 max-h-24 overflow-y-auto p-0.5">
        {amudim.map((k, i) => (
          <motion.button key={k} title={amudLabel(k)} onClick={() => { haptic(); open(k); }}
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: Math.min(i, 60) * 0.008 }}
            className={`w-3.5 h-3.5 rounded-[5px] transition-colors ${done[k] ? 'bg-primary' : k === next ? 'bg-amber-400 animate-pulse' : 'bg-muted'} ${k === current ? 'ring-2 ring-offset-1 ring-primary ring-offset-background' : ''}`}
            aria-label={amudLabel(k)} />
        ))}
      </div>
      {next && next !== current && !done[next] && (
        <Button size="sm" variant="outline" className="rounded-full mt-3" onClick={() => open(next)}>
          <BookOpenCheck className="w-4 h-4" /> לעמוד הבא שלי: {amudLabel(next)}
        </Button>
      )}
      <AlertDialog open={confirmDelete} onOpenChange={(v) => { if (!deleteGoal.isPending) setConfirmDelete(v); }}>
        <AlertDialogContent className="glass rounded-3xl max-w-sm" dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">למחוק את יעד הלימוד?</AlertDialogTitle>
            <AlertDialogDescription className="text-right">ההתקדמות שלך ביעד זה תאופס. תוכל לקבוע יעד חדש בכל שלב. שיחות החברותא לא יימחקו.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={deleteGoal.isPending} className="rounded-full">ביטול</AlertDialogCancel>
            <Button variant="destructive" className="rounded-full" disabled={deleteGoal.isPending} onClick={() => deleteGoal.mutate(undefined, { onSuccess: () => { opened.current = false; setEditing(false); setConfirmDelete(false); setDraft({ ...draft, completed: {} }); } })}>
              {deleteGoal.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'כן, מחק יעד'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
};

type AIQ = { question: string; options: string[]; correct: number; explanation?: string };

export const AIPageQuiz = ({ title, lines, onPassed }: { title: string; lines: string[]; onPassed?: () => void }) => {
  const [qs, setQs] = useState<AIQ[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [needPay, setNeedPay] = useState(false);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  useEffect(() => { setQs(null); setI(0); setPicked(null); setScore(0); }, [title]);

  const build = async (pay = false) => {
    haptic(); setBusy(true);
    const { data, error } = await supabase.functions.invoke('gemara-chavruta', { body: { mode: 'quiz', title, text: lines.join('\n'), pay } });
    setBusy(false);
    if (data?.reason === 'limit') { setNeedPay(true); return; }
    if (error || data?.error || !data?.questions) { toast.error(data?.error || 'לא הצלחנו לבנות מבחן'); return; }
    setNeedPay(false); setQs(data.questions); setI(0); setPicked(null); setScore(0);
  };

  if (!qs) {
    return (
      <div className="rounded-3xl glass p-8 text-center">
        <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="w-14 h-14 mx-auto rounded-2xl bg-primary/15 flex items-center justify-center mb-3">
          <Sparkles className="w-7 h-7 text-primary" />
        </motion.div>
        <p className="font-semibold text-foreground">מבחן הבנה על הסוגיה ✨</p>
        <p className="text-xs text-muted-foreground mt-1 mb-4">ה־AI יכתוב שאלות על מהלך הדף. הצלחה מסמנת את העמוד כנלמד במסלול שלך.</p>
        {needPay ? (
          <Button className="rounded-full" disabled={busy} onClick={() => build(true)}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Gem className="w-4 h-4" /> צור מבחן ב־1 יהלום</>}
          </Button>
        ) : (
          <Button className="rounded-full" disabled={busy || !lines.length} onClick={() => build()}>
            {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> כותב שאלות...</> : 'צור מבחן הבנה'}
          </Button>
        )}
      </div>
    );
  }

  if (i >= qs.length) {
    const passed = score / qs.length >= 0.6;
    return (
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass rounded-3xl p-8 text-center">
        <motion.div initial={{ rotate: -30, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
          <Trophy className={`w-14 h-14 mx-auto ${passed ? 'text-amber-400' : 'text-muted-foreground'}`} />
        </motion.div>
        <p className="text-lg font-bold text-foreground mt-3">{score} מתוך {qs.length}</p>
        <p className="text-sm text-muted-foreground mt-1">{passed ? 'כל הכבוד! הבנת את הסוגיה.' : 'כמעט! עוד קריאה וננסה שוב.'}</p>
        <Button variant="outline" className="rounded-full mt-5" onClick={() => { setQs(null); }}>מבחן חדש</Button>
      </motion.div>
    );
  }

  const q = qs[i];
  const choose = (k: number) => {
    if (picked !== null) return;
    haptic(); setPicked(k);
    if (k === q.correct) { setScore((s) => s + 1); sfxCorrect(); } else sfxIncorrect();
  };
  const advance = () => {
    const last = i + 1 >= qs.length;
    if (last && (score / qs.length) >= 0.6) { onPassed?.(); }
    setI(i + 1); setPicked(null);
  };
  return (
    <div>
      <div className="flex justify-between text-xs mb-2"><span className="text-muted-foreground">שאלה {i + 1} מתוך {qs.length}</span><span className="font-bold text-primary">ניקוד: {score}</span></div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-4"><motion.div className="h-full bg-primary" animate={{ width: `${(i / qs.length) * 100}%` }} /></div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
          <p className="font-semibold text-foreground mb-4">{q.question}</p>
          <div className="space-y-2">
            {q.options.map((o, k) => {
              const st = picked === null ? '' : k === q.correct ? 'bg-emerald-500/15 border-emerald-500/50' : picked === k ? 'bg-red-500/15 border-red-500/50' : 'opacity-50';
              return (
                <motion.button key={k} whileTap={{ scale: 0.97 }} onClick={() => choose(k)} disabled={picked !== null}
                  className={`w-full text-right glass rounded-2xl border px-4 py-3 text-sm flex items-center justify-between gap-2 transition-all ${st}`}>
                  {o}
                  {picked !== null && k === q.correct && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                  {picked === k && k !== q.correct && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
                </motion.button>
              );
            })}
          </div>
          {picked !== null && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
              {q.explanation && <p className="text-xs text-muted-foreground glass rounded-2xl p-3 leading-relaxed">{q.explanation}</p>}
              <Button className="rounded-full mt-3 w-full" onClick={advance}>{i + 1 >= qs.length ? 'סיום' : 'הבא'}</Button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
