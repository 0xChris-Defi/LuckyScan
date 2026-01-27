import { Solar } from 'lunar-typescript';

// 测试时间：2026-01-18 03:58:00
const testDate = new Date(2026, 0, 18, 3, 58, 0);
console.log('测试时间:', testDate.toString());
console.log('时间戳:', testDate.getTime());

const solar = Solar.fromYmdHms(
  testDate.getFullYear(),
  testDate.getMonth() + 1,
  testDate.getDate(),
  testDate.getHours(),
  testDate.getMinutes(),
  testDate.getSeconds()
);

const lunar = solar.getLunar();

console.log('\n=== lunar-typescript 计算结果 ===');
console.log('年干支:', lunar.getYearInGanZhi());
console.log('月干支:', lunar.getMonthInGanZhi());
console.log('日干支:', lunar.getDayInGanZhi());
console.log('时干支:', lunar.getTimeInGanZhi());

console.log('\n=== 用户报告的正确结果 ===');
console.log('年干支: 乙巳');
console.log('月干支: 己丑');
console.log('日干支: 壬辰');
console.log('时干支: 壬寅');

console.log('\n=== 当前显示的错误结果 ===');
console.log('月干支: 己丑');
console.log('日干支: 辛卯');
console.log('时干支: 乙未');
