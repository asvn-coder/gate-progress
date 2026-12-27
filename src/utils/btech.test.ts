import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { BTechDataset } from '../btechTypes';
import {
  buildBTechYouTubeUrl,
  classifyBTechUrgency,
  computeBTechOverallProgress,
  createDefaultBTechState,
  generateBTechSubjectPlan,
  getSubjectsForYear,
  migrateBTechState,
} from './btech';

const dataset: BTechDataset = JSON.parse(fs.readFileSync(path.resolve('public/data/btech_cse_aktu.json'), 'utf8'));

test('B.Tech dataset integrity: 47 subjects across 4 years (28 core, 17 elective, 2 non-credit), 5 units each, unique IDs, >=5 teachers, examSaver present', () => {
  assert.equal(dataset.subjects.length, 47);
  assert.equal(getSubjectsForYear(dataset, 1).length, 10);
  assert.equal(getSubjectsForYear(dataset, 2).length, 11);
  assert.equal(getSubjectsForYear(dataset, 3).length, 21);
  assert.equal(getSubjectsForYear(dataset, 4).length, 5);
  assert.equal(dataset.subjects.filter((s) => (s.category ?? 'core') === 'core').length, 28);
  assert.equal(dataset.subjects.filter((s) => s.category === 'elective').length, 17);
  assert.equal(dataset.subjects.filter((s) => s.category === 'non-credit').length, 2);

  const allTopicIds = new Set<string>();
  const allSaverIds = new Set<string>();

  for (const sub of dataset.subjects) {
    assert.equal(sub.units.length, 5, `${sub.code} must have exactly 5 units`);
    assert.ok(sub.teachers.length >= 5, `${sub.code} must have at least 5 teachers`);
    assert.ok(sub.examSaver.length >= 5, `${sub.code} must have at least 5 Exam Saver items`);

    for (const u of sub.units) {
      assert.ok(u.topics.length > 0, `${sub.code} unit ${u.number} must have topics`);
      for (const t of u.topics) {
        assert.equal(allTopicIds.has(t.id), false, `Duplicate topic ID: ${t.id}`);
        allTopicIds.add(t.id);
      }
    }

    for (const e of sub.examSaver) {
      assert.equal(allSaverIds.has(e.id), false, `Duplicate Exam Saver ID: ${e.id}`);
      allSaverIds.add(e.id);
    }
  }
});

test('B.Tech progress stays hidden until user adds subjects, then tracks only selected subjects', () => {
  const emptyState = createDefaultBTechState();
  const emptyProg = computeBTechOverallProgress(dataset, emptyState);
  assert.equal(emptyProg.hasSelectedSubjects, false);
  assert.equal(emptyProg.selectedCount, 0);
  assert.equal(emptyProg.bySubject.length, 0);

  const ds = dataset.subjects.find((s) => s.id === 'bcs301')!;
  const activeState = {
    ...emptyState,
    selectedSubjectIds: ['bcs301'],
    completedExamSaverIds: { [ds.examSaver[0].id]: true },
    completedTopicIds: { [ds.units[0].topics[0].id]: true },
  };
  const prog = computeBTechOverallProgress(dataset, activeState);
  assert.equal(prog.hasSelectedSubjects, true);
  assert.equal(prog.selectedCount, 1);
  assert.equal(prog.saverDone, 1);
  assert.equal(prog.unitDone, 1);
  assert.ok(prog.overallPct > 0);
});

test('B.Tech urgency classifier handles all 4 exam countdown tiers', () => {
  assert.equal(classifyBTechUrgency(1).urgency, 'emergency');
  assert.equal(classifyBTechUrgency(2).urgency, 'emergency');
  assert.equal(classifyBTechUrgency(5).urgency, 'urgent');
  assert.equal(classifyBTechUrgency(14).urgency, 'balanced');
  assert.equal(classifyBTechUrgency(35).urgency, 'full');
});

test('B.Tech planner restricts to Exam Saver when exam is <=2 days away and expands for 30 days', () => {
  const ds = dataset.subjects.find((s) => s.id === 'bcs301')!;
  const now = new Date('2026-12-27T00:00:00');
  const nearState = {
    ...createDefaultBTechState(),
    selectedSubjectIds: ['bcs301'],
    subjectExamDates: { bcs301: '2026-12-29' },
  };
  const nearPlan = generateBTechSubjectPlan(ds, nearState, now);
  assert.equal(nearPlan.daysLeft, 2);
  assert.equal(nearPlan.urgency, 'emergency');
  assert.equal(nearPlan.recommendedCount, ds.examSaver.length);
  assert.ok(nearPlan.days.every((d) => d.items.every((i) => i.kind === 'saver')));

  const farState = {
    ...createDefaultBTechState(),
    selectedSubjectIds: ['bcs301'],
    subjectQuickDays: { bcs301: 30 },
  };
  const farPlan = generateBTechSubjectPlan(ds, farState, now);
  assert.equal(farPlan.urgency, 'full');
  assert.ok(farPlan.recommendedCount > nearPlan.recommendedCount);
});

test('B.Tech state migration handles invalid data safely and YouTube URL builder encodes properly', () => {
  const clean = migrateBTechState({ selectedYear: 99, selectedSubjectIds: ['bcs301', '', 'bcs301'], dailyHours: 999 });
  assert.equal(clean.selectedYear, 1);
  assert.deepEqual(clean.selectedSubjectIds, ['bcs301']);
  assert.equal(clean.dailyHours, 14);
  const url = buildBTechYouTubeUrl('Data Structures', "Jenny's Lectures CS IT", 'AVL Tree');
  assert.ok(url.startsWith('https://www.youtube.com/results?search_query='));
  assert.ok(url.includes('AVL'));
});

test('B.Tech planner marks schedule unset when empty, handles exact date/today/past accurately, and dataset excludes lab lists', () => {
  const ds = dataset.subjects.find((s) => s.id === 'bcs301')!;
  const now = new Date(2026, 11, 27); // 27 Dec 2026 local

  const unsetPlan = generateBTechSubjectPlan(ds, { ...createDefaultBTechState(), selectedSubjectIds: ['bcs301'] }, now);
  assert.equal(unsetPlan.isScheduleSet, false);

  const nineDayPlan = generateBTechSubjectPlan(
    ds,
    { ...createDefaultBTechState(), selectedSubjectIds: ['bcs301'], subjectExamDates: { bcs301: '2027-01-05' } },
    now
  );
  assert.equal(nineDayPlan.isScheduleSet, true);
  assert.equal(nineDayPlan.daysLeft, 9);
  assert.equal(nineDayPlan.urgency, 'balanced');
  assert.ok(nineDayPlan.days[0].dateLabel.includes('Today'));
  assert.ok(nineDayPlan.days[1].dateLabel.includes('Tomorrow'));

  const todayPlan = generateBTechSubjectPlan(
    ds,
    { ...createDefaultBTechState(), selectedSubjectIds: ['bcs301'], subjectExamDates: { bcs301: '2026-12-27' } },
    now
  );
  assert.equal(todayPlan.isExamToday, true);
  assert.equal(todayPlan.urgency, 'emergency');

  const pastPlan = generateBTechSubjectPlan(
    ds,
    { ...createDefaultBTechState(), selectedSubjectIds: ['bcs301'], subjectExamDates: { bcs301: '2026-12-20' } },
    now
  );
  assert.equal(pastPlan.isPastDate, true);

  for (const y of dataset.years) {
    for (const g of y.extras) {
      assert.equal(/labs$/i.test(g.label.trim()), false, `Lab group should be removed: ${g.label}`);
      for (const item of g.items) {
        assert.equal(/\blab\b/i.test(item), false, `Lab item should be removed: ${item}`);
      }
    }
  }
});
