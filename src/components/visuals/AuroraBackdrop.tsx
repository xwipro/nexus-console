/**
 * 背景层：极光 + 网格 + 噪点 + 暗角
 * 四层叠在一起，深色底才不会死板；全部 pointer-events-none，不挡交互。
 */
export function AuroraBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_-10%,#111a3a_0%,#070b16_45%,#04060d_100%)]" />

      <div className="drift absolute -top-[22%] -left-[12%] h-[720px] w-[720px] rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.55)_0%,rgba(79,70,229,0.18)_42%,transparent_68%)] blur-[110px]" />
      <div
        className="drift absolute top-[8%] right-[-18%] h-[760px] w-[760px] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.28)_0%,rgba(56,189,248,0.1)_45%,transparent_70%)] blur-[120px]"
        style={{ animationDelay: "-9s" }}
      />
      <div
        className="drift absolute bottom-[-30%] left-[18%] h-[680px] w-[680px] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.34)_0%,rgba(109,40,217,0.12)_45%,transparent_70%)] blur-[120px]"
        style={{ animationDelay: "-17s" }}
      />

      <div className="surface-grid absolute inset-0 opacity-70" />
      <div className="surface-noise absolute inset-0 opacity-[0.05]" />

      <div className="absolute inset-0 bg-[radial-gradient(115%_95%_at_50%_45%,transparent_38%,rgba(3,5,12,0.72)_100%)]" />
    </div>
  );
}