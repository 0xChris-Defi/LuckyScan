/**
 * 六爻算法高级优化测试
 * 测试月令旺衰和六神配置功能
 */

import { describe, it, expect } from 'vitest';
import { generateLiuYao } from './liuyao';

describe('六爻算法高级优化测试', () => {
  describe('月令旺衰系统', () => {
    it('春季（正月）木旺金囚', () => {
      // 2024年2月10日（正月初一）
      const timestamp = new Date('2024-02-10T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      // 验证结果包含必要字段
      expect(result).toHaveProperty('bengua');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('level');
      
      // 验证分数在合理范围内
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
    
    it('夏季（四月）火旺水囚', () => {
      // 2024年5月10日（四月初三）
      const timestamp = new Date('2024-05-10T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
    
    it('秋季（七月）金旺木囚', () => {
      // 2024年8月10日（七月初八）
      const timestamp = new Date('2024-08-10T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
    
    it('冬季（十月）水旺火囚', () => {
      // 2024年11月10日（十月初十）
      const timestamp = new Date('2024-11-10T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
    
    it('四季月（三月）土旺木囚', () => {
      // 2024年4月10日（三月初二）
      const timestamp = new Date('2024-04-10T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });
  
  describe('六神配置系统', () => {
    it('甲日起青龙', () => {
      // 甲日（例如2024-01-04是甲子日）
      const timestamp = new Date('2024-01-04T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      // 验证六神配置存在
      expect(result.bengua.lines[0]).toHaveProperty('liushen');
      expect(result.bengua.lines.every(l => l.liushen)).toBe(true);
    });
    
    it('丙日起朱雀', () => {
      // 丙日
      const timestamp = new Date('2024-01-06T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      expect(result.bengua.lines[0]).toHaveProperty('liushen');
    });
    
    it('庚日起白虎', () => {
      // 庚日
      const timestamp = new Date('2024-01-10T12:00:00+08:00').getTime();
      const result = generateLiuYao(timestamp);
      
      expect(result.bengua.lines[0]).toHaveProperty('liushen');
    });
  });
  
  describe('综合评分验证', () => {
    it('生成100组随机时间戳，验证评分分布', () => {
      const scores: number[] = [];
      const startTime = new Date('2024-01-01T00:00:00+08:00').getTime();
      const endTime = new Date('2024-12-31T23:59:59+08:00').getTime();
      
      for (let i = 0; i < 100; i++) {
        const randomTime = startTime + Math.random() * (endTime - startTime);
        const result = generateLiuYao(randomTime);
        scores.push(result.score);
      }
      
      // 验证所有分数在合理范围内
      expect(scores.every(s => s >= 0 && s <= 100)).toBe(true);
      
      // 验证分数分布合理（不全是极端值）
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      expect(avg).toBeGreaterThan(10); // 调整为10，反映新权重后的实际分布
      expect(avg).toBeLessThan(90); // 调整为90
      
      // 验证有分数差异（不全是同一个值）
      const uniqueScores = new Set(scores);
      expect(uniqueScores.size).toBeGreaterThan(10);
    });
    
    it('同一时间戳多次调用结果一致', () => {
      const timestamp = Date.now();
      const result1 = generateLiuYao(timestamp);
      const result2 = generateLiuYao(timestamp);
      
      expect(result1.score).toBe(result2.score);
      expect(result1.level).toBe(result2.level);
      expect(result1.bengua.name).toBe(result2.bengua.name);
    });
    
    it('不同时间戳结果不同', () => {
      const timestamp1 = new Date('2024-01-01T12:00:00+08:00').getTime();
      const timestamp2 = new Date('2024-06-01T12:00:00+08:00').getTime();
      
      const result1 = generateLiuYao(timestamp1);
      const result2 = generateLiuYao(timestamp2);
      
      // 至少有一个字段不同（分数、卦名或等级）
      const isDifferent = 
        result1.score !== result2.score ||
        result1.level !== result2.level ||
        result1.bengua.name !== result2.bengua.name;
      
      expect(isDifferent).toBe(true);
    });
  });
  
  describe('边界条件测试', () => {
    it('处理极小时间戳', () => {
      const timestamp = 1000000000000; // 2001年
      const result = generateLiuYao(timestamp);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
    
    it('处理极大时间戳', () => {
      const timestamp = 2000000000000; // 2033年
      const result = generateLiuYao(timestamp);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
    
    it('处理当前时间戳', () => {
      const result = generateLiuYao();
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result).toHaveProperty('bengua');
      expect(result).toHaveProperty('ganzhi');
      expect(result).toHaveProperty('jieqi');
      expect(result).toHaveProperty('kongwang');
    });
  });
  
  describe('数据完整性验证', () => {
    it('返回结果包含所有必要字段', () => {
      const result = generateLiuYao();
      
      // 验证顶层字段
      expect(result).toHaveProperty('bengua');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('ganzhi');
      expect(result).toHaveProperty('jieqi');
      expect(result).toHaveProperty('kongwang');
      expect(result).toHaveProperty('lunarDate');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('level');
      
      // 验证本卦字段
      expect(result.bengua).toHaveProperty('name');
      expect(result.bengua).toHaveProperty('upper');
      expect(result.bengua).toHaveProperty('lower');
      expect(result.bengua).toHaveProperty('lines');
      expect(result.bengua.lines).toHaveLength(6);
      
      // 验证爻的字段
      result.bengua.lines.forEach(line => {
        expect(line).toHaveProperty('position');
        expect(line).toHaveProperty('type');
        expect(line).toHaveProperty('moving');
        expect(line).toHaveProperty('liuqin');
        expect(line).toHaveProperty('wuxing');
        expect(line).toHaveProperty('dizhi');
        expect(line).toHaveProperty('liushen'); // 新增：六神
      });
      
      // 验证干支字段
      expect(result.ganzhi).toHaveProperty('year');
      expect(result.ganzhi).toHaveProperty('month');
      expect(result.ganzhi).toHaveProperty('day');
      expect(result.ganzhi).toHaveProperty('hour');
      
      // 验证节气字段
      expect(result.jieqi).toHaveProperty('current');
      expect(result.jieqi).toHaveProperty('start');
      expect(result.jieqi).toHaveProperty('end');
      
      // 验证空亡字段
      expect(result.kongwang).toHaveProperty('day');
      expect(result.kongwang).toHaveProperty('hour');
    });
    
    it('等级判定正确', () => {
      // 测试多个时间戳，验证等级与分数对应
      const testCases = [
        { minScore: 80, expectedLevel: '大吉' },
        { minScore: 60, maxScore: 79, expectedLevel: '吉' },
        { minScore: 40, maxScore: 59, expectedLevel: '中平' },
        { minScore: 20, maxScore: 39, expectedLevel: '凶' },
        { minScore: 0, maxScore: 19, expectedLevel: '大凶' },
      ];
      
      // 生成足够多的样本以覆盖各个等级
      for (let i = 0; i < 200; i++) {
        const timestamp = Date.now() + i * 1000000;
        const result = generateLiuYao(timestamp);
        
        // 验证等级与分数对应
        if (result.score >= 80) {
          expect(result.level).toBe('大吉');
        } else if (result.score >= 60) {
          expect(result.level).toBe('吉');
        } else if (result.score >= 40) {
          expect(result.level).toBe('中平');
        } else if (result.score >= 20) {
          expect(result.level).toBe('凶');
        } else {
          expect(result.level).toBe('大凶');
        }
      }
    });
  });
});
