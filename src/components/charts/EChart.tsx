import { cn } from "@/lib/cn";
import type { ChartOption } from "@/lib/echarts";
import type { EChartsType } from "echarts/core";
import { useEffect, useRef } from "react";

interface EChartEventParams {
  name?: string;
  componentType?: string;
  data?: unknown;
}

interface EChartProps {
  option: ChartOption;
  className?: string;
  ariaLabel?: string;
  onEvents?: Record<string, (params: EChartEventParams) => void>;
  /** 拿到实例后做命令式操作（如只挪地图视角而不重设整份 option，避免动画重头播） */
  onReady?: (chart: EChartsType) => void;
}

/**
 * ECharts 的薄封装：实例生命周期、尺寸自适应、按需绑定事件。
 * 入场过渡挂在 canvas 上（见 index.css 的 .chart-frame），
 * echarts 走动态加载，登录等不画图的页面不用背这份体积。
 */
export function EChart({ option, className, ariaLabel, onEvents, onReady }: EChartProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const pendingRef = useRef<ChartOption | null>(null);
  const eventsRef = useRef(onEvents);
  const readyRef = useRef(onReady);
  eventsRef.current = onEvents;
  readyRef.current = onReady;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let observer: ResizeObserver | undefined;

    void import("@/lib/echarts").then(({ echarts }) => {
      if (disposed) return;

      const chart = echarts.init(host, undefined, { renderer: "canvas" });
      chartRef.current = chart;

      for (const name of Object.keys(eventsRef.current ?? {})) {
        chart.on(name, (params) => eventsRef.current?.[name]?.(params as EChartEventParams));
      }

      if (pendingRef.current) {
        chart.setOption(pendingRef.current, { notMerge: true });
        pendingRef.current = null;
      }

      readyRef.current?.(chart);

      observer = new ResizeObserver(() => chart.resize());
      observer.observe(host);
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (chartRef.current) {
      // 数据点个数会随时间范围变化，整份重设比逐点插值更干净
      chartRef.current.setOption(option, { notMerge: true });
    } else {
      pendingRef.current = option;
    }
  }, [option]);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={ariaLabel}
      className={cn("chart-frame relative", className)}
    />
  );
}
