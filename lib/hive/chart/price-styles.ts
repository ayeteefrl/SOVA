// Price styles Lightweight Charts has no series type for: candles whose width follows volume, and the
// shading of the HLC area.
import {
  customSeriesDefaultOptions,
  type CustomData,
  type CustomSeriesOptions,
  type CustomSeriesPricePlotValues,
  type ICustomSeriesPaneRenderer,
  type ICustomSeriesPaneView,
  type IChartApi,
  type ISeriesApi,
  type ISeriesPrimitive,
  type PaneRendererCustomData,
  type PriceToCoordinateConverter,
  type SeriesType,
  type Time,
  type WhitespaceData,
} from "lightweight-charts";
import type { CanvasRenderingTarget2D } from "fancy-canvas";

export type VolumeCandle = CustomData<Time> & { open: number; high: number; low: number; close: number; volume?: number; color?: string };
export type VolumeCandleOptions = CustomSeriesOptions & { upColor: string; downColor: string };

export class VolumeCandleSeries implements ICustomSeriesPaneView<Time, VolumeCandle, VolumeCandleOptions> {
  private data: PaneRendererCustomData<Time, VolumeCandle> | null = null;
  private opts: VolumeCandleOptions | null = null;

  priceValueBuilder(b: VolumeCandle): CustomSeriesPricePlotValues {
    return [b.high, b.low, b.close]; // the last value is the "current" one (price line, axis label)
  }
  isWhitespace(b: VolumeCandle | WhitespaceData<Time>): b is WhitespaceData<Time> {
    return (b as VolumeCandle).close === undefined;
  }
  defaultOptions(): VolumeCandleOptions {
    return { ...customSeriesDefaultOptions, upColor: "#089981", downColor: "#f23645" };
  }
  update(data: PaneRendererCustomData<Time, VolumeCandle>, options: VolumeCandleOptions) {
    this.data = data;
    this.opts = options;
  }
  renderer(): ICustomSeriesPaneRenderer {
    return { draw: (target: CanvasRenderingTarget2D, toY: PriceToCoordinateConverter) => this.draw(target, toY) };
  }

  private draw(target: CanvasRenderingTarget2D, toY: PriceToCoordinateConverter) {
    const data = this.data,
      opts = this.opts;
    if (!data?.visibleRange || !opts) return;
    const { bars, barSpacing, visibleRange } = data;
    let max = 0;
    for (let i = visibleRange.from; i < visibleRange.to; i++) max = Math.max(max, bars[i]?.originalData.volume || 0);
    target.useMediaCoordinateSpace(({ context }) => {
      for (let i = visibleRange.from; i < visibleRange.to; i++) {
        const bar = bars[i];
        if (!bar) continue;
        const b = bar.originalData;
        const o = toY(b.open),
          c = toY(b.close),
          h = toY(b.high),
          l = toY(b.low);
        if (o == null || c == null || h == null || l == null) continue;
        // The busiest visible bar fills its slot; quiet ones are slivers. No volume (indices) = plain candles.
        const share = max ? (b.volume || 0) / max : 0.7;
        const w = Math.max(1, barSpacing * 0.92 * Math.max(0.12, share));
        context.fillStyle = b.color || (b.close >= b.open ? opts.upColor : opts.downColor);
        context.fillRect(Math.round(bar.x) - 0.5, Math.min(h, l), 1, Math.abs(l - h));
        context.fillRect(bar.x - w / 2, Math.min(o, c), w, Math.max(1, Math.abs(c - o)));
      }
    });
  }
}

// Shades between high and close, and between close and low, behind the three lines of the HLC area.
export function hlcFill(chart: IChartApi, bars: () => { high: number; low: number; close: number }[], up: string, down: string): ISeriesPrimitive<Time> {
  let series: ISeriesApi<SeriesType> | null = null;
  const draw = (target: CanvasRenderingTarget2D) =>
    target.useMediaCoordinateSpace(({ context }) => {
      const range = chart.timeScale().getVisibleLogicalRange();
      if (!series || !range) return;
      const list = bars();
      const from = Math.max(0, Math.floor(range.from) - 1),
        to = Math.min(list.length - 1, Math.ceil(range.to) + 1);
      for (const [edge, color] of [["high", up], ["low", down]] as const) {
        const outer: [number, number][] = [],
          inner: [number, number][] = [];
        for (let i = from; i <= to; i++) {
          const x = chart.timeScale().logicalToCoordinate(i as never);
          const a = series.priceToCoordinate(list[i][edge]),
            b = series.priceToCoordinate(list[i].close);
          if (x == null || a == null || b == null) continue;
          outer.push([x, a]);
          inner.push([x, b]);
        }
        if (outer.length < 2) continue;
        context.beginPath();
        for (const [x, y] of outer) context.lineTo(x, y);
        for (const [x, y] of inner.reverse()) context.lineTo(x, y);
        context.closePath();
        context.fillStyle = color;
        context.fill();
      }
    });
  const view = { zOrder: () => "bottom" as const, renderer: () => ({ draw }) };
  return {
    attached: (p) => void (series = p.series as ISeriesApi<SeriesType>),
    detached: () => void (series = null),
    paneViews: () => [view],
  };
}
