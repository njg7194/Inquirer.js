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
    const output = screenInstance._onPromptStart();

    const promise = prompt(config, {
      ...context,
      input: screenInstance.input,
      output,
    });

    screenInstance._setActivePromise(promise);
    return promise;
  };
}

// Mock individual prompt packages
// Note: @inquirer/prompts just re-exports these, so mocking individual packages covers both import styles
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
