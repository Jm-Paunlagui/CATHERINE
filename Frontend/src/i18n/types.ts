/**
 * Client-safe dictionary type. Type-only: erased at compile time, so importing it never
 * pulls a dictionary (or any server module) into a client bundle.
 */
export type { Dictionary } from "./dictionaries/en-US";
