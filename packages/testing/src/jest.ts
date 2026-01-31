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
    return prompt(config, {
      ...context,
      input: screenInstance.input,
      output: screenInstance.output,
    });
  };
}

// Mock @inquirer/prompts which re-exports all prompts
// Note: @inquirer/editor is not supported as it opens an external editor
jest.mock('@inquirer/prompts', () => {
  const actual = jest.requireActual('@inquirer/prompts');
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
