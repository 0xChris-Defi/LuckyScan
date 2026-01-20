/**
 * 迷你价格图表组件
 * 显示24小时价格趋势，并标注最高点和最低点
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
    
    // 计算变异系数(CV)来衡量波动性
    const mean = priceValues.reduce((sum, p) => sum + p, 0) / priceValues.length;
    const variance = priceValues.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / priceValues.length;
    const stdDev = Math.sqrt(variance);
    const cv = (stdDev / mean) * 100; // 变异系数（百分比）
    
    // 根据CV动态计算张力系数
    let tension: number;
    if (cv < 5) {
      tension = 0.5;  // 极低波动：非常平滑
    } else if (cv < 15) {
      tension = 0.4;  // 低波动：较平滑
    } else if (cv < 30) {
      tension = 0.3;  // 中等波动：平衡
    } else if (cv < 50) {
      tension = 0.2;  // 高波动：保留更多细节
    } else {
      tension = 0.1;  // 极高波动：几乎保留原始形状
    }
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

    // 生成SVG路径字符串（使用贝塞尔曲线平滑，张力系数根据波动性动态调整）
    let pathData = `M ${points[0].x},${points[0].y}`;
    
    for (let i = 0; i < points.length - 1; i++) {
      const current = points[i];
      const next = points[i + 1];
      
      // 计算控制点（使用Catmull-Rom样条曲线，张力系数根据CV动态调整）
      const cp1x = current.x + (next.x - current.x) * tension;
      const cp1y = current.y;
      const cp2x = next.x - (next.x - current.x) * tension;
      const cp2y = next.y;
      
      // 使用三次贝塞尔曲线
      pathData += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${next.x},${next.y}`;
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
      cv,
      tension,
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
