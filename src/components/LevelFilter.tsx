import { useEffect, useState } from 'react';
import './level-filter.css';

/**
 * Kademe filtresi (owner, 30 Nov 2026: "ilkokul, ortaokul, lise … ayrım net olmalı, filtreler iyi çalışmalı").
 * Kademe → sınıf düzeyi, one control for every list. The choice is kept while moving between pages, and a level the
 * school has no grade in is not offered.
 */
export type SchoolLevel = 'ILKOKUL' | 'ORTAOKUL' | 'LISE';
export const LEVELS: Array<{ id: SchoolLevel; label: string; grades: number[] }> = [
  { id: 'ILKOKUL', label: 'İlkokul', grades: [1, 2, 3, 4] },
  { id: 'ORTAOKUL', label: 'Ortaokul', grades: [5, 6, 7, 8] },
  { id: 'LISE', label: 'Lise', grades: [9, 10, 11, 12] },
];
export type LevelChoice = { level: SchoolLevel | null; grade: number | null };
export const ALL_LEVELS: LevelChoice = { level: null, grade: null };

export function levelOfGrade(grade: unknown): SchoolLevel | null {
  const g = Number(grade);
  return LEVELS.find((l) => l.grades.includes(g))?.id ?? null;
}

/** Does a row with this grade pass the choice? Rows without a grade (cross-grade exams) pass only "Tümü". */
export function matchesLevel(grade: unknown, choice: LevelChoice) {
  if (!choice.level) return true;
  if (choice.grade) return Number(grade) === choice.grade;
  return levelOfGrade(grade) === choice.level;
}

const KEY = 'anunex.levelFilter';
export function readLevelChoice(): LevelChoice {
  try { const v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (v && (v.level === null || LEVELS.some((l) => l.id === v.level))) return { level: v.level, grade: Number(v.grade) || null }; } catch { /* storage unavailable */ }
  return ALL_LEVELS;
}
function save(choice: LevelChoice) { try { sessionStorage.setItem(KEY, JSON.stringify(choice)); } catch { /* storage unavailable */ } }

export function useLevelChoice(): [LevelChoice, (c: LevelChoice) => void] {
  const [choice, setChoice] = useState<LevelChoice>(readLevelChoice);
  return [choice, (c) => { save(c); setChoice(c); }];
}

export function LevelFilter({ value, onChange, grades }: { value: LevelChoice; onChange: (c: LevelChoice) => void; grades?: Array<number | null | undefined> }) {
  const present = new Set((grades || []).map(Number).filter((g) => g >= 1 && g <= 12));
  const offered = grades ? LEVELS.filter((l) => l.grades.some((g) => present.has(g))) : LEVELS;
  const current = LEVELS.find((l) => l.id === value.level);
  // a remembered level the school no longer has falls back to "Tümü"
  useEffect(() => { if (value.level && grades && !offered.some((l) => l.id === value.level)) onChange(ALL_LEVELS); }, [value.level, offered.length]);
  const tab = (on: boolean) => `level-filter-tab${on ? ' active' : ''}`;
  return <div className="level-filter" role="group" aria-label="Kademe ve sınıf düzeyi">
    <div className="level-filter-levels" role="tablist" aria-label="Kademe">
      <button type="button" role="tab" aria-selected={!value.level} className={tab(!value.level)} onClick={() => onChange(ALL_LEVELS)}>Tümü</button>
      {offered.map((l) => <button key={l.id} type="button" role="tab" aria-selected={value.level === l.id} className={tab(value.level === l.id)} onClick={() => onChange({ level: l.id, grade: null })}>{l.label}</button>)}
    </div>
    {current && <div className="level-filter-grades" aria-label="Sınıf düzeyi">
      <button type="button" aria-pressed={!value.grade} className={tab(!value.grade)} onClick={() => onChange({ level: current.id, grade: null })}>Hepsi</button>
      {current.grades.filter((g) => !grades || present.has(g)).map((g) => <button key={g} type="button" aria-pressed={value.grade === g} className={tab(value.grade === g)} onClick={() => onChange({ level: current.id, grade: g })}>{g}. sınıf</button>)}
    </div>}
  </div>;
}
