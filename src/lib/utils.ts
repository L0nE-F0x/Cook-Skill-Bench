import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateStreak(completedTimestamps: number[]): number {
  if (completedTimestamps.length === 0) return 0;
  
  // Convert timestamps to local date strings (YYYY-MM-DD)
  const uniqueDates = Array.from(
    new Set(completedTimestamps.map(ts => format(new Date(ts), 'yyyy-MM-dd')))
  ).sort((a, b) => b.localeCompare(a)); // Sort descending (newest first)
  
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = format(yesterday, 'yyyy-MM-dd');
  
  // If no session was logged today or yesterday, the streak is active but 0.
  if (uniqueDates[0] !== todayStr && uniqueDates[0] !== yesterdayStr) {
    return 0;
  }
  
  let streak = 0;
  let checkDate = new Date(uniqueDates[0]);
  
  while (true) {
    const checkStr = format(checkDate, 'yyyy-MM-dd');
    if (uniqueDates.includes(checkStr)) {
      streak++;
      // Move back by one day
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }
  
  return streak;
}
