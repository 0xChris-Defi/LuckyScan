/**
 * 价格图表组件 - 使用recharts绘制简洁的折线图
 * 显示24小时价格走势，标注最高点和最低点
 */

import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
} from 'recharts';
import { format } from 'date-fns';

interface PriceChartProps {
  prices: [number, number][]; // [timestamp, price]
  className?: string;
}

export default function PriceChart({ prices, className = '' }: PriceChartProps) {
  const chartData = useMemo(() => {
    if (!prices || prices.length === 0) {
      return null;
    }

    // 转换数据格式
    const data = prices.map(([timestamp, price]) => ({
      timestamp,
      price,
      time: format(new Date(timestamp), 'HH:mm'),
    }));

    // 计算最高点和最低点
    const priceValues = prices.map(([_, price]) => price);
    const maxPrice = Math.max(...priceValues);
    const minPrice = Math.min(...priceValues);
    
    const maxIndex = priceValues.indexOf(maxPrice);
    const minIndex = priceValues.indexOf(minPrice);

    // 计算24小时涨跌幅
    const firstPrice = priceValues[0];
    const lastPrice = priceValues[priceValues.length - 1];
    const priceChange = ((lastPrice - firstPrice) / firstPrice) * 100;
    const isPositive = priceChange >= 0;

    return {
      data,
      maxPoint: data[maxIndex],
      minPoint: data[minIndex],
      priceChange,
      isPositive,
      maxPrice,
      minPrice,
      currentPrice: lastPrice,
    };
  }, [prices]);

  if (!chartData) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <span className="text-muted-foreground">暂无价格数据</span>
      </div>
    );
  }

  const { data, maxPoint, minPoint, priceChange, isPositive, currentPrice } = chartData;

  return (
    <div className={`${className}`}>
      {/* 价格信息头部 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl font-bold">${currentPrice.toFixed(6)}</div>
          <div className={`text-sm font-medium ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
            {isPositive ? '+' : ''}
            {priceChange.toFixed(2)}% (24h)
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          <div>最高: ${maxPoint.price.toFixed(6)}</div>
          <div>最低: ${minPoint.price.toFixed(6)}</div>
        </div>
      </div>

      {/* 图表 */}
      <ResponsiveContainer width="100%" height={300}>
        <LineChart
          data={data}
          margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis
            dataKey="time"
            stroke="#888"
            tick={{ fill: '#888', fontSize: 12 }}
            tickLine={{ stroke: '#888' }}
          />
          <YAxis
            domain={['dataMin - 0.00001', 'dataMax + 0.00001']}
            stroke="#888"
            tick={{ fill: '#888', fontSize: 12 }}
            tickLine={{ stroke: '#888' }}
            tickFormatter={(value) => value.toFixed(6)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1a1a1a',
              border: '1px solid #333',
              borderRadius: '8px',
              color: '#fff',
            }}
            labelStyle={{ color: '#888' }}
            formatter={(value: number) => [`$${value.toFixed(6)}`, '价格']}
          />
          
          {/* 价格折线 */}
          <Line
            type="monotone"
            dataKey="price"
            stroke={isPositive ? '#10b981' : '#ef4444'}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6 }}
          />

          {/* 最高点标记 */}
          <ReferenceDot
            x={maxPoint.time}
            y={maxPoint.price}
            r={6}
            fill="#10b981"
            stroke="#fff"
            strokeWidth={2}
          />

          {/* 最低点标记 */}
          <ReferenceDot
            x={minPoint.time}
            y={minPoint.price}
            r={6}
            fill="#ef4444"
            stroke="#fff"
            strokeWidth={2}
          />
        </LineChart>
      </ResponsiveContainer>

      {/* 图例说明 */}
      <div className="flex items-center justify-center gap-6 mt-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-400"></div>
          <span>最高点</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-400"></div>
          <span>最低点</span>
        </div>
      </div>
    </div>
  );
}
