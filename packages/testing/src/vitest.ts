import { vi, beforeEach } from 'vitest';
import type { Context, Prompt } from '@inquirer/type';
import { Screen } from './screen.js';

// Global screen instance - exported for tests
const screenInstance: Screen = new Screen();
export { screenInstance as screen };

// Reset before each test
beforeEach(() => {
  screenInstance.clear();
});

// Helper to wrap a prompt with shared screen I/O
function wrapPrompt<Value, Config>(
  prompt: Prompt<Value, Config>,
): Prompt<Value, Config> {
  return (config: Config, context?: Context): Promise<Value> => {
    return prompt(config, {
      ...context,
      input: screenInstance.input,
      output: screenInstance.output,
    });
  };
}

// Mock @inquirer/prompts which re-exports all prompts
// Note: @inquirer/editor is not supported as it opens an external editor
vi.mock('@inquirer/prompts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/prompts')>();

  return {
    ...actual,
    input: wrapPrompt(actual.input),
    select: wrapPrompt(actual.select),
    confirm: wrapPrompt(actual.confirm),
    checkbox: wrapPrompt(actual.checkbox),
    password: wrapPrompt(actual.password),
    expand: wrapPrompt(actual.expand),
    rawlist: wrapPrompt(actual.rawlist),
    number: wrapPrompt(actual.number),
    search: wrapPrompt(actual.search),
    // editor is intentionally not mocked - it opens an external editor
  };
});

// Mock individual packages for apps that import directly
vi.mock('@inquirer/input', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/input')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/select', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/select')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/confirm', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/confirm')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/checkbox', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/checkbox')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/password', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/password')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/expand', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/expand')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/rawlist', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/rawlist')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/number', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/number')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

vi.mock('@inquirer/search', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/search')>();
  return { ...actual, default: wrapPrompt(actual.default) };
});

// Re-export Screen class and KeypressEvent type for advanced use cases
export { Screen, type KeypressEvent } from './screen.js';
