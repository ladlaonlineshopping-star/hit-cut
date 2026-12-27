import {
  Activity,
  ArrowRightLeft,
  Captions,
  Clapperboard,
  Cpu,
  Diamond,
  FlaskConical,
  Focus,
  Gauge,
  Gift,
  Globe,
  Image,
  Images,
  Layers,
  LayoutTemplate,
  MessageSquare,
  Mic,
  Music,
  Pipette,
  Scan,
  Scissors,
  ShoppingBag,
  SlidersHorizontal,
  Smile,
  Star,
  Type,
  Volume2,
  Wallet,
  Wand2,
  Zap,
} from 'lucide-react';

export function HcLogo({ size = 36 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#FF6B00] to-[#FF9A3C] shadow-sm shadow-[#FF6B00]/25 shrink-0 select-none"
      aria-label="HIT CUT logo"
    >
      <svg
        viewBox="0 0 40 40"
        className="w-[74%] h-[74%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M7 10V30M7 20H18M18 10V30"
          stroke="white"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M33 13.5C31.6 11.4 29.4 10 26.8 10C22.6 10 20.5 13.6 20.5 20C20.5 26.4 22.6 30 26.8 30C29.4 30 31.6 28.6 33 26.5"
          stroke="white"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M27.5 20L34.5 20"
          stroke="#111318"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function SplashScreen({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#111318] text-white px-6"
      role="status"
      aria-label="Loading HIT CUT"
    >
      <div className="flex flex-col items-center gap-4 animate-hc-splash">
        <HcLogo size={76} />
        <div className="text-center">
          <h1 className="font-display text-5xl font-extrabold tracking-tight text-white leading-none">
            HIT CUT
          </h1>
          <p className="mt-2 text-sm font-medium text-[#FF9A3C] tracking-wide">
            All in One Video Editor FREE + AI
          </p>
        </div>
        <div className="mt-4 w-48 h-1 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-[#FF6B00] to-[#FF9A3C] animate-hc-splash-bar" />
        </div>
      </div>
    </div>
  );
}

const ICON_MAP: Record<string, typeof Type> = {
  Type,
  Volume2,
  Mic,
  Music,
  Smile,
  SlidersHorizontal,
  LayoutTemplate,
  Images,
  Scissors,
  Gauge,
  Wand2,
  ArrowRightLeft,
  Layers,
  Image,
  Captions,
  Activity,
  Zap,
  Diamond,
  Scan,
  Pipette,
  Focus,
  Cpu,
  Clapperboard,
  Wallet,
  Gift,
  MessageSquare,
  FlaskConical,
  Star,
  ShoppingBag,
  Globe,
};

export function ToolIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] || Zap;
  return <Icon className={className} />;
}
