# E2E Testing Implementation Plan

## Overview

Add support for testing full CLI applications that use Inquirer prompts, by providing module-level mocks for vitest and jest that intercept all prompt I/O.

## Goals

1. **Backward compatible**: Existing `render()` function remains unchanged
2. **Framework-specific**: Separate entry points for vitest (`@inquirer/testing/vitest`) and jest (`@inquirer/testing/jest`)
3. **Global `screen` object**: Same interface as `render()` returns, but stateful across all prompts
4. **Testable**: Use the vitest interface to test `@inquirer/demo` package

## API Design

### Entry Points

```typescript
// @inquirer/testing - existing (unchanged)
import { render } from '@inquirer/testing';

// @inquirer/testing/vitest - new
import { screen } from '@inquirer/testing/vitest';

// @inquirer/testing/jest - new
import { screen } from '@inquirer/testing/jest';
```

### `screen` Object Interface

```typescript
interface Screen {
  // Get the last rendered screen content (ANSI stripped by default)
  getScreen(options?: { raw?: boolean }): string;

  // Get all output since test started (raw)
  getFullOutput(): string;

  // Input simulation
  events: {
    type(text: string): void;
    keypress(key: string | KeypressEvent): void;
  };

  // Utility methods
  clear(): void;  // Reset screen state between test cases if needed

  // Register a custom prompt for mocking
  register<Value, Config>(prompt: Prompt<Value, Config>): Prompt<Value, Config>;
}

interface KeypressEvent {
  name?: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
}
```

### Usage Example

```typescript
// tests/cli.test.ts
import { describe, it, expect } from 'vitest';
import { screen } from '@inquirer/testing/vitest';
import { myCliCommand } from '../src/cli.js';

describe('my CLI', () => {
  it('asks for name and email', async () => {
    const result = myCliCommand();

    // First prompt
    expect(screen.getScreen()).toContain('What is your name?');
    screen.events.type('John');
    screen.events.keypress('enter');

    // Second prompt
    await vi.waitFor(() => {
      expect(screen.getScreen()).toContain('What is your email?');
    });
    screen.events.type('john@example.com');
    screen.events.keypress('enter');

    await expect(result).resolves.toEqual({
      name: 'John',
      email: 'john@example.com'
    });
  });
});
```

## File Structure

```
packages/testing/
├── src/
│   ├── index.ts              # Existing render() function (unchanged)
│   ├── buffered-stream.ts    # Extract BufferedStream class (shared)
│   ├── screen.ts             # Screen class implementation (shared)
│   ├── vitest.ts             # Vitest mocks + exports
│   └── jest.ts               # Jest mocks + exports
├── package.json              # Add new exports
└── IMPLEMENTATION_PLAN.md    # This file
```

## Implementation Details

### Phase 1: Refactor Shared Code

Extract `BufferedStream` and create `Screen` class from current `index.ts`:

**buffered-stream.ts**
```typescript
import { Stream } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';

export class BufferedStream extends Stream.Writable {
  #fullOutput: string = '';
  #chunks: string[] = [];
  #rawChunks: string[] = [];

  override _write(chunk: Buffer, _encoding: string, callback: () => void) {
    const str = chunk.toString();
    this.#fullOutput += str;
    this.#rawChunks.push(str);

    if (stripVTControlCharacters(str).trim().length > 0) {
      this.#chunks.push(str);
    }
    callback();
  }

  getLastChunk({ raw }: { raw?: boolean } = {}): string {
    const chunks = raw ? this.#rawChunks : this.#chunks;
    return chunks.at(-1) ?? '';
  }

  getFullOutput(): string {
    return this.#fullOutput;
  }

  clear(): void {
    this.#fullOutput = '';
    this.#chunks = [];
    this.#rawChunks = [];
  }
}
```

**screen.ts**
```typescript
import { stripVTControlCharacters } from 'node:util';
import MuteStream from 'mute-stream';
import { BufferedStream } from './buffered-stream.js';

export class Screen {
  #input: MuteStream;
  #output: BufferedStream;

  constructor() {
    this.#input = new MuteStream();
    this.#input.unmute();
    this.#output = new BufferedStream();
  }

  get input(): MuteStream {
    return this.#input;
  }

  get output(): BufferedStream {
    return this.#output;
  }

  getScreen({ raw }: { raw?: boolean } = {}): string {
    const lastScreen = this.#output.getLastChunk({ raw: Boolean(raw) });
    return raw ? lastScreen : stripVTControlCharacters(lastScreen).trim();
  }

  getFullOutput(): string {
    return this.#output.getFullOutput();
  }

  events = {
    keypress: (key: string | { name?: string; ctrl?: boolean; meta?: boolean; shift?: boolean }) => {
      if (typeof key === 'string') {
        this.#input.emit('keypress', null, { name: key });
      } else {
        this.#input.emit('keypress', null, key);
      }
    },
    type: (text: string) => {
      this.#input.write(text);
      for (const char of text) {
        this.#input.emit('keypress', null, { name: char });
      }
    },
  };

  clear(): void {
    // Create fresh streams
    this.#input = new MuteStream();
    this.#input.unmute();
    this.#output = new BufferedStream();
  }
}
```

### Phase 2: Vitest Implementation

**vitest.ts**
```typescript
import { vi, beforeEach } from 'vitest';
import { Screen } from './screen.js';
import type { Context } from '@inquirer/type';

// Global screen instance
export const screen = new Screen();

// Reset before each test
beforeEach(() => {
  screen.clear();
});

// Create a mock wrapper that injects our streams
function createMock<Value, Config>(
  originalModule: string,
  exportName: string = 'default'
) {
  return vi.hoisted(() => {
    return {
      [exportName]: async (config: Config, context?: Context): Promise<Value> => {
        // Dynamic import to get the real implementation
        const mod = await vi.importActual<{ [key: string]: (config: Config, context?: Context) => Promise<Value> }>(originalModule);
        const prompt = mod[exportName];

        // Inject our shared streams
        return prompt(config, {
          ...context,
          input: screen.input,
          output: screen.output,
        });
      },
    };
  });
}

// Mock all prompt packages
vi.mock('@inquirer/input', () => createMock('@inquirer/input'));
vi.mock('@inquirer/select', () => createMock('@inquirer/select'));
vi.mock('@inquirer/confirm', () => createMock('@inquirer/confirm'));
vi.mock('@inquirer/checkbox', () => createMock('@inquirer/checkbox'));
vi.mock('@inquirer/password', () => createMock('@inquirer/password'));
vi.mock('@inquirer/expand', () => createMock('@inquirer/expand'));
vi.mock('@inquirer/rawlist', () => createMock('@inquirer/rawlist'));
vi.mock('@inquirer/number', () => createMock('@inquirer/number'));
vi.mock('@inquirer/editor', () => createMock('@inquirer/editor'));
vi.mock('@inquirer/search', () => createMock('@inquirer/search'));

// Also mock @inquirer/prompts which re-exports all prompts
vi.mock('@inquirer/prompts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@inquirer/prompts')>();

  const wrapPrompt = <V, C>(prompt: (config: C, context?: Context) => Promise<V>) => {
    return (config: C, context?: Context) => prompt(config, {
      ...context,
      input: screen.input,
      output: screen.output,
    });
  };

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
    editor: wrapPrompt(actual.editor),
    search: wrapPrompt(actual.search),
  };
});
```

### Phase 3: Package.json Updates

```json
{
  "exports": {
    ".": "./src/index.ts",
    "./vitest": "./src/vitest.ts",
    "./jest": "./src/jest.ts",
    "./package.json": "./package.json"
  },
  "publishConfig": {
    "exports": {
      ".": {
        "types": "./dist/index.d.ts",
        "default": "./dist/index.js"
      },
      "./vitest": {
        "types": "./dist/vitest.d.ts",
        "default": "./dist/vitest.js"
      },
      "./jest": {
        "types": "./dist/jest.d.ts",
        "default": "./dist/jest.js"
      },
      "./package.json": "./package.json"
    }
  },
  "peerDependencies": {
    "@types/node": ">=18",
    "vitest": ">=1.0.0",
    "jest": ">=29.0.0"
  },
  "peerDependenciesMeta": {
    "@types/node": { "optional": true },
    "vitest": { "optional": true },
    "jest": { "optional": true }
  }
}
```

### Phase 4: Demo Package Tests

Create tests in `packages/demo/` that use the vitest interface:

**packages/demo/demo.test.ts**
```typescript
import { describe, it, expect, vi } from 'vitest';
import { screen } from '@inquirer/testing/vitest';

// Import demo modules
import inputDemo from './src/demos/input.js';
import selectDemo from './src/demos/select.js';
import confirmDemo from './src/demos/confirm.js';
import checkboxDemo from './src/demos/checkbox.js';

describe('@inquirer/demo E2E tests', () => {
  describe('screen.getScreen()', () => {
    it('returns the current prompt screen', async () => {
      const demo = confirmDemo();

      expect(screen.getScreen()).toContain('Confirm?');

      screen.events.keypress('enter');
      await demo;
    });

    it('returns raw output when raw: true', async () => {
      const demo = confirmDemo();

      // Raw output includes ANSI codes
      const raw = screen.getScreen({ raw: true });
      expect(raw).toContain('Confirm?');
      // Raw should be different (contain escape sequences)
      expect(raw.length).toBeGreaterThanOrEqual(screen.getScreen().length);

      screen.events.keypress('enter');
      await demo;
    });
  });

  describe('screen.getFullOutput()', () => {
    it('accumulates all output across prompts', async () => {
      const demo = confirmDemo();

      // First prompt
      screen.events.keypress('enter');

      // Wait for next prompt
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('Confirm with default to no?');
      });

      // Full output should contain both prompts
      const fullOutput = screen.getFullOutput();
      expect(fullOutput).toContain('Confirm?');
      expect(fullOutput).toContain('Confirm with default to no?');

      // Complete remaining prompts
      screen.events.keypress('enter');
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('custom transformer');
      });
      screen.events.keypress('enter');
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('Confirm?');
      });
      screen.events.keypress('enter');

      await demo;
    });
  });

  describe('screen.events.type()', () => {
    it('types text into input prompts', async () => {
      const demo = inputDemo();

      expect(screen.getScreen()).toContain("What's your favorite food?");

      screen.events.type('Pizza');
      expect(screen.getScreen()).toContain('Pizza');

      screen.events.keypress('enter');

      // Wait for next prompt and complete the demo
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('hex color');
      });
      screen.events.type('fff');
      screen.events.keypress('enter');

      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('Slow validation');
      });
      screen.events.type('42');
      screen.events.keypress('enter');

      await demo;
    });
  });

  describe('screen.events.keypress()', () => {
    it('sends simple key names', async () => {
      const demo = selectDemo();

      expect(screen.getScreen()).toContain('Select a package manager');
      expect(screen.getScreen()).toContain('npm');

      // Arrow down to yarn
      screen.events.keypress('down');
      expect(screen.getScreen()).toContain('yarn');

      screen.events.keypress('enter');

      // Complete remaining prompts
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('favorite letter');
      });
      screen.events.keypress('enter');

      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('without loop');
      });
      screen.events.keypress('enter');

      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('recipe');
      });
      screen.events.keypress('enter');

      await demo;
    });

    it('sends key objects with modifiers', async () => {
      const demo = checkboxDemo();

      expect(screen.getScreen()).toContain('Select a package manager');

      // Space to toggle selection
      screen.events.keypress({ name: 'space' });

      // Ctrl+A to select all (if supported)
      screen.events.keypress({ name: 'a', ctrl: true });

      screen.events.keypress('enter');

      // Complete remaining prompts
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('favorite letters');
      });
      screen.events.keypress('enter');

      await demo;
    });
  });

  describe('screen.clear()', () => {
    it('resets screen state', async () => {
      // First interaction
      const demo1 = confirmDemo();
      expect(screen.getScreen()).toContain('Confirm?');
      screen.events.keypress('enter');

      // Manually clear (normally done by beforeEach)
      screen.clear();

      // Start fresh
      const demo2 = confirmDemo();
      expect(screen.getScreen()).toContain('Confirm?');
      // Full output should not contain previous run
      expect(screen.getFullOutput()).not.toContain('Answer:');

      // Cleanup
      screen.events.keypress('enter');
      await vi.waitFor(() => screen.getScreen().includes('default to no'));
      screen.events.keypress('enter');
      await vi.waitFor(() => screen.getScreen().includes('transformer'));
      screen.events.keypress('enter');
      await vi.waitFor(() => screen.getScreen().includes('Confirm?'));
      screen.events.keypress('enter');

      await Promise.all([demo1, demo2]);
    });
  });
});
```

## Testing Strategy

The demo tests serve dual purposes:
1. **Validate the testing library itself** - Ensure `screen.*` methods work correctly
2. **Provide usage examples** - Show how to test real CLI apps

### Test Coverage for `screen` Methods

| Method | Test Case |
|--------|-----------|
| `screen.getScreen()` | Returns current prompt content |
| `screen.getScreen({ raw: true })` | Returns raw ANSI output |
| `screen.getFullOutput()` | Accumulates all output |
| `screen.events.type()` | Types text character by character |
| `screen.events.keypress(string)` | Sends simple key names |
| `screen.events.keypress(object)` | Sends keys with modifiers |
| `screen.clear()` | Resets state between tests |

## Implementation Order

1. **Extract shared code** (`buffered-stream.ts`, `screen.ts`) - DONE
2. **Update `index.ts`** to use extracted classes - DONE
3. **Implement `vitest.ts`** with mocks - DONE
4. **Update `package.json`** exports - DONE
5. **Add demo tests** (`packages/demo/demo.test.ts`) - DONE
6. **Run tests** and iterate - DONE
7. **Implement `jest.ts`** (similar pattern) - TODO
8. **Documentation** (README updates) - TODO

## Key Implementation Details

### Stream Lifecycle Issue

A critical discovery during implementation: prompts close their output stream when they complete. This was causing the `BufferedStream` to become unusable after the first prompt.

**Solution**: Override `end()` in `BufferedStream` to be a no-op:

```typescript
override end(): this {
  // Do nothing - we don't want the stream to close
  return this;
}
```

This allows multiple sequential prompts to write to the same stream.

### Usage Pattern

Users must import `@inquirer/testing/vitest` at the TOP of their test file, BEFORE importing any modules that use Inquirer prompts:

```typescript
// CORRECT - import testing module first
import { screen } from '@inquirer/testing/vitest';
import myCliTool from './cli.js';  // Uses @inquirer/prompts internally

// INCORRECT - this won't work
import myCliTool from './cli.js';
import { screen } from '@inquirer/testing/vitest';  // Too late!
```

The `vi.mock()` calls are hoisted by vitest, but they need to be in the same file that imports the test module.

## Design Decisions

1. **Multiple concurrent prompts**: Not supported. Prompts are assumed to run sequentially.

2. **`inquirer` legacy package**: Not mocked. Only `@inquirer/prompts` and individual `@inquirer/*` packages.

3. **Editor prompt**: Not supported. The editor prompt opens an external editor which cannot be meaningfully mocked.

4. **Custom prompts**: Provide `screen.register(prompt)` method to register custom prompts for mocking.

## Future Enhancements

- `screen.waitFor(text)` - Wait for specific text to appear
- `screen.waitForPrompt()` - Wait for any prompt to be ready
- `screen.answerWith(value)` - High-level helper to complete a prompt
- Support for testing `inquirer` legacy API
