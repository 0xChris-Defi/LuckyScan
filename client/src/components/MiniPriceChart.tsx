/**
 * 迷你价格图表组件
 * 显示24小时价格趋势，并标注最高点和最低点
 * 使用Cardinal Spline算法实现超平滑曲线
 */

import React, { useMemo } from 'react';

interface MiniPriceChartProps {
  prices: [number, number][]; // [timestamp, price]
  width?: number;
  height?: number;
  className?: string;
}

export default function MiniPriceChart({
  prices,
  width = 120,
  height = 40,
  className = '',
}: MiniPriceChartProps) {
  const chartData = useMemo(() => {
    if (!prices || prices.length === 0) {
      return null;
    }

    // 提取价格数据
    const priceValues = prices.map(([_, price]) => price);
    
    const minPrice = Math.min(...priceValues);
    const maxPrice = Math.max(...priceValues);
    const priceRange = maxPrice - minPrice || 1; // 避免除以0

    // 找到最高点和最低点的索引
    const maxIndex = priceValues.indexOf(maxPrice);
    const minIndex = priceValues.indexOf(minPrice);

    // 计算24小时涨跌幅
    const firstPrice = priceValues[0];
    const lastPrice = priceValues[priceValues.length - 1];
    const priceChange = ((lastPrice - firstPrice) / firstPrice) * 100;
    const isPositive = priceChange >= 0;

    // 生成SVG路径点
    const points = prices.map(([_, price], index) => {
      const x = (index / (prices.length - 1)) * width;
      const y = height - ((price - minPrice) / priceRange) * height;
      return { x, y, price };
    });

    // 使用Cardinal Spline算法生成超平滑曲线
    // 张力系数设置为0.05，实现极致平滑效果
    const tension = 0.05;
    
    let pathData = `M ${points[0].x},${points[0].y}`;
    
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      
      // Cardinal Spline控制点计算
      // 使用前后点信息计算更精确的控制点
      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = p1.y + (p2.y - p0.y) * tension;
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = p2.y - (p3.y - p1.y) * tension;
      
      // 使用三次贝塞尔曲线
      pathData += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
    }

    return {
      pathData,
      points,
      maxIndex,
      minIndex,
      priceChange,
      isPositive,
      maxPrice,
      minPrice,
    };
  }, [prices, width, height]);

  if (!chartData) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        style={{ width, height }}
      >
        <span className="text-xs text-muted-foreground">无数据</span>
      </div>
    );
  }

  const { pathData, points, maxIndex, minIndex, priceChange, isPositive } =
    chartData;

  return (
    <div className={`relative ${className}`} style={{ width, height }}>
      <svg
        width={width}
        height={height}
        className="overflow-visible"
        style={{ display: 'block' }}
      >
        {/* 价格折线 */}
        <path
          d={pathData}
          fill="none"
          stroke={isPositive ? '#10b981' : '#ef4444'}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 最高点标记 */}
        <circle
          cx={points[maxIndex].x}
          cy={points[maxIndex].y}
          r="2.5"
          fill="#10b981"
          stroke="#fff"
          strokeWidth="1"
        />

        {/* 最低点标记 */}
        <circle
          cx={points[minIndex].x}
          cy={points[minIndex].y}
          r="2.5"
          fill="#ef4444"
          stroke="#fff"
          strokeWidth="1"
        />
      </svg>

      {/* 涨跌幅标签 */}
      <div
        className={`absolute top-0 right-0 text-[10px] font-medium px-1 py-0.5 rounded ${
          isPositive
            ? 'text-green-400 bg-green-400/10'
            : 'text-red-400 bg-red-400/10'
        }`}
      >
        {isPositive ? '+' : ''}
        {priceChange.toFixed(1)}%
      </div>
    </div>
  );
}
