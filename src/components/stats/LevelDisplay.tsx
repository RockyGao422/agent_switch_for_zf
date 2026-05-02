import type { LevelInfo } from '@/types';
import { Zap, Crown, Gem, Medal, Shield, Swords, BookOpen, Baby, User, Sparkles } from 'lucide-react';

interface Props {
  levelInfo: LevelInfo;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Zap, Crown, Gem, Medal, Shield, Swords, BookOpen, Baby, User,
};

export function LevelDisplay({ levelInfo }: Props) {
  const Icon = ICON_MAP[levelInfo.icon] || User;
  const progressPercent = Math.round(levelInfo.progress * 100);

  return (
    <div className="relative rounded-2xl p-5 text-white overflow-hidden shadow-lg">
      {/* Animated gradient background */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${levelInfo.color}ee, ${levelInfo.color}, ${levelInfo.color}cc)`,
        }}
      />
      {/* Decorative circles */}
      <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/5" />
      <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-white/5" />

      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-inner">
          <Icon className="w-7 h-7" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Sparkles className="w-3.5 h-3.5 text-white/60" />
            <p className="text-white/60 text-xs font-medium">AI 人格等级</p>
          </div>
          <h3 className="text-2xl font-bold tracking-tight">{levelInfo.name}</h3>
          {levelInfo.nextLevelName ? (
            <p className="text-white/60 text-xs mt-0.5">
              再努力一下，就能成为「{levelInfo.nextLevelName}」啦 ✨
            </p>
          ) : (
            <p className="text-white/60 text-xs mt-0.5">
              🏆 已达最高等级！你就是传说中的「伪人」！
            </p>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {levelInfo.nextLevelName && (
        <div className="relative mt-4">
          <div className="flex justify-between text-[10px] text-white/50 mb-1">
            <span>等级进度</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-white/70 backdrop-blur transition-all duration-700 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
