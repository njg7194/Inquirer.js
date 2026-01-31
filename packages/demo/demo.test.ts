import { describe, it, expect, vi } from 'vitest';
import { screen } from '@inquirer/testing/vitest';
import { createPrompt, useState, useKeypress, isEnterKey } from '@inquirer/core';

// Import demos AFTER @inquirer/testing/vitest to ensure mocks are applied
import confirmDemo from './src/demos/confirm.ts';
import inputDemo from './src/demos/input.ts';
import selectDemo from './src/demos/select.ts';
import checkboxDemo from './src/demos/checkbox.ts';

// Helper to wait for prompt to render
const waitForRender = () => new Promise(resolve => setTimeout(resolve, 100));

describe('@inquirer/demo E2E tests', () => {
  describe('screen.getScreen()', () => {
    it('returns the current prompt screen', async () => {
      const demo = confirmDemo();
      await waitForRender();

      expect(screen.getScreen()).toContain('Confirm?');

      // Complete all prompts in the demo
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');

      await demo;
    });

    it('returns raw output when raw: true', async () => {
      const demo = confirmDemo();
      await waitForRender();

      // Raw output includes ANSI codes
      const raw = screen.getScreen({ raw: true });
      expect(raw).toContain('Confirm?');
      // Raw should contain escape sequences (longer or equal)
      expect(raw.length).toBeGreaterThanOrEqual(screen.getScreen().length);

      // Complete all prompts
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');

      await demo;
    });
  });

  describe('screen.getFullOutput()', () => {
    it('accumulates all output across prompts', async () => {
      const demo = confirmDemo();
      await waitForRender();

      // First prompt
      screen.events.keypress('enter');

      // Wait for second prompt to render
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('default to no');
      }, { timeout: 1000 });

      // Full output should contain both prompts
      const fullOutput = screen.getFullOutput();
      expect(fullOutput).toContain('Confirm?');
      expect(fullOutput).toContain('default to no');

      // Complete remaining prompts
      screen.events.keypress('enter');
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('transformer');
      }, { timeout: 1000 });
      screen.events.keypress('enter');
      await vi.waitFor(() => {
        expect(screen.getScreen()).toContain('Confirm?');
      }, { timeout: 1000 });
      screen.events.keypress('enter');

      await demo;
    });
  });

  describe('screen.events.type()', () => {
    it('types text into input prompts', async () => {
      const demo = inputDemo();
      await waitForRender();

      expect(screen.getScreen()).toContain('favorite food');

      screen.events.type('Pizza');
      expect(screen.getScreen()).toContain('Pizza');

      screen.events.keypress('enter');
      await waitForRender();

      // Second prompt: hex color
      expect(screen.getScreen()).toContain('hex color');
      screen.events.type('fff');
      screen.events.keypress('enter');
      await waitForRender();

      // Third prompt: slow validation
      expect(screen.getScreen()).toContain('Slow validation');
      screen.events.type('42');
      screen.events.keypress('enter');

      await demo;
    }, 10000); // Increase timeout for slow validation
  });

  describe('screen.events.keypress()', () => {
    it('sends simple key names', async () => {
      const demo = selectDemo();
      await waitForRender();

      expect(screen.getScreen()).toContain('package manager');
      expect(screen.getScreen()).toContain('npm');

      // Arrow down to yarn
      screen.events.keypress('down');

      screen.events.keypress('enter');
      await waitForRender();

      // Second prompt
      expect(screen.getScreen()).toContain('favorite letter');
      screen.events.keypress('enter');
      await waitForRender();

      // Third prompt
      expect(screen.getScreen()).toContain('without loop');
      screen.events.keypress('enter');
      await waitForRender();

      // Fourth prompt
      expect(screen.getScreen()).toContain('recipe');
      screen.events.keypress('enter');

      await demo;
    });

    it('sends key objects with modifiers', async () => {
      const demo = checkboxDemo();
      await waitForRender();

      expect(screen.getScreen()).toContain('package manager');

      // Space to toggle selection
      screen.events.keypress({ name: 'space' });

      screen.events.keypress('enter');
      await waitForRender();

      // Second prompt
      expect(screen.getScreen()).toContain('favorite letters');
      screen.events.keypress('enter');

      await demo;
    });
  });

  describe('screen.register()', () => {
    it('wraps custom prompts to use shared screen I/O', async () => {
      // Create a simple custom prompt that tracks keypress count
      const customPrompt = createPrompt<number, { message: string }>((config, done) => {
        const [count, setCount] = useState(0);

        useKeypress((key) => {
          if (isEnterKey(key)) {
            done(count);
          } else {
            setCount(count + 1);
          }
        });

        return `Custom: ${config.message} (${count} keys pressed)`;
      });

      // Register the custom prompt with the screen
      const wrappedPrompt = screen.register(customPrompt);

      // Use the wrapped prompt
      const answerPromise = wrappedPrompt({ message: 'Press keys' });
      await waitForRender();

      // Screen should show the custom prompt
      expect(screen.getScreen()).toContain('Custom:');
      expect(screen.getScreen()).toContain('Press keys');
      expect(screen.getScreen()).toContain('(0 keys pressed)');

      // Press some keys
      screen.events.keypress('a');
      screen.events.keypress('b');
      screen.events.keypress('c');
      expect(screen.getScreen()).toContain('(3 keys pressed)');

      // Submit
      screen.events.keypress('enter');
      const answer = await answerPromise;

      expect(answer).toBe(3);
    });
  });

  describe('screen.clear()', () => {
    it('resets screen state', async () => {
      // First run
      const demo1 = confirmDemo();
      await waitForRender();
      expect(screen.getScreen()).toContain('Confirm?');

      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await demo1;

      // Clear the screen
      screen.clear();

      // Second run - screen should be fresh
      const demo2 = confirmDemo();
      await waitForRender();
      expect(screen.getScreen()).toContain('Confirm?');

      // Full output should NOT contain multiple "Confirm?" entries from first run
      // (since we cleared)
      const outputAfterClear = screen.getFullOutput();
      // Count occurrences - should only have one "Confirm?" from second run
      const matches = outputAfterClear.match(/Confirm\?/g) || [];
      expect(matches.length).toBe(1);

      // Complete second demo
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');
      await waitForRender();
      screen.events.keypress('enter');

      await demo2;
    });
  });
});
