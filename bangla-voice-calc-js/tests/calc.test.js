import test from 'node:test';
import assert from 'node:assert/strict';
import { bnTextToNumber } from '../public/js/normalizer.js';
import { parseVoiceInput } from '../public/js/parser.js';
import { calculateWithProfile } from '../public/js/engine.js';
import { DEFAULT_PROFILES } from '../public/js/data.js';

test('bnTextToNumber converts Bangla words and digits', () => {
  assert.equal(bnTextToNumber('দুই লাখ বিশ হাজার'), 220000);
  assert.equal(bnTextToNumber('পাঁচ লাখ'), 500000);
  assert.equal(bnTextToNumber('তিনশ আটাশি'), 388);
  assert.equal(bnTextToNumber('সাড়ে পাঁচ পার্সেন্ট'), 5.5);
  assert.equal(bnTextToNumber('সাড়ে সাত'), 7.5);
  assert.equal(bnTextToNumber('আড়াই লাখ'), 250000);
  assert.equal(bnTextToNumber('২২০০০০'), 220000);
});

test('parseVoiceInput extracts saf kabla variables', () => {
  const sentence = 'মূল্য পাঁচ লাখ, স্ট্যাম্প একশো, রেজিফিস তিনশ আটাশি, উৎসকর পঞ্চাশ হাজার টাকা, খরচ ছয়শ টাকা';
  const parsed = parseVoiceInput(sentence);
  assert.equal(parsed.variables['মূল্য'], 500000);
  assert.equal(parsed.variables['স্ট্যাম্প'], 100);
  assert.equal(parsed.variables['রেজিফিস'], 388);
  assert.equal(parsed.variables['উৎসকর'], 50000);
  assert.equal(parsed.variables['খরচ'], 600);
});

test('calculateWithProfile computes total accurately', () => {
  const profile = DEFAULT_PROFILES.find(p => p.id === 'saf_kabla_urban');
  const sentence = 'মূল্য পাঁচ লাখ, স্ট্যাম্প একশো, রেজিফিস তিনশ আটাশি, উৎসকর পঞ্চাশ হাজার টাকা, খরচ ছয়শ টাকা';
  const parsed = parseVoiceInput(sentence);
  const result = calculateWithProfile(parsed, profile);
  assert.equal(result.total, 78388);
  assert.equal(result.breakdown.length, 5);
});
