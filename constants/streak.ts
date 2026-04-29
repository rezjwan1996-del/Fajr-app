import { loadStreakData, saveStreakData, StreakData } from './storage';

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function yesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toDateString(d);
}

function today(): string {
  return toDateString(new Date());
}

export async function completeToday(): Promise<StreakData> {
  const data = await loadStreakData();
  const todayStr = today();

  console.log('Voor completeToday():', JSON.stringify(data));
  console.log('today():', todayStr);
  console.log('yesterday():', yesterday());

  // Vandaag al geregistreerd — geen wijziging
  if (data.lastCompletedDate === todayStr) {
    console.log('Al geregistreerd vandaag — geen wijziging');
    return data;
  }

  const newStreak = data.lastCompletedDate === yesterday()
    ? data.currentStreak + 1
    : 1;

  const updated: StreakData = {
    currentStreak: newStreak,
    lastCompletedDate: todayStr,
    longestStreak: Math.max(newStreak, data.longestStreak),
  };

  console.log('Na completeToday():', JSON.stringify(updated));

  await saveStreakData(updated);
  return updated;
}

export async function getStreakData(): Promise<StreakData> {
  return loadStreakData();
}

// Geeft array van 7 booleans terug: afgelopen week (ma t/m vandaag)
// true = die dag is gedaan
export function getWeekDays(data: StreakData): boolean[] {
  const days: boolean[] = [];
  const todayStr = today();

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = toDateString(d);

    // Een dag is gedaan als hij valt binnen de streak teruggerekend
    // vanaf de lastCompletedDate
    if (!data.lastCompletedDate || data.currentStreak === 0) {
      days.push(false);
      continue;
    }

    const last = new Date(data.lastCompletedDate);
    const diff = Math.round(
      (last.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Dag is gedaan als: diff >= 0 (niet na lastCompleted)
    // en diff < currentStreak (valt binnen de aaneengesloten reeks)
    days.push(diff >= 0 && diff < data.currentStreak);
  }

  return days;
}

export const WEEK_LABELS = ['M', 'D', 'W', 'D', 'V', 'Z', 'Z'];
