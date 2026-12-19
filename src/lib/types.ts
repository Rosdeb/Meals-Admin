export type Role = 'OWNER' | 'MANAGER' | 'MEMBER';
export type RateMode = 'calculated' | 'fixed';
export type SplitRule = 'equal' | 'byRoomRent' | 'proratedDays' | 'selectedMembers';
export type ExpenseStatus = 'pending' | 'approved' | 'rejected';
export type DepositStatus = 'pending' | 'confirmed' | 'rejected';

export const CATEGORIES = [
  'rice', 'fish', 'chicken', 'beef', 'egg', 'oil', 'potato', 'onion', 'garlic',
  'vegetables', 'dal', 'spices', 'milk', 'gas', 'other',
] as const;
export type Category = (typeof CATEGORIES)[number] | 'fishMeat' | 'oilSpices';

export interface MessSettings {
  rateMode: RateMode;
  fixedRate: number;
  guestMealWeight: number;
  defaultBreakfast: number;
  defaultLunch: number;
  defaultDinner: number;
}
export interface Mess {
  id: string;
  name: string;
  address: string;
  settings: MessSettings;
}
export interface Room { id: string; name: string; rent: number; capacity: number }
export interface Member {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  roomId: string | null;
  joinDate: string; // YYYY-MM-DD
  leaveDate: string | null;
  isActive: boolean;
}
export interface MealEntry {
  memberId: string;
  date: string; // YYYY-MM-DD
  breakfast: number;
  lunch: number;
  dinner: number;
  guest: number;
  locked: boolean;
}
export interface Bazar {
  id: string;
  date: string;
  amount: number;
  category: Category;
  note: string;
  boughtByMemberId: string;
  boughtByName: string;
  status: ExpenseStatus;
  paidFromFund: boolean;
}
export interface Deposit {
  id: string;
  memberId: string;
  memberName: string;
  date: string;
  amount: number; // negative when deducted
  method: string;
  reference: string;
  note: string;
  status: DepositStatus;
  recordedByName: string;
}
export interface Shared {
  id: string;
  month: string;
  title: string;
  amount: number;
  splitRule: SplitRule;
  selectedMemberIds: string[];
}
export interface MealRequest {
  id: string;
  memberId: string;
  memberName: string;
  date: string;
  breakfast: number;
  lunch: number;
  dinner: number;
  guest: number;
  note: string;
}
export interface Statement {
  memberId: string;
  memberName: string;
  role: string;
  totalMeals: number;
  mealRate: number;
  mealCost: number;
  sharedExpensesCost: number;
  totalCost: number;
  totalDeposits: number;
  bazarPaid: number;
  previousBalance: number;
  netBalance: number;
  sharedExpenseBreakdown: Record<string, number>;
  formulaDescription: string;
}
export interface Closing {
  id: string;
  month: string;
  totalMeals: number;
  totalBazar: number;
  mealRate: number;
  closedBy: string;
  closedAt: string;
  snapshots: Statement[];
}
export interface Summary {
  month: string;
  totalMeals: number;
  totalBazar: number;
  calculatedMealRate: number;
  effectiveMealRate: number;
  totalSharedExpenses: number;
  totalDeposits: number;
  statements: Statement[];
}
