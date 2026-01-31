import type { Context, Prompt } from '@inquirer/type';
import { Screen } from './screen.js';

// Global screen instance - exported for tests
const screenInstance: Screen = new Screen();
export { screenInstance as screen };

// Reset before each test (Jest's beforeEach)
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
jest.mock('@inquirer/input', () => {
  const actual = jest.requireActual('@inquirer/input');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/select', () => {
  const actual = jest.requireActual('@inquirer/select');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/confirm', () => {
  const actual = jest.requireActual('@inquirer/confirm');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/checkbox', () => {
  const actual = jest.requireActual('@inquirer/checkbox');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/password', () => {
  const actual = jest.requireActual('@inquirer/password');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/expand', () => {
  const actual = jest.requireActual('@inquirer/expand');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/rawlist', () => {
  const actual = jest.requireActual('@inquirer/rawlist');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/number', () => {
  const actual = jest.requireActual('@inquirer/number');
  return { ...actual, default: wrapPrompt(actual.default) };
});

jest.mock('@inquirer/search', () => {
  const actual = jest.requireActual('@inquirer/search');
  return { ...actual, default: wrapPrompt(actual.default) };
});

// Re-export Screen class and KeypressEvent type for advanced use cases
export { Screen, type KeypressEvent } from './screen.js';
