/**
 * File: lib/utils.ts
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: Small helpers shared across the project.
 * Inputs: class names (cn), and the Supabase environment variables (hasEnvVars).
 * Processing: cn() joins class names with clsx and resolves conflicting Tailwind classes
 * with tailwind-merge, so a later class such as p-4 replaces an earlier p-2. hasEnvVars
 * checks that both Supabase variables are set, so the proxy can skip its session check
 * when they are missing.
 * Output: the cn() function and the hasEnvVars flag.
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// This check can be removed, it is just for tutorial purposes
export const hasEnvVars =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
