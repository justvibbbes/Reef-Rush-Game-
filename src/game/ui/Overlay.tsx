import * as React from "react";
import { Lock, Magnet, Pause, Play, Circle, Star, TriangleAlert, Volume2, VolumeX, Check, Fish, Target, Gift, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { CATEGORIES, CHARACTERS, COLOR_VARIANTS, getCharacter, getCharacterColorId, isOwned, priceOf, setCharacterColorId, type CharacterDef } from "../characters";
import {
  backToMenu, claimGoal, closeGoals, closeShop, openGoals, openShop, play, previewCharacter, purchaseCharacter, restoreCharacterPurchases, selectCharacter, toggleMute, togglePause,
} from "../session";
import { DAILY_GOALS, rewardsReady } from "../progression";
import { POWER_TIME } from "../sim/constants";
import { POWER_KINDS, type PowerKind } from "../sim/game";
import { useUi } from "./store";

const POWER_UI: Record<PowerKind, { label: string; icon: React.ReactNode }> = {
  magnet: { label: "Pearl magnet", icon: <Magnet className="size-4" /> },
  shield: { label: "Bubble shield", icon: <Circle className="size-4" /> },
  double: { label: "Sea star ×2", icon: <Star className="size-4" /> },
};

function PowerTimers() {
  const powers = useUi((s) => s.powers);
  const paused = useUi((s) => s.paused);
  const active = POWER_KINDS.filter((k) => powers[k] > 0);
  if (active.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-col items-start gap-1.5" aria-label="Active power-ups">
      {active.map((k) => (
        <li key={`${k}-${powers[k]}`} className="panel relative flex items-center gap-2 overflow-hidden rounded-xl px-3 py-1.5 pb-2 text-sm font-extrabold">
          <span className="text-accent">{POWER_UI[k].icon}</span>
          {POWER_UI[k].label}
          <span
            className="power-drain absolute inset-x-0 bottom-0 h-1 bg-accent"
            style={{ animationDuration: `${POWER_TIME[k]}s`, animationPlayState: paused ? "paused" : "running" }}
            aria-hidden
          />
        </li>
      ))}
    </ul>
  );
}

const stop = (e: React.PointerEvent) => e.stopPropagation();

function priceLabel(c: CharacterDef): string {
  return c.free ? "Free" : `$${priceOf(c).toFixed(2)}`;
}

function CtaButton({ children, onClick, className }: { children: React.ReactNode; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "btn-cta rounded-2xl px-8 py-3 font-display text-2xl text-primary-foreground transition-transform focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
        className,
      )}
    >
      {children}
    </button>
  );
}

function MuteButton() {
  const muted = useUi((s) => s.muted);
  return (
    <Button variant="secondary" size="icon" className="size-11 rounded-full" onClick={toggleMute} aria-label={muted ? "Turn music and sound on" : "Turn music and sound off"}>
      {muted ? <VolumeX /> : <Volume2 />}
    </Button>
  );
}

function SavedPearls({ className }: { className?: string }) {
  const bank = useUi((s) => s.progression.bank);
  return (
    <div className={cn("panel flex h-11 items-center gap-2 rounded-full px-4", className)} aria-label={`${bank} saved pearls`}>
      <span className="size-5 rounded-full" style={{ background: "radial-gradient(circle at 30% 25%, #ffe0ef, #ff84bb 55%, #c84582)", boxShadow: "inset -2px -2px 4px #c8458266" }} aria-hidden />
      <span data-testid="saved-pearls" className="font-display text-2xl leading-none tabular-nums">{bank.toLocaleString()}</span>
      <span className="text-xs font-extrabold text-muted-foreground">saved</span>
    </div>
  );
}

function Menu() {
  const best = useUi((s) => s.best);
  const selected = useUi((s) => s.selected);
  const ready = useUi((s) => rewardsReady(s.progression));
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-6 pb-10">
      <SavedPearls className="absolute top-4 left-4" />
      <div className="mt-16 text-center sm:mt-20">
        <p className="text-logo text-6xl text-accent sm:text-8xl">Tide Rush</p>
        <p className="text-outline mt-3 text-lg font-bold sm:text-xl">Outswim the shark. Dodge the reef. Grab the pearls.</p>
      </div>
      <div className="pointer-events-auto flex flex-col items-center gap-4" onPointerDown={stop}>
        {best > 0 && <p className="text-outline text-lg font-extrabold">Best: {best.toLocaleString()}</p>}
        <CtaButton onClick={play} className="px-14 py-4 text-4xl">
          Play
        </CtaButton>
        <div className="flex items-center justify-center gap-2">
          <Button variant="secondary" size="lg" className="h-12 rounded-2xl px-4 text-base font-extrabold" onClick={openShop} aria-label="Characters">
            <Fish /> Characters <span className="hidden sm:inline">· {getCharacter(selected).name}</span>
          </Button>
          <Button variant="secondary" size="lg" className="relative h-12 rounded-2xl px-4 text-base font-extrabold" onClick={openGoals} aria-label="Daily goals">
            <Target /> Daily goals
            {ready > 0 && <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{ready}</span>}
          </Button>
        </div>
        <p className="text-outline max-w-xs text-center text-sm font-bold">
          Swipe or use the arrow keys: left and right to switch lanes, up to swim over, down to dive under.
        </p>
      </div>
      <div className="pointer-events-auto absolute top-4 right-4" onPointerDown={stop}>
        <MuteButton />
      </div>
    </div>
  );
}

function Hud() {
  const score = useUi((s) => s.score);
  const pearls = useUi((s) => s.pearls);
  const streak = useUi((s) => s.streak);
  const paused = useUi((s) => s.paused);
  const doubled = useUi((s) => s.powers.double > 0);
  const danger = useUi((s) => s.danger);
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
        <div>
          <div className="panel inline-block rounded-2xl px-4 py-2">
            <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Score</p>
            <p className="flex items-baseline gap-2 font-display text-3xl leading-none text-accent tabular-nums">
              <span data-testid="score">{score.toLocaleString()}</span>
              {doubled && <span className="animate-pop text-xl text-primary">×2</span>}
            </p>
            {streak > 1 && (
              <p className="text-sm font-extrabold text-accent">Streak: {streak}</p>
            )}
          </div>
          <PowerTimers />
        </div>
        <div className="pointer-events-auto flex items-center gap-2" onPointerDown={stop}>
          <div className="panel flex items-center gap-2 rounded-2xl px-4 py-2">
            <span className="size-5 rounded-full" style={{ background: "radial-gradient(circle at 30% 25%, #ffe0ef, #ff84bb 55%, #c84582)", boxShadow: "inset -2px -2px 4px #c8458266" }} aria-hidden />
            <span key={pearls} className="animate-pop font-display text-2xl leading-none tabular-nums" aria-label={`${pearls} pearls`}>
              {pearls}
            </span>
          </div>
          <Button variant="secondary" size="icon" className="size-11 rounded-full" onClick={togglePause} aria-label={paused ? "Resume" : "Pause"}>
            {paused ? <Play /> : <Pause />}
          </Button>
        </div>
      </div>
      {danger && !paused && (
        <p role="status" className="pointer-events-none absolute inset-x-0 bottom-8 mx-auto flex w-fit animate-pulse items-center gap-2 rounded-full bg-destructive px-4 py-2 text-sm font-extrabold text-destructive-foreground shadow-lg">
          <TriangleAlert className="size-4" /> The shark is right behind you!
        </p>
      )}
      {paused && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/60 p-6" onPointerDown={stop}>
          <div className="panel flex flex-col items-center gap-5 rounded-3xl p-8 text-center">
            <p className="text-logo text-5xl text-accent">Paused</p>
            <CtaButton onClick={togglePause}>Resume</CtaButton>
            <Button variant="secondary" className="rounded-2xl font-extrabold" onClick={backToMenu}>
              Quit to menu
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function GameOver() {
  const score = useUi((s) => s.score);
  const pearls = useUi((s) => s.pearls);
  const best = useUi((s) => s.best);
  const newBest = useUi((s) => s.newBest);
  const ready = useUi((s) => rewardsReady(s.progression));
  return (
    <div className="absolute inset-0 flex items-end justify-center p-6 pb-10 sm:items-center" onPointerDown={stop}>
      <div className="panel flex max-h-[92dvh] w-full max-w-sm flex-col items-center gap-4 overflow-y-auto rounded-3xl p-7 text-center">
        <p className="text-logo text-5xl text-primary">Chomp!</p>
        <p className="font-bold text-muted-foreground">The shark caught up with you.</p>
        <div className="grid w-full grid-cols-3 gap-2">
          {[["Score", score], ["Pearls", pearls], ["Best", best]].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-muted px-2 py-3">
              <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{label}</p>
              <p className="font-display text-2xl text-accent tabular-nums">{Number(value).toLocaleString()}</p>
            </div>
          ))}
        </div>
        {newBest && <p className="font-display text-xl text-accent">New best score!</p>}
        <CtaButton onClick={play} className="w-full">
          Play again
        </CtaButton>
        <div className="flex w-full gap-2">
          <Button variant="secondary" className="h-11 flex-1 rounded-2xl px-2 text-sm font-extrabold" onClick={openShop}>
            Characters
          </Button>
          <Button variant="secondary" className="relative h-11 flex-1 rounded-2xl px-2 text-sm font-extrabold" onClick={openGoals} aria-label="Daily goals">
            <Target /> Goals
            {ready > 0 && <span className="absolute -top-2 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{ready}</span>}
          </Button>
          <Button variant="secondary" className="h-11 flex-1 rounded-2xl px-2 text-sm font-extrabold" onClick={backToMenu}>
            Menu
          </Button>
        </div>
      </div>
    </div>
  );
}

function DailyGoals() {
  const progression = useUi((s) => s.progression);
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/45 p-4" onPointerDown={stop}>
      <section role="dialog" aria-modal="true" aria-labelledby="daily-goals-title" className="panel flex max-h-[92dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-3xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="daily-goals-title" className="text-logo text-4xl text-accent">Daily goals</h2>
            <p className="mt-1 text-sm font-bold text-muted-foreground">Three little challenges. Nice pearl rewards.</p>
          </div>
          <Button variant="secondary" size="icon" className="size-11 shrink-0 rounded-full" onClick={closeGoals} aria-label="Close daily goals" autoFocus>
            <X />
          </Button>
        </div>
        <SavedPearls className="w-fit" />
        <ul className="flex flex-col gap-3">
          {DAILY_GOALS.map((def) => {
            const goal = progression.goals[def.id];
            const complete = goal.progress >= def.target;
            const left = Math.max(0, def.target - goal.progress);
            return (
              <li key={def.id} className="rounded-2xl bg-muted p-4">
                <div className="flex items-center gap-3">
                  <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", complete ? "bg-accent text-accent-foreground" : "bg-secondary")}>
                    {goal.claimed ? <Check /> : complete ? <Gift /> : <Target />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold">{def.title}</p>
                    <p className="text-xs font-bold text-muted-foreground">+{def.reward} pearls · {goal.progress.toLocaleString()} / {def.target.toLocaleString()}</p>
                  </div>
                  <Button
                    variant="secondary"
                    disabled={!complete || goal.claimed}
                    className={cn("h-10 shrink-0 rounded-xl px-3 text-sm font-extrabold", complete && !goal.claimed && "btn-cta text-primary-foreground")}
                    aria-label={goal.claimed ? `${def.title} reward claimed` : complete ? `Claim ${def.reward} pearls for ${def.title}` : `${def.title}, ${left} to go`}
                    onClick={() => {
                      const awarded = claimGoal(def.id);
                      if (awarded > 0) toast.success(`+${awarded} pearls`, { description: `${def.title} reward claimed.` });
                    }}
                  >
                    {goal.claimed ? "Claimed" : complete ? `Claim ${def.reward}` : `${left} to go`}
                  </Button>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-background/60" role="progressbar" aria-label={def.title} aria-valuemin={0} aria-valuemax={def.target} aria-valuenow={goal.progress}>
                  <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(goal.progress / def.target) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="text-center text-xs font-bold text-muted-foreground">Goals reset at midnight. Your pearls stay saved on this device.</p>
      </section>
    </div>
  );
}

function Shop() {
  const preview = useUi((s) => s.preview);
  const selected = useUi((s) => s.selected);
  const purchased = useUi((s) => s.purchased);
  const [colorTick, setColorTick] = React.useState(0);
  void colorTick;
  const current = getCharacter(preview);
  const owned = isOwned(current, purchased);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-end">
      <section
        aria-label="Characters"
        className="panel pointer-events-auto flex h-[50dvh] w-full flex-col gap-3 rounded-t-3xl border-t-2 border-border/60 p-4 shadow-2xl sm:p-6"
        onPointerDown={stop}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <h2 className="truncate font-display text-3xl leading-tight text-accent">{current.name}</h2>
            <p className="line-clamp-2 text-sm font-bold text-muted-foreground">{current.blurb}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {COLOR_VARIANTS.map((v) => {
                    const active = getCharacterColorId(current.id) === v.id;
                    const bg = v.colors ? v.colors.body : current.colors.body;
                    const ring = v.colors ? v.colors.accent : current.colors.accent;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        title={v.name}
                        onClick={() => {
                          setCharacterColorId(current.id, v.id);
                          setColorTick((n) => n + 1);
                        }}
                        style={{ backgroundColor: bg, borderColor: active ? "#FFFFFF" : ring }}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${active ? "scale-115 ring-2 ring-white" : "opacity-85 hover:opacity-100"}`}
                      />
                    );
                  })}
                </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {owned ? (
              preview === selected ? (
                <span className="flex h-11 items-center gap-1 rounded-2xl bg-muted px-4 font-extrabold">
                  <Check className="size-4" /> Selected
                </span>
              ) : (
                <CtaButton onClick={() => selectCharacter(current.id)} className="px-5 py-2 text-xl">
                  Select
                </CtaButton>
              )
            ) : (
              <CtaButton
                onClick={async () => {
                      const res = await purchaseCharacter(current.id);
                      if (res.ok) {
                        toast.success(`Unlocked ${current.name}!`);
                      } else if (res.error) {
                        toast.error(res.error);
                      }
                    }}
                className="px-5 py-2 text-xl"
              >
                Unlock {priceLabel(current)}
              </CtaButton>
            )}
            <Button variant="secondary" className="h-11 rounded-2xl font-bold" onClick={async () => { await restoreCharacterPurchases(); toast.success("Purchases restored!"); }}>Restore</Button>
                <Button variant="secondary" className="h-11 rounded-2xl font-extrabold" onClick={closeShop}>
              Done
            </Button>
          </div>
        </div>

        <Tabs
          value={current.category}
          onValueChange={(cat) => {
            const first = CHARACTERS.find((c) => c.category === cat);
            if (first) previewCharacter(first.id);
          }}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <TabsList className="h-11 w-full rounded-2xl">
            {CATEGORIES.map((cat) => (
              <TabsTrigger key={cat.id} value={cat.id} className="rounded-xl font-extrabold">
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {CATEGORIES.map((cat) => (
            <TabsContent key={cat.id} value={cat.id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 touch-pan-y">
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {CHARACTERS.filter((c) => c.category === cat.id).map((c) => {
                  const has = isOwned(c, purchased);
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => previewCharacter(c.id)}
                        aria-pressed={c.id === preview}
                        aria-label={`${c.name}, ${has ? (c.free ? "free" : "owned") : priceLabel(c)}`}
                        className={cn(
                          "flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 bg-muted p-2.5 transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
                          c.id === preview ? "border-accent" : "border-transparent hover:border-border",
                        )}
                      >
                        <span
                          className="relative flex size-14 items-center justify-center rounded-full border-2 border-foreground/30"
                          style={{ background: `radial-gradient(circle at 32% 30%, ${c.colors.accent}, ${c.colors.body} 55%, ${c.colors.fin})` }}
                          aria-hidden
                        >
                          {!has && (
                            <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full bg-background text-accent">
                              <Lock className="size-3.5" />
                            </span>
                          )}
                          {c.id === selected && (
                            <span className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-accent text-accent-foreground">
                              <Check className="size-3.5" />
                            </span>
                          )}
                        </span>
                        <span className="text-sm font-extrabold">{c.name}</span>
                        <span className={cn("text-xs font-extrabold", has ? "text-muted-foreground" : "text-accent")}>
                          {has && !c.free ? "Owned" : priceLabel(c)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}

export function Overlay() {
  const phase = useUi((s) => s.phase);
  const shopOpen = useUi((s) => s.shopOpen);
  const goalsOpen = useUi((s) => s.goalsOpen);
  if (goalsOpen) return <DailyGoals />;
  if (shopOpen) return <Shop />;
  if (phase === "menu") return <Menu />;
  if (phase === "running") return <Hud />;
  return <GameOver />;
}
