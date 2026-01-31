import { describe, it, expect } from 'vitest';
import { screen } from '@inquirer/testing/vitest';
import { createPrompt, useState, useKeypress, isEnterKey } from '@inquirer/core';

// Import demos AFTER @inquirer/testing/vitest to ensure mocks are applied
import confirmDemo from './src/demos/confirm.ts';
import inputDemo from './src/demos/input.ts';
import selectDemo from './src/demos/select.ts';
import checkboxDemo from './src/demos/checkbox.ts';

describe('@inquirer/demo E2E tests', () => {
  describe('screen.getScreen()', () => {
    it('returns the current prompt screen', async () => {
      const demo = confirmDemo();

      // First prompt shows "Confirm?"
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

      // Complete first prompt
      screen.keypress('enter');

      // Second prompt shows different message
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm with default to no? (y/N)"`);

      // Complete remaining prompts
      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm with your custom transformer function? (Y/n)"`);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

      screen.keypress('enter');
      await demo;
    });

    it('returns raw output when raw: true', async () => {
      const demo = confirmDemo();
      await screen.nextPrompt();

      // Raw output includes ANSI codes
      const raw = screen.getScreen({ raw: true });
      expect(raw).toContain('Confirm?');
      // Raw should contain escape sequences (longer or equal)
      expect(raw.length).toBeGreaterThanOrEqual(screen.getScreen().length);

      // Complete all prompts
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');

      await demo;
    });
  });

  describe('screen.getFullOutput({ raw: true })', () => {
    it('accumulates all output across prompts', async () => {
      const demo = confirmDemo();
      await screen.nextPrompt();

      // First prompt
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);
      screen.keypress('enter');
      await screen.nextPrompt();

      // Second prompt shows different message
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm with default to no? (y/N)"`);

      // Full output should contain both prompts
      expect(screen.getFullOutput({ raw: true })).toMatchInlineSnapshot(`
        "? Confirm? (Y/n)[18G[2K[G✔ Confirm? Yes[15G
        [?25h? Confirm with default to no? (y/N)[37G"
      `);

      // Complete remaining prompts
      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm with your custom transformer function? (Y/n)"`);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

      screen.keypress('enter');
      await demo;

      expect(screen.getFullOutput({ raw: true })).toMatchInlineSnapshot(`
        "? Confirm? (Y/n)[18G[2K[G✔ Confirm? Yes[15G
        [?25h? Confirm with default to no? (y/N)[37G[2K[G✔ Confirm with default to no? No[33G
        [?25h? Confirm with your custom transformer function? (Y/n)[56G[2K[G✔ Confirm with your custom transformer function? 👍[52G
        [?25h? Confirm? (Y/n)[18G[2K[G✔ Confirm? Yes[15G[2K[G[?25h"
      `);
    });
  });

  describe('screen.type()', () => {
    it('types text into input prompts', async () => {
      const demo = inputDemo();
      await screen.nextPrompt();

      // First prompt asks about food
      expect(screen.getScreen()).toContain('favorite food');
      expect(screen.getScreen()).not.toContain('Pizza');

      // Type answer
      screen.type('Pizza');
      expect(screen.getScreen()).toContain('Pizza');

      screen.keypress('enter');
      await screen.nextPrompt();

      // Second prompt: hex color
      expect(screen.getScreen()).toContain('hex color');
      expect(screen.getScreen()).not.toContain('fff');

      screen.type('fff');
      expect(screen.getScreen()).toContain('fff');
      screen.keypress('enter');
      await screen.nextPrompt();

      // Third prompt: slow validation
      expect(screen.getScreen()).toContain('Slow validation');
      screen.type('42');
      expect(screen.getScreen()).toContain('42');
      screen.keypress('enter');

      await demo;
    }, 10000); // Increase timeout for slow validation
  });

  describe('screen.keypress()', () => {
    it('sends simple key names', async () => {
      const demo = selectDemo();
      await screen.nextPrompt();

      // First prompt shows package manager selection
      expect(screen.getScreen()).toContain('package manager');
      expect(screen.getScreen()).toContain('npm');

      // Arrow down to yarn
      screen.keypress('down');
      // Selection indicator should move (yarn is now highlighted)
      expect(screen.getScreen()).toContain('yarn');

      screen.keypress('enter');
      await screen.nextPrompt();

      // Second prompt: favorite letter
      expect(screen.getScreen()).toContain('favorite letter');
      screen.keypress('enter');
      await screen.nextPrompt();

      // Third prompt: without loop
      expect(screen.getScreen()).toContain('without loop');
      screen.keypress('enter');
      await screen.nextPrompt();

      // Fourth prompt: recipe
      expect(screen.getScreen()).toContain('recipe');
      screen.keypress('enter');

      await demo;
    });

    it('sends key objects with modifiers', async () => {
      const demo = checkboxDemo();
      await screen.nextPrompt();

      // Shows checkbox prompt with package managers
      expect(screen.getScreen()).toContain('package manager');
      expect(screen.getScreen()).toContain('npm');

      // Space to toggle selection
      screen.keypress({ name: 'space' });

      // Item should now be selected (checkmark visible)
      expect(screen.getScreen()).toContain('npm');

      screen.keypress('enter');
      await screen.nextPrompt();

      // Second prompt: favorite letters
      expect(screen.getScreen()).toContain('favorite letters');
      screen.keypress('enter');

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
      await screen.nextPrompt();

      // Screen should show the custom prompt
      expect(screen.getScreen()).toContain('Custom:');
      expect(screen.getScreen()).toContain('Press keys');
      expect(screen.getScreen()).toContain('(0 keys pressed)');

      // Press some keys using keypress() to emit key events
      screen.keypress('a');
      screen.keypress('b');
      screen.keypress('c');
      expect(screen.getScreen()).toContain('(3 keys pressed)');

      // Submit
      screen.keypress('enter');
      const answer = await answerPromise;

      expect(answer).toBe(3);
    });
  });

  describe('screen.clear()', () => {
    it('resets screen state', async () => {
      // First run
      const demo1 = confirmDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toContain('Confirm?');
      expect(screen.getScreen()).toContain('(Y/n)');

      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await demo1;

      // Clear the screen
      screen.clear();

      // Second run - screen should be fresh
      const demo2 = confirmDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toContain('Confirm?');

      // Full output should NOT contain multiple "Confirm?" entries from first run
      // (since we cleared)
      const outputAfterClear = screen.getFullOutput({ raw: true });
      // Count occurrences - should only have one "Confirm?" from second run
      const matches = outputAfterClear.match(/Confirm\?/g) || [];
      expect(matches.length).toBe(1);

      // Complete second demo
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');

      await demo2;
    });
  });
});
