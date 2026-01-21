/**
 * 迷你价格图表组件
 * 显示24小时价格趋势，并标注最高点和最低点
 * 使用移动平均+插值+Cardinal Spline实现超平滑曲线
 * 支持自适应父容器宽度
 */

import React, { useMemo, useRef, useEffect, useState } from 'react';

interface MiniPriceChartProps {
  prices: [number, number][]; // [timestamp, price]
  height?: number;
  className?: string;
}

/**
 * 简单移动平均（SMA）平滑数据
 * @param data 原始数据点
 * @param windowSize 窗口大小（默认3）
 */
function smoothData(data: { x: number; y: number; price: number }[], windowSize: number = 3): { x: number; y: number; price: number }[] {
  if (data.length < windowSize) return data;
  
  const smoothed: { x: number; y: number; price: number }[] = [];
  const halfWindow = Math.floor(windowSize / 2);
  
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(data.length, i + halfWindow + 1);
    const window = data.slice(start, end);
    
    const avgY = window.reduce((sum, p) => sum + p.y, 0) / window.length;
    const avgPrice = window.reduce((sum, p) => sum + p.price, 0) / window.length;
    
    smoothed.push({
      x: data[i].x,
      y: avgY,
      price: avgPrice,
    });
  }
  
  return smoothed;
}

/**
 * 线性插值增加数据点密度
 * @param data 原始数据点
 * @param targetCount 目标数据点数量
 */
function interpolateData(data: { x: number; y: number; price: number }[], targetCount: number): { x: number; y: number; price: number }[] {
  if (data.length >= targetCount || data.length < 2) return data;
  
  const interpolated: { x: number; y: number; price: number }[] = [];
  const ratio = (data.length - 1) / (targetCount - 1);
  
  for (let i = 0; i < targetCount; i++) {
    const index = i * ratio;
    const lowerIndex = Math.floor(index);
    const upperIndex = Math.min(Math.ceil(index), data.length - 1);
    const fraction = index - lowerIndex;
    
    if (lowerIndex === upperIndex) {
      interpolated.push(data[lowerIndex]);
    } else {
      const lower = data[lowerIndex];
      const upper = data[upperIndex];
      
      interpolated.push({
        x: lower.x + (upper.x - lower.x) * fraction,
        y: lower.y + (upper.y - lower.y) * fraction,
        price: lower.price + (upper.price - lower.price) * fraction,
      });
    }
  }
  
  return interpolated;
}

export default function MiniPriceChart({
  prices,
  height = 40,
  className = '',
}: MiniPriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(200); // 默认宽度

  // 监听容器宽度变化
  useEffect(() => {
    if (!containerRef.current) return;

    const updateWidth = () => {
      if (containerRef.current) {
        setWidth(containerRef.current.offsetWidth);
      }
    };

    // 初始化宽度
    updateWidth();

    // 监听窗口大小变化
    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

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

    // 生成原始SVG路径点
    const rawPoints = prices.map(([_, price], index) => {
      const x = (index / (prices.length - 1)) * width;
      const y = height - ((price - minPrice) / priceRange) * height;
      return { x, y, price };
    });

    // 步骤1：移动平均平滑（3点窗口）
    const smoothedPoints = smoothData(rawPoints, 3);
    
    // 步骤2：插值增加数据点密度（目标150点）
    const targetPointCount = Math.max(150, rawPoints.length);
    const interpolatedPoints = interpolateData(smoothedPoints, targetPointCount);

    // 使用Cardinal Spline算法生成超平滑曲线
    // 张力系数设置为0.05，实现极致平滑效果
    const tension = 0.05;
    
    let pathData = `M ${interpolatedPoints[0].x},${interpolatedPoints[0].y}`;
    
    for (let i = 0; i < interpolatedPoints.length - 1; i++) {
      const p0 = interpolatedPoints[Math.max(0, i - 1)];
      const p1 = interpolatedPoints[i];
      const p2 = interpolatedPoints[i + 1];
      const p3 = interpolatedPoints[Math.min(interpolatedPoints.length - 1, i + 2)];
      
      // Cardinal Spline控制点计算
      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = p1.y + (p2.y - p0.y) * tension;
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = p2.y - (p3.y - p1.y) * tension;
      
      // 使用三次贝塞尔曲线
      pathData += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
    }

    return {
      pathData,
      points: rawPoints, // 使用原始点位置标记最高/最低点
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
        ref={containerRef}
        className={`flex items-center justify-center w-full ${className}`}
        style={{ height }}
      >
        <span className="text-xs text-muted-foreground">无数据</span>
      </div>
    );
  }

  const { pathData, points, maxIndex, minIndex, priceChange, isPositive } =
    chartData;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`} style={{ height }}>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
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
          vectorEffect="non-scaling-stroke"
        />

        {/* 最高点标记 */}
        <circle
          cx={points[maxIndex].x}
          cy={points[maxIndex].y}
          r="2.5"
          fill="#10b981"
          stroke="#fff"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />

        {/* 最低点标记 */}
        <circle
          cx={points[minIndex].x}
          cy={points[minIndex].y}
          r="2.5"
          fill="#ef4444"
          stroke="#fff"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
