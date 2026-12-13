import type { Category, Unit } from '../data/ingredients';
export type { Category, Unit };
export interface PantryItem { id: string; name: string; category: Category; qty: number; unit: Unit }
export interface RecipeIngredient { name: string; qty: number; unit: Unit; raw: string }
export interface Recipe { id: string; title: string; servings: number; ingredients: RecipeIngredient[]; steps: string[]; source?: string; minutes?: number; builtin?: boolean }
export interface Person { id: string; name: string; nogo: string[]; dislikes: string[]; eating?: boolean }
export interface ShoppingItem { id: string; name: string; qty: number; unit: Unit; category: Category; done: boolean; promo?: string }
export interface Promo { name: string; info: string; until?: string }
