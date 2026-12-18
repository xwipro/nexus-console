import worldMap from "@/assets/world.json";
import { EChart } from "@/components/charts/EChart";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/cn";
import { echarts, type ChartOption } from "@/lib/echarts";
import { useDocumentTitle } from "@/lib/use-document-title";
import { Activity, ArrowLeft, Maximize2, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { EChartsType } from "echarts/core";

echarts.registerMap("world", worldMap as never);

type Point = [number, number];

const TICK_MS = 1600;
const WORLD_VIEW = { center: [16, 22] as Point, zoom: 1.32 };

const flows = [
  { key: "normal", name: "正常请求", color: "#34d399", base: 486_240, curveness: 0.22 },
  { key: "suspect", name: "可疑请求", color: "#fbbf24", base: 68_420, curveness: 0.3 },
  { key: "blocked", name: "已拦截", color: "#f87171", base: 41_960, curveness: 0.34 },
  { key: "proxy", name: "代理 IP", color: "#60a5fa", base: 12_860, curveness: 0.26 },
] as const;

/** 外部来源 → 面板入口节点。只有打到管理面板的请求才进这张图。 */
const links: Record<string, { from: Point; to: Point }[]> = {
  normal: [
    { from: [-100, 38], to: [121.5, 31.2] },
    { from: [-2, 53], to: [116.4, 39.9] },
    { from: [10, 51], to: [120.2, 30.3] },
    { from: [139, 36], to: [120.4, 36.1] },
    { from: [103, 1], to: [114.1, 22.5] },
  ],
  suspect: [
    { from: [25, 43], to: [121.5, 31.2] },
    { from: [77, 20], to: [104.1, 30.6] },
  ],
  blocked: [
    { from: [-118, 34], to: [116.4, 39.9] },
    { from: [55, 25], to: [121.5, 31.2] },
    { from: [37, 55], to: [104.1, 30.6] },
    { from: [121, 14.5], to: [114.1, 22.5] },
  ],
  proxy: [
    { from: [106, 16], to: [104.1, 30.6] },
    { from: [-66, 10], to: [114.2, 22.3] },
  ],
};


const origins = [
  { name: "美国", share: 0.23 },
  { name: "英国", share: 0.08 },
  { name: "保加利亚", share: 0.07 },
  { name: "德国", share: 0.07 },
  { name: "印度", share: 0.06 },
];

const endpointSeed = [
  { path: "/api/v1/auth/login", type: "暴力破解", hits: 8_420, tone: "amber" },
  { path: "/api/v1/order/create", type: "CC 攻击", hits: 6_180, tone: "rose" },
  { path: "/api/v1/pay/callback", type: "重放攻击", hits: 3_960, tone: "rose" },
  { path: "/api/v2/search", type: "SQL 注入", hits: 2_740, tone: "rose" },
  { path: "/api/v1/upload", type: "恶意文件", hits: 1_880, tone: "rose" },
  { path: "/api/v1/user/profile", type: "越权探测", hits: 1_260, tone: "amber" },
  { path: "/gateway/token/refresh", type: "令牌爆破", hits: 940, tone: "amber" },
  { path: "/api/v1/export/csv", type: "数据爬取", hits: 610, tone: "sky" },
  { path: "/api/v1/coupon/redeem", type: "撞库尝试", hits: 480, tone: "amber" },
  { path: "/internal/actuator/env", type: "配置探测", hits: 350, tone: "sky" },
  { path: "/api/v1/webhook/notify", type: "伪造回调", hits: 210, tone: "sky" },
];

const ranges = [
  { value: "24h", label: "24 小时" },
  { value: "7d", label: "7 天" },
  { value: "30d", label: "30 天" },
] as const;

type RangeKey = (typeof ranges)[number]["value"];


type Comet = {
  from: Point;
  to: Point;
  rgb: string;
  curveness: number;
  duration: number;
  delay: number;
};

const hexToRgb = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255},${(value >> 8) & 255},${value & 255}`;
};

type Anchor = { point: Point; rgb: string; radius: number };

/** 起点：每个外来来源画一个实心小点，和流星的出发位置对齐。 */
const SOURCE_DOTS: Anchor[] = flows.flatMap((flow) =>
  (links[flow.key] ?? []).map((link) => ({ point: link.from, rgb: hexToRgb(flow.color), radius: 1.7 })),
);

/** 终点：三个入口节点，每种流量的环半径不同，叠在一起是同心环，不会糊成一坨。 */
const TARGET_RINGS: Anchor[] = flows.flatMap((flow, flowIndex) =>
  (links[flow.key] ?? []).map((link) => ({
    point: link.to,
    rgb: hexToRgb(flow.color),
    radius: 2.6 + flowIndex * 1.4,
  })),
);

const TARGET_CENTERS: Point[] = Array.from(
  new Set(Object.values(links).flat().map((link) => link.to.join(","))),
).map((key) => key.split(",").map(Number) as Point);

/** 每条链路派三道错相的流星，看起来就是「一条一条飞过去」，不是一张连起来的网。 */
const COMETS: Comet[] = flows.flatMap((flow, flowIndex) =>
  (links[flow.key] ?? []).flatMap((link, linkIndex) =>
    [0, 1, 2].map((copy) => ({
      from: link.from,
      to: link.to,
      rgb: hexToRgb(flow.color),
      curveness: flow.curveness,
      duration: 2600 + ((linkIndex + copy * 2) % 5) * 380 + flowIndex * 90,
      delay: (linkIndex * 0.23 + copy * 0.33 + flowIndex * 0.11) % 1,
    })),
  ),
);

type CometLayout = {
  comets: { pts: Point[]; color: string; duration: number; delay: number }[];
  dots: { x: number; y: number; rgb: string; radius: number }[];
  rings: { x: number; y: number; rgb: string; radius: number }[];
  centers: { x: number; y: number }[];
};

const GLOW_CACHE = new Map<string, HTMLCanvasElement>();

/** 亮头的光晕预渲染成一张小贴图，每帧 drawImage，比逐帧 shadowBlur 便宜一个数量级。 */
function glowSprite(rgb: string) {
  const cached = GLOW_CACHE.get(rgb);
  if (cached) return cached;

  const size = 64;
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, `rgba(${rgb},0.95)`);
    gradient.addColorStop(0.32, `rgba(${rgb},0.38)`);
    gradient.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  GLOW_CACHE.set(rgb, sprite);
  return sprite;
}

/**
 * 流星层：用 canvas 自己画，ECharts 自带的 lines trail 会在整条弧上留残线。
 * 投影结果缓存成 layout（地图是静态的，不用每帧 convertToPixel），
 * 每帧只做「清屏 + 定位点 + 每条流星的渐变拖尾 + 亮头贴图」。
 */
function CometCanvas({ chart }: { chart: EChartsType | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !chart) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(1.75, window.devicePixelRatio || 1);
    const STEPS = 36;

    let raf = 0;
    let width = 0;
    let height = 0;
    let layout: CometLayout | null = null;
    let layoutAt = -Infinity;

    const project = (point: Point): Point | null => {
      const pixel = chart.convertToPixel({ geoIndex: 0 }, point) as number[] | undefined;
      return pixel && pixel.length >= 2 ? [pixel[0], pixel[1]] : null;
    };

    const buildLayout = (): CometLayout => {
      const comets: CometLayout["comets"] = [];

      for (const comet of COMETS) {
        const from = project(comet.from);
        const to = project(comet.to);
        if (!from || !to) continue;

        const dx = to[0] - from[0];
        const dy = to[1] - from[1];
        const dist = Math.hypot(dx, dy);
        if (dist < 40) continue;

        const ctrl: Point = [
          (from[0] + to[0]) / 2 - (dy / dist) * dist * comet.curveness,
          (from[1] + to[1]) / 2 + (dx / dist) * dist * comet.curveness,
        ];

        const pts: Point[] = [];
        for (let i = 0; i <= STEPS; i += 1) {
          const t = i / STEPS;
          const mt = 1 - t;
          pts.push([
            mt * mt * from[0] + 2 * mt * t * ctrl[0] + t * t * to[0],
            mt * mt * from[1] + 2 * mt * t * ctrl[1] + t * t * to[1],
          ]);
        }

        comets.push({ pts, color: comet.rgb, duration: comet.duration, delay: comet.delay });
      }

      const dots = SOURCE_DOTS.flatMap((dot) => {
        const pixel = project(dot.point);
        return pixel ? [{ x: pixel[0], y: pixel[1], rgb: dot.rgb, radius: dot.radius }] : [];
      });

      const rings = TARGET_RINGS.flatMap((ring) => {
        const pixel = project(ring.point);
        return pixel ? [{ x: pixel[0], y: pixel[1], rgb: ring.rgb, radius: ring.radius }] : [];
      });

      const centers = TARGET_CENTERS.flatMap((point) => {
        const pixel = project(point);
        return pixel ? [{ x: pixel[0], y: pixel[1] }] : [];
      });

      return { comets, dots, rings, centers };
    };

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);

      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      if (nextWidth !== width || nextHeight !== height) {
        width = nextWidth;
        height = nextHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        layout = null;
      }
      if (!width || !height) return;

      // 视图是静态的，一秒校准一次投影就够，避免每帧几十次坐标换算
      if (!layout || time - layoutAt > 1200) {
        layout = buildLayout();
        layoutAt = time;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const dot of layout.dots) {
        ctx.fillStyle = `rgba(${dot.rgb},0.75)`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const ring of layout.rings) {
        ctx.strokeStyle = `rgba(${ring.rgb},0.55)`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(165,180,252,0.85)";
      for (const center of layout.centers) {
        ctx.beginPath();
        ctx.arc(center.x, center.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.lineCap = "round";
      for (const comet of layout.comets) {
        const { pts } = comet;
        const headIndex = Math.min(STEPS, Math.max(2, Math.floor(((time / comet.duration + comet.delay) % 1) * STEPS)));
        const headPoint = pts[headIndex];

        // 拖尾按像素长度往回量，长度随画布宽度走：小屏也不会占满半张地图
        const tailPx = Math.min(78, Math.max(34, width * 0.055));
        let covered = 0;
        let tailIndex = headIndex;
        while (tailIndex > 0 && covered < tailPx) {
          covered += Math.hypot(
            pts[tailIndex][0] - pts[tailIndex - 1][0],
            pts[tailIndex][1] - pts[tailIndex - 1][1],
          );
          tailIndex -= 1;
        }
        if (tailIndex === headIndex) continue;

        const tailPoint = pts[tailIndex];
        const gradient = ctx.createLinearGradient(headPoint[0], headPoint[1], tailPoint[0], tailPoint[1]);
        gradient.addColorStop(0, `rgba(${comet.color},0.95)`);
        gradient.addColorStop(0.45, `rgba(${comet.color},0.5)`);
        gradient.addColorStop(1, `rgba(${comet.color},0)`);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(headPoint[0], headPoint[1]);
        for (let i = headIndex - 1; i >= tailIndex; i -= 1) {
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.stroke();

        const glow = glowSprite(comet.color);
        const size = 18;
        ctx.drawImage(glow, headPoint[0] - size / 2, headPoint[1] - size / 2, size, size);
        ctx.fillStyle = `rgba(${comet.color},1)`;
        ctx.beginPath();
        ctx.arc(headPoint[0], headPoint[1], 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [chart]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}

function Block({
  title,
  icon,
  aside,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  icon: ReactNode;
  aside?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-h-0 flex-col overflow-hidden rounded-[14px] border border-white/[0.07] bg-[#070c18]/85 p-3",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_24px_60px_-40px_rgba(0,0,0,0.9)]",
        className,
      )}
    >
      <div className="flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1.5 pb-2.5">
        <span className="text-accent-soft/70">{icon}</span>
        <h2 className="text-[12px] tracking-[0.06em] whitespace-nowrap text-ink-muted">{title}</h2>
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1">{aside}</div>
      </div>
      <div className={cn("flex min-h-0 flex-1 flex-col", bodyClassName)}>{children}</div>
    </section>
  );
}

const tagTone: Record<string, string> = {
  rose: "border-rose-400/25 bg-rose-400/10 text-rose-200",
  amber: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  sky: "border-sky-400/25 bg-sky-400/10 text-sky-200",
};

export function TrafficPage() {
  useDocumentTitle("流量大屏");
  const navigate = useNavigate();
  const [range, setRange] = useState<RangeKey>("24h");
  const [counts, setCounts] = useState<number[]>(() => flows.map((flow) => flow.base));
  const [endpoints, setEndpoints] = useState(endpointSeed);
  const [clock, setClock] = useState(() => new Date());
  const [chart, setChart] = useState<EChartsType | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(new Date());
      setCounts((prev) => prev.map((value, index) => value + Math.round([120, 26, 18, 7][index] * (0.6 + Math.random()))));
      // 命中数按当前排名加权累加后重排，越挨打的接口越靠上
      setEndpoints((prev) =>
        [...prev]
          .map((item, index) => ({
            ...item,
            hits: item.hits + Math.round((prev.length - index) * (0.6 + Math.random() * 2.6)),
          }))
          .sort((a, b) => b.hits - a.hits),
      );
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, []);

  const total = counts.reduce((sum, value) => sum + value, 0);
  const blocked = counts[2];
  const maxEndpoint = Math.max(...endpoints.map((item) => item.hits));


  const mapOption = useMemo<ChartOption>(
    () => ({
      backgroundColor: "transparent",
      animation: true,
      animationDuration: 500,
      geo: {
        map: "world",
        zoom: WORLD_VIEW.zoom,
        center: WORLD_VIEW.center,
        itemStyle: {
          areaColor: "#0a1524",
          borderColor: "rgba(96,165,250,0.18)",
          borderWidth: 0.7,
        },
        emphasis: {
          itemStyle: { areaColor: "#132b3f", borderColor: "rgba(96,165,250,0.5)" },
          label: { show: false },
        },
        regions: [
          {
            name: "China",
            itemStyle: { areaColor: "#0d2a2c", borderColor: "rgba(52,211,153,0.45)", borderWidth: 1 },
          },
        ],
      },

    }),
    [],
  );

  return (
    <div className="relative flex min-h-svh flex-col gap-2.5 overflow-y-auto bg-[#04070f] p-3 select-none lg:h-svh lg:gap-3 lg:overflow-hidden lg:p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-20%,rgba(56,89,180,0.22),transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:44px_44px]" />

      <header className="relative flex shrink-0 flex-wrap items-center gap-x-2.5 gap-y-2 lg:h-10 lg:flex-nowrap">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          aria-label="返回概览"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] border border-white/[0.08] bg-white/[0.03] text-ink-muted transition hover:border-white/20 hover:text-ink"
        >
          <ArrowLeft size={15} />
        </button>
        <h1 className="text-[18px] font-semibold tracking-[-0.01em] whitespace-nowrap text-white">
          流量大屏
        </h1>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10.5px] whitespace-nowrap text-emerald-300">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
          实时
        </span>

        <div className="ml-auto flex shrink-0 items-center gap-2.5">
          <Select
            size="sm"
            value={range}
            onChange={setRange}
            options={ranges}
            ariaLabel="统计区间"
            align="end"
            className="w-[92px]"
          />
          <p className="text-[18px] leading-none font-medium tracking-tight whitespace-nowrap text-white/90 tabular-nums">
            {clock.toLocaleTimeString("zh-CN", { hour12: false })}
          </p>
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else void document.documentElement.requestFullscreen().catch(() => undefined);
            }}
            aria-label="全屏"
            className="grid h-8 w-8 place-items-center rounded-[9px] border border-white/[0.08] bg-white/[0.03] text-ink-muted transition hover:border-white/20 hover:text-ink"
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </header>

      <div className="relative grid grid-cols-1 gap-2.5 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-3">
        <Block
          title="请求态势"
          icon={<ShieldAlert size={13} />}
          className="order-1 min-h-[380px] lg:order-none lg:min-h-0"
          aside={
            <div className="flex items-center gap-3 text-[10.5px] whitespace-nowrap text-ink-faint">
              {flows.map((flow) => (
                <span key={flow.key} className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: flow.color }} />
                  {flow.name}
                </span>
              ))}
            </div>
          }
          bodyClassName="relative"
        >
          <div className="pointer-events-none absolute top-1 left-2 z-10 flex items-center gap-5">
            <div>
              <p className="text-[10.5px] whitespace-nowrap text-ink-faint">今日请求</p>
              <p className="mt-0.5 flex items-baseline gap-1">
                <span className="text-[24px] leading-none font-semibold tracking-tight text-white tabular-nums">
                  {(total / 10000).toFixed(1)}
                </span>
                <span className="text-[10.5px] text-ink-faint">万次</span>
              </p>
            </div>
            <div>
              <p className="text-[10.5px] whitespace-nowrap text-ink-faint">已拦截</p>
              <p className="mt-0.5 flex items-baseline gap-1">
                <span className="text-[24px] leading-none font-semibold tracking-tight text-rose-300 tabular-nums">
                  {blocked.toLocaleString("zh-CN")}
                </span>
                <span className="text-[10.5px] text-ink-faint">次</span>
              </p>
            </div>
          </div>
          <div className="relative h-full min-h-[320px] w-full">
            <EChart
              option={mapOption}
              onReady={(instance) => {
                setChart(instance);
              }}
              ariaLabel="面板请求态势地图，静态世界视图，只播放请求流星"
              className="h-full w-full"
            />
            <CometCanvas chart={chart} />
          </div>
        </Block>

        <div className="order-2 flex min-h-0 flex-col gap-2.5 lg:gap-3">
          <Block
            title="被攻击接口"
            icon={<ShieldAlert size={13} />}
            className="min-h-[340px] lg:min-h-0 lg:flex-1"
            aside={<span className="text-[10.5px] whitespace-nowrap text-ink-faint">按命中滚动排序</span>}
          >
            <ul className="flex min-h-0 flex-1 flex-col justify-between gap-3 overflow-y-auto pr-1 [scrollbar-color:rgba(255,255,255,0.14)_transparent] [scrollbar-width:thin]">
              {endpoints.map((item) => (
                <li key={item.path} className="min-w-0 shrink-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink" title={item.path}>
                      {item.path}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-[5px] border px-1.5 py-0.5 text-[10px] leading-none whitespace-nowrap",
                        tagTone[item.tone],
                      )}
                    >
                      {item.type}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <span
                        className="block h-full rounded-full transition-[width] duration-500"
                        style={{
                          width: `${Math.max(4, (item.hits / maxEndpoint) * 100)}%`,
                          backgroundColor:
                            item.tone === "rose" ? "#f87171" : item.tone === "amber" ? "#fbbf24" : "#60a5fa",
                        }}
                      />
                    </span>
                    <span className="w-9 shrink-0 text-right text-[10.5px] text-ink-faint tabular-nums">
                      {item.hits.toLocaleString("zh-CN")}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </Block>

          <Block title="TOP 攻击来源" icon={<Activity size={13} />} className="shrink-0">
            <ul className="flex flex-col gap-2">
              {origins.map((item) => (
                <li key={item.name} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[11.5px] text-ink-muted">{item.name}</span>
                    <span className="shrink-0 text-[11px] text-ink-faint tabular-nums">
                      {Math.round(item.share * 100)}%
                    </span>
                  </div>
                  <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,rgba(248,113,113,0.45),rgba(248,113,113,0.9))]"
                      style={{ width: `${item.share * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Block>
        </div>
      </div>
    </div>
  );
}