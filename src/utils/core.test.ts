import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { GACommonData, GateMeta, OfficialSyllabusData, PaperDataset } from '../types';
import { classifyTimeBucket, computeDaysLeft, generateAdaptiveSchedule, selectTopicsForSchedule } from './scheduler';
import { computeProgressStats, computeSyllabusProgress } from './progress';
import { buildTemplatePaperDataset, computeTwoPaperDeduplication } from './branchDefaults';
import { parseImportedProgressJson, updateStreakOnCompletion } from './storage';
import { buildYouTubeQueryText, buildYouTubeSearchUrl } from './youtube';
import { detectInstallEnvironment, findApkAssetUrl, isInstalledAppContext } from './pwa';
import { isNewerVersion } from './appVersion';

const meta: GateMeta = JSON.parse(fs.readFileSync(path.resolve('public/data/gate2027_meta.json'), 'utf8'));
const csData: PaperDataset = JSON.parse(fs.readFileSync(path.resolve('public/data/papers/cs.json'), 'utf8'));
const gaData: GACommonData = JSON.parse(fs.readFileSync(path.resolve('public/data/ga_common.json'), 'utf8'));
const csSyllabus: OfficialSyllabusData = JSON.parse(fs.readFileSync(path.resolve('public/data/cs_syllabus_2027.json'), 'utf8'));

test('dataset integrity: 30 GATE 2027 papers and 60 CS subtopics with exact level counts', () => {
  assert.equal(meta.papers.length, 30);
  assert.equal(csData.topics.length, 60);
  assert.equal(csData.topics.filter((t) => t.level === 'L1').length, 22);
  assert.equal(csData.topics.filter((t) => t.level === 'L2').length, 21);
  assert.equal(csData.topics.filter((t) => t.level === 'L3').length, 11);
  assert.equal(csData.topics.filter((t) => t.level === 'L4').length, 6);
  assert.equal(csData.topics.filter((t) => t.level === 'L5').length, 0);
  assert.equal(csData.topics.filter((t) => t.recent8of8).length, 11);
  assert.equal(csData.topics.filter((t) => t.retired).length, 3);
});

test('time bucket classification handles all 4 adaptive regimes', () => {
  assert.equal(classifyTimeBucket(7).bucket, 'emergency');
  assert.equal(classifyTimeBucket(21).bucket, 'emergency');
  assert.equal(classifyTimeBucket(42).bucket, 'short');
  assert.equal(classifyTimeBucket(90).bucket, 'medium');
  assert.equal(classifyTimeBucket(180).bucket, 'long');
});

test('emergency crunch scheduler excludes L3, L4, cooling, and retired topics', () => {
  const { selected } = selectTopicsForSchedule(csData.topics, 'emergency', 'safe', false);
  assert.ok(selected.length > 0);
  assert.equal(selected.some((t) => t.retired), false);
  assert.equal(selected.some((t) => t.level === 'L3' || t.level === 'L4'), false);
  assert.equal(selected.filter((t) => t.recent8of8).length, 11);
});

test('generateAdaptiveSchedule rebalances remaining hours when topic is completed', () => {
  const now = new Date('2026-12-26T00:00:00');
  const base = generateAdaptiveSchedule({
    dataset: csData,
    gaData,
    targetDateIso: '2027-02-06',
    dailyHours: 5,
    targetMode: 'safe',
    prepLevel: 'intermediate',
    showRetired: false,
    completedTopicIds: {},
    completedGaIds: {},
    now,
  });
  const after = generateAdaptiveSchedule({
    dataset: csData,
    gaData,
    targetDateIso: '2027-02-06',
    dailyHours: 5,
    targetMode: 'safe',
    prepLevel: 'intermediate',
    showRetired: false,
    completedTopicIds: { 'cs-1': true, 'cs-2': true },
    completedGaIds: {},
    now,
  });
  assert.equal(base.daysLeft, 42);
  assert.equal(base.bucket, 'short');
  assert.ok(after.remainingWorkHours < base.remainingWorkHours);
});

test('progress stats exclude retired topics from active denominator', () => {
  const stats = computeProgressStats(csData, gaData, { 'cs-1': true, 'cs-56': true }, { 'ga-v-1': true });
  assert.equal(stats.activeTotal, 57);
  assert.equal(stats.retiredCount, 3);
  assert.equal(stats.activeDone, 1);
  assert.equal(stats.gaDone, 1);
  assert.ok(stats.mustDoTotal >= 22);
});

test('two-paper deduplication identifies shared GA and overlapping Maths', () => {
  const cs = meta.papers.find((p) => p.code === 'CS')!;
  const da = meta.papers.find((p) => p.code === 'DA')!;
  const xh = meta.papers.find((p) => p.code === 'XH')!;
  const csDa = computeTwoPaperDeduplication(cs, da);
  assert.equal(csDa.sharedSections.length, 2);
  const csXh = computeTwoPaperDeduplication(cs, xh);
  assert.equal(csXh.sharedSections.length, 1);
});

test('template generator keeps non-CS branches honest without fake PYQ stats', () => {
  const ra = meta.papers.find((p) => p.code === 'RA')!;
  const ds = buildTemplatePaperDataset(ra);
  assert.equal(ds.isVerified, false);
  assert.ok(ds.topics.every((t) => t.chancePct === 0 && t.hits === 0));
});

test('storage streak and JSON import validation work reliably', () => {
  assert.deepEqual(updateStreakOnCompletion(0, '', '2026-12-26'), { streakDays: 1, lastStudyDate: '2026-12-26' });
  assert.deepEqual(updateStreakOnCompletion(3, '2026-12-25', '2026-12-26'), { streakDays: 4, lastStudyDate: '2026-12-26' });
  assert.deepEqual(updateStreakOnCompletion(5, '2026-12-20', '2026-12-26'), { streakDays: 1, lastStudyDate: '2026-12-26' });
  const bad = parseImportedProgressJson('not json');
  assert.equal(bad.ok, false);
  const good = parseImportedProgressJson(JSON.stringify({ state: { primaryBranch: 'DA', dailyHours: 6, completedTopicIds: { 'cs-1': true } } }));
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.state.primaryBranch, 'DA');
    assert.equal(good.state.dailyHours, 6);
  }
});

test('youtube query generator strips parenthetical channel notes cleanly', () => {
  const q = buildYouTubeQueryText('Syllogism', 'Piyush Varshney Sir (100/50 & Venn)');
  assert.equal(q, 'Syllogism by Piyush Varshney Sir basic playlist');
  assert.ok(buildYouTubeSearchUrl('Syllogism', 'Piyush Varshney Sir (100/50 & Venn)').startsWith('https://www.youtube.com/results?search_query='));
});

test('computeDaysLeft never returns zero or negative', () => {
  assert.equal(computeDaysLeft('2020-01-01', new Date('2026-12-26T00:00:00')), 1);
});

test('official CS 2027 syllabus has 10 sections, unique micro-topic IDs, and revision markers', () => {
  assert.equal(csSyllabus.code, 'CS');
  assert.equal(csSyllabus.sections.length, 10);
  const allIds = csSyllabus.sections.flatMap((s) => s.units.flatMap((u) => u.items.map((i) => i.id)));
  assert.ok(allIds.length > 50);
  assert.equal(new Set(allIds).size, allIds.length);
  const revisedNums = csSyllabus.sections.filter((s) => s.status2027 !== 'unchanged').map((s) => s.number);
  assert.deepEqual(revisedNums, [2, 3, 10]);
  assert.equal(csSyllabus.sections.find((s) => s.number === 2)?.status2027, 'rewritten');
  assert.equal(csSyllabus.sections.find((s) => s.number === 3)?.status2027, 'rewritten');
  assert.equal(csSyllabus.sections.find((s) => s.number === 10)?.status2027, 'trimmed');
  const totalTechMarks = csSyllabus.sections.reduce((acc, s) => acc + (s.weightageMarks ?? 0), 0);
  assert.equal(totalTechMarks, 85);
  for (const sec of csSyllabus.sections) {
    assert.ok((sec.weightageMarks ?? 0) > 0 && Boolean(sec.weightageRange));
    assert.ok(Array.isArray(sec.teachers) && sec.teachers.length >= 5, `Section ${sec.number} (${sec.title}) must have at least 5 teachers`);
    for (const t of sec.teachers!) {
      assert.ok(t.name.trim().length > 0 && t.channel.trim().length > 0 && t.focus.trim().length > 0);
    }
  }
});

test('detectInstallEnvironment identifies Android, iOS, in-app browsers, and iframes', () => {
  const androidChrome = detectInstallEnvironment(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
    false
  );
  assert.equal(androidChrome.isAndroid, true);
  assert.equal(androidChrome.isIOS, false);
  assert.equal(androidChrome.isInAppBrowser, false);
  assert.equal(androidChrome.isInIframe, false);

  const iosSafari = detectInstallEnvironment(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1',
    false
  );
  assert.equal(iosSafari.isIOS, true);
  assert.equal(iosSafari.isAndroid, false);
  assert.equal(iosSafari.isInAppBrowser, false);

  const igAndroid = detectInstallEnvironment(
    'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Instagram 320.0.0 Mobile Safari/537.36',
    true
  );
  assert.equal(igAndroid.isInAppBrowser, true);
  assert.equal(igAndroid.isInIframe, true);
});

test('findApkAssetUrl extracts signed APK release link from GitHub API payloads', () => {
  assert.equal(findApkAssetUrl([]), null);
  assert.equal(findApkAssetUrl({ assets: [] }), null);
  assert.equal(
    findApkAssetUrl([
      {
        assets: [
          {
            name: 'GATE-CS.apk',
            browser_download_url: 'https://github.com/asvn-coder/gate-progress/releases/download/gate-cs-apk/GATE-CS.apk',
          },
        ],
      },
    ]),
    'https://github.com/asvn-coder/gate-progress/releases/download/gate-cs-apk/GATE-CS.apk'
  );
});

test('isInstalledAppContext hides install controls inside installed APK or PWA only', () => {
  assert.equal(
    isInstalledAppContext({
      isStandalone: false,
      userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/126.0 Mobile Safari/537.36',
      referrer: '',
      search: '',
    }),
    false
  );
  assert.equal(
    isInstalledAppContext({
      isStandalone: true,
      userAgent: 'Mozilla/5.0 Chrome/126.0',
      referrer: '',
      search: '',
    }),
    true
  );
  assert.equal(
    isInstalledAppContext({
      isStandalone: false,
      userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 GateCSApp/1.0',
      referrer: '',
      search: '',
    }),
    true
  );
  assert.equal(
    isInstalledAppContext({
      isStandalone: false,
      userAgent: 'Mozilla/5.0 Chrome/126.0',
      referrer: '',
      search: '?source=android-app',
    }),
    true
  );
});

test('computeSyllabusProgress aggregates section and overall CS syllabus completion accurately', () => {
  const firstTwoIds = csSyllabus.sections[0].units[0].items.slice(0, 2).map((i) => i.id);
  const completed: Record<string, boolean> = {};
  for (const id of firstTwoIds) completed[id] = true;
  const sp = computeSyllabusProgress(csSyllabus, completed);
  assert.ok(sp !== null);
  assert.equal(sp.done, 2);
  assert.equal(sp.sections.length, 10);
  assert.equal(sp.sections[0].done, 2);
  assert.ok(sp.pct >= 1);
});

test('isNewerVersion accurately compares release versions for in-app updates', () => {
  assert.equal(isNewerVersion('1.2.1', '1.2.0'), true);
  assert.equal(isNewerVersion('v1.3.0', '1.2.9'), true);
  assert.equal(isNewerVersion('1.2.0', '1.2.0'), false);
  assert.equal(isNewerVersion('1.1.9', '1.2.0'), false);
});
