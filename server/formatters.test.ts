/**
 * Tests for formatting utility functions
 */

import { describe, it, expect } from 'vitest';
import { formatMarketCap, formatHolderCount, formatNumberWithCommas } from '../shared/formatters';

describe('formatMarketCap', () => {
  it('should format thousands with K suffix', () => {
    expect(formatMarketCap(65000)).toBe('65K');
    expect(formatMarketCap(323000)).toBe('323K');
    expect(formatMarketCap(1500)).toBe('1.5K');
  });

  it('should format millions with M suffix', () => {
    expect(formatMarketCap(3500000)).toBe('3.5M');
    expect(formatMarketCap(12000000)).toBe('12M');
    expect(formatMarketCap(500000000)).toBe('500M');
  });

  it('should format billions with B suffix', () => {
    expect(formatMarketCap(1200000000)).toBe('1.2B');
    expect(formatMarketCap(5000000000)).toBe('5B');
    expect(formatMarketCap(12345678900)).toBe('12.3B');
  });

  it('should remove trailing zeros', () => {
    expect(formatMarketCap(1000000)).toBe('1M'); // Not "1.0M"
    expect(formatMarketCap(2500000)).toBe('2.5M');
    expect(formatMarketCap(3000000000)).toBe('3B'); // Not "3.0B"
  });

  it('should handle edge cases', () => {
    expect(formatMarketCap(0)).toBe('0');
    expect(formatMarketCap(999)).toBe('999');
    expect(formatMarketCap(NaN)).toBe('N/A');
    expect(formatMarketCap(Infinity)).toBe('N/A');
  });

  it('should handle negative values', () => {
    expect(formatMarketCap(-65000)).toBe('-65K');
    expect(formatMarketCap(-3500000)).toBe('-3.5M');
  });
});

describe('formatHolderCount', () => {
  it('should round to integer and add commas', () => {
    expect(formatHolderCount(1234.56)).toBe('1,235');
    expect(formatHolderCount(5741787)).toBe('5,741,787');
    expect(formatHolderCount(999)).toBe('999');
  });

  it('should handle edge cases', () => {
    expect(formatHolderCount(0)).toBe('0');
    expect(formatHolderCount(NaN)).toBe('N/A');
    expect(formatHolderCount(Infinity)).toBe('N/A');
  });
});

describe('formatNumberWithCommas', () => {
  it('should add thousands separators', () => {
    expect(formatNumberWithCommas(1234)).toBe('1,234');
    expect(formatNumberWithCommas(1234567)).toBe('1,234,567');
    expect(formatNumberWithCommas(999)).toBe('999');
  });

  it('should handle edge cases', () => {
    expect(formatNumberWithCommas(0)).toBe('0');
    expect(formatNumberWithCommas(NaN)).toBe('N/A');
    expect(formatNumberWithCommas(Infinity)).toBe('N/A');
  });
});
