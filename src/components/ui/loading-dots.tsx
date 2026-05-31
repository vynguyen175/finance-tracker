export function LoadingDots() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="relative h-20 w-40">
        <span className="absolute left-1 bottom-1 h-6 w-6 rounded-full animate-bubble [animation-delay:0ms]"
          style={{ background: "radial-gradient(circle at 35% 35%, rgba(100,140,200,0.25), rgba(60,90,150,0.08))", boxShadow: "inset 0 -2px 4px rgba(255,255,255,0.3), 0 1px 3px rgba(0,0,0,0.04)" }}
        />
        <span className="absolute left-[3.5rem] bottom-3 h-4 w-4 rounded-full animate-bubble [animation-delay:300ms]"
          style={{ background: "radial-gradient(circle at 35% 35%, rgba(100,140,200,0.2), rgba(60,90,150,0.06))", boxShadow: "inset 0 -2px 4px rgba(255,255,255,0.3), 0 1px 3px rgba(0,0,0,0.04)" }}
        />
        <span className="absolute left-[6.5rem] bottom-0 h-5 w-5 rounded-full animate-bubble [animation-delay:150ms]"
          style={{ background: "radial-gradient(circle at 35% 35%, rgba(100,140,200,0.22), rgba(60,90,150,0.07))", boxShadow: "inset 0 -2px 4px rgba(255,255,255,0.3), 0 1px 3px rgba(0,0,0,0.04)" }}
        />
        <span className="absolute left-8 bottom-5 h-3 w-3 rounded-full animate-bubble [animation-delay:500ms]"
          style={{ background: "radial-gradient(circle at 35% 35%, rgba(100,140,200,0.18), rgba(60,90,150,0.05))", boxShadow: "inset 0 -1px 3px rgba(255,255,255,0.3), 0 1px 2px rgba(0,0,0,0.03)" }}
        />
        <span className="absolute left-[5rem] bottom-6 h-2 w-2 rounded-full animate-bubble [animation-delay:700ms]"
          style={{ background: "radial-gradient(circle at 35% 35%, rgba(100,140,200,0.15), rgba(60,90,150,0.04))", boxShadow: "inset 0 -1px 2px rgba(255,255,255,0.3)" }}
        />
      </div>
    </div>
  );
}
