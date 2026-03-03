'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, User, Bot, ArrowRight, ArrowLeft, Sparkles, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const SKIN_TONES = ['#F5D0B0', '#E8B98A', '#C68642', '#8D5524', '#5C3A1E'];
const HAIR_STYLES = ['short', 'medium', 'long', 'curly', 'buzz'];
const OUTFIT_COLORS = ['#7C5CFC', '#00D4AA', '#FF4C6A', '#FFB020', '#3B82F6', '#EC4899'];

type Step = 1 | 2 | 3 | 4;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);

  // CEO form
  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [age, setAge] = useState(25);
  const [skinTone, setSkinTone] = useState(SKIN_TONES[0]);
  const [hairStyle, setHairStyle] = useState(HAIR_STYLES[0]);
  const [outfitColor, setOutfitColor] = useState(OUTFIT_COLORS[0]);

  // Assistant form
  const [assistantName, setAssistantName] = useState('');
  const [assistantGender, setAssistantGender] = useState<'male' | 'female' | 'other'>('female');
  const [assistantSkinTone, setAssistantSkinTone] = useState(SKIN_TONES[2]);
  const [assistantOutfitColor, setAssistantOutfitColor] = useState(OUTFIT_COLORS[1]);

  // Company
  const [companyName, setCompanyName] = useState('');

  const handleComplete = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Create profile
      const { error: profileError } = await supabase.from('profiles').insert({
        id: user.id,
        display_name: displayName,
        gender,
        age,
        avatar_config: { skinTone, hairStyle, outfitColor },
        company_name: companyName || `${displayName}'s Corp`,
      });

      if (profileError) {
        console.error('Profile error:', profileError);
        return;
      }

      // Create assistant
      await supabase.from('assistants').insert({
        user_id: user.id,
        name: assistantName,
        gender: assistantGender,
        avatar_config: { skinTone: assistantSkinTone, outfitColor: assistantOutfitColor },
      });

      // Create first floor
      const { data: departments } = await supabase
        .from('departments')
        .select('id')
        .eq('user_id', user.id)
        .limit(1);

      if (departments && departments.length > 0) {
        await supabase.from('building').insert({
          user_id: user.id,
          floor_number: 1,
          department_id: departments[0].id,
        });
      }

      router.push('/dashboard');
    } catch (error) {
      console.error('Onboarding error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-deep flex items-center justify-center relative overflow-hidden">
      {/* Ambient background */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-lg mx-4">
        {/* Progress bar */}
        <div className="flex gap-2 mb-8">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className="h-1.5 flex-1 rounded-full overflow-hidden bg-surface"
            >
              <motion.div
                className="h-full rounded-full"
                style={{ background: s <= step ? '#7C5CFC' : 'transparent' }}
                initial={false}
                animate={{ width: s <= step ? '100%' : '0%' }}
                transition={{ duration: 0.4 }}
              />
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1: Welcome */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="glass-card p-8 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.3 }}
                className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-primary/20 mb-6"
              >
                <Building2 className="w-10 h-10 text-primary" />
              </motion.div>
              <h1 className="text-4xl font-bold mb-3">Welcome to LifeCorp</h1>
              <p className="text-text-secondary text-lg mb-2">
                Every empire starts with a single floor.
              </p>
              <p className="text-text-secondary/70 text-sm mb-8">
                Turn your daily tasks into company operations. Grow your building. Build your legacy.
              </p>
              <button
                onClick={() => setStep(2)}
                className="bg-primary hover:bg-primary-light text-white font-semibold py-3 px-8 rounded-xl transition-all flex items-center gap-2 mx-auto"
              >
                Begin <ArrowRight className="w-5 h-5" />
              </button>
            </motion.div>
          )}

          {/* STEP 2: CEO Profile */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="glass-card p-8"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center">
                  <User className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Who is the CEO?</h2>
                  <p className="text-text-secondary text-sm">Create your character</p>
                </div>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Your name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-deep border border-surface-hover rounded-xl py-3 px-4 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-primary transition-colors"
                />

                <div>
                  <label className="text-text-secondary text-sm mb-2 block">Gender</label>
                  <div className="flex gap-2">
                    {(['male', 'female', 'other'] as const).map((g) => (
                      <button
                        key={g}
                        onClick={() => setGender(g)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                          gender === g
                            ? 'bg-primary text-white'
                            : 'bg-surface text-text-secondary hover:bg-surface-hover'
                        }`}
                      >
                        {g.charAt(0).toUpperCase() + g.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-text-secondary text-sm mb-2 block">Age: {age}</label>
                  <input
                    type="range"
                    min={8}
                    max={80}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div>
                  <label className="text-text-secondary text-sm mb-2 block">Skin Tone</label>
                  <div className="flex gap-2">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone}
                        onClick={() => setSkinTone(tone)}
                        className={`w-10 h-10 rounded-full transition-all ${
                          skinTone === tone ? 'ring-2 ring-primary ring-offset-2 ring-offset-deep scale-110' : ''
                        }`}
                        style={{ background: tone }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-text-secondary text-sm mb-2 block">Outfit Color</label>
                  <div className="flex gap-2">
                    {OUTFIT_COLORS.map((color) => (
                      <button
                        key={color}
                        onClick={() => setOutfitColor(color)}
                        className={`w-10 h-10 rounded-full transition-all ${
                          outfitColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-deep scale-110' : ''
                        }`}
                        style={{ background: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep(1)}
                  className="py-3 px-4 rounded-xl bg-surface hover:bg-surface-hover text-text-secondary transition-all"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!displayName}
                  className="flex-1 bg-primary hover:bg-primary-light text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  Next <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Assistant */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="glass-card p-8"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-secondary/20 flex items-center justify-center">
                  <Bot className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Hire Your COO</h2>
                  <p className="text-text-secondary text-sm">Your personal AI assistant</p>
                </div>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Assistant name"
                  value={assistantName}
                  onChange={(e) => setAssistantName(e.target.value)}
                  className="w-full bg-deep border border-surface-hover rounded-xl py-3 px-4 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-primary transition-colors"
                />

                <div>
                  <label className="text-text-secondary text-sm mb-2 block">Gender</label>
                  <div className="flex gap-2">
                    {(['male', 'female', 'other'] as const).map((g) => (
                      <button
                        key={g}
                        onClick={() => setAssistantGender(g)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                          assistantGender === g
                            ? 'bg-secondary text-deep'
                            : 'bg-surface text-text-secondary hover:bg-surface-hover'
                        }`}
                      >
                        {g.charAt(0).toUpperCase() + g.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-text-secondary text-sm mb-2 block">Skin Tone</label>
                  <div className="flex gap-2">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone}
                        onClick={() => setAssistantSkinTone(tone)}
                        className={`w-10 h-10 rounded-full transition-all ${
                          assistantSkinTone === tone ? 'ring-2 ring-secondary ring-offset-2 ring-offset-deep scale-110' : ''
                        }`}
                        style={{ background: tone }}
                      />
                    ))}
                  </div>
                </div>

                {/* Preview message */}
                <div className="bg-surface rounded-xl p-4 border border-surface-hover">
                  <p className="text-sm text-text-secondary italic">
                    &ldquo;Hi {displayName || 'CEO'}! I&apos;m {assistantName || 'your assistant'}, your new COO.
                    Together we&apos;ll build something amazing. Ready to get started?&rdquo;
                  </p>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep(2)}
                  className="py-3 px-4 rounded-xl bg-surface hover:bg-surface-hover text-text-secondary transition-all"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setStep(4)}
                  disabled={!assistantName}
                  className="flex-1 bg-secondary hover:brightness-110 text-deep font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  Next <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Company */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="glass-card p-8 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-energy/20 mb-6"
              >
                <Sparkles className="w-10 h-10 text-energy" />
              </motion.div>

              <h2 className="text-2xl font-bold mb-2">Name Your Company</h2>
              <p className="text-text-secondary text-sm mb-6">This is where your legacy begins</p>

              <input
                type="text"
                placeholder={`${displayName}'s Corp`}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full bg-deep border border-surface-hover rounded-xl py-3 px-4 text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-primary transition-colors text-center text-lg mb-4"
              />

              {/* Mini building preview */}
              <div className="my-8 flex justify-center">
                <div className="relative">
                  <div className="w-24 h-20 bg-primary/30 border border-primary/40 rounded-t-lg flex items-center justify-center">
                    <span className="text-xs text-primary font-mono">Floor 1</span>
                  </div>
                  <div className="w-32 h-3 bg-surface-hover rounded-b-sm mx-auto" />
                  <p className="text-text-secondary text-xs mt-2">
                    {companyName || `${displayName}'s Corp`}
                  </p>
                </div>
              </div>

              <p className="text-text-secondary text-sm mb-6">
                Welcome to New York, CEO.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(3)}
                  className="py-3 px-4 rounded-xl bg-surface hover:bg-surface-hover text-text-secondary transition-all"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleComplete}
                  disabled={loading}
                  className="flex-1 bg-primary hover:bg-primary-light text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 pulse-glow"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      Enter Building <Building2 className="w-5 h-5" />
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
