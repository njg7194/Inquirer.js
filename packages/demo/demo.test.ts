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
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('Confirm?');
      expect(screen.getScreen()).toContain('(Y/n)');

      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('default to no');
      expect(screen.getScreen()).toContain('(y/N)');

      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('transformer');

      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('Confirm?');

      screen.keypress('enter');
      await demo;
    });
  });

  describe('screen.getFullOutput()', () => {
    it('accumulates all output across prompts', async () => {
      const demo = confirmDemo();
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('Confirm?');
      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('default to no');

      // Full output contains both prompts
      const fullOutput = screen.getFullOutput();
      expect(fullOutput).toContain('Confirm?');
      expect(fullOutput).toContain('default to no');

      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await demo;

      // Final output contains all prompts
      const finalOutput = screen.getFullOutput();
      expect(finalOutput).toContain('Confirm?');
      expect(finalOutput).toContain('default to no');
      expect(finalOutput).toContain('transformer');
    });
  });

  describe('screen.type()', () => {
    it('types text into input prompts', async () => {
      const demo = inputDemo();
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('favorite food');
      expect(screen.getScreen()).not.toContain('Pizza');

      screen.type('Pizza');
      expect(screen.getScreen()).toContain('Pizza');

      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('hex color');

      screen.type('fff');
      expect(screen.getScreen()).toContain('fff');
      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('Slow validation');
      screen.type('42');
      screen.keypress('enter');

      await demo;
    }, 10000);
  });

  describe('screen.keypress()', () => {
    it('sends simple key names', async () => {
      const demo = selectDemo();
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('package manager');
      expect(screen.getScreen()).toContain('npm');

      screen.keypress('down');
      expect(screen.getScreen()).toContain('yarn');

      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('favorite letter');
      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('without loop');
      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('recipe');
      screen.keypress('enter');

      await demo;
    });

    it('sends key objects with modifiers', async () => {
      const demo = checkboxDemo();
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('package manager');
      expect(screen.getScreen()).toContain('npm');

      screen.keypress({ name: 'space' });
      expect(screen.getScreen()).toContain('npm');

      screen.keypress('enter');
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('favorite letters');
      screen.keypress('enter');

      await demo;
    });
  });

  describe('screen.register()', () => {
    it('wraps custom prompts to use shared screen I/O', async () => {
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

      const wrappedPrompt = screen.register(customPrompt);
      const answerPromise = wrappedPrompt({ message: 'Press keys' });
      await screen.nextPrompt();

      expect(screen.getScreen()).toContain('Custom:');
      expect(screen.getScreen()).toContain('Press keys');
      expect(screen.getScreen()).toContain('(0 keys pressed)');

      screen.keypress('a');
      screen.keypress('b');
      screen.keypress('c');
      expect(screen.getScreen()).toContain('(3 keys pressed)');

      screen.keypress('enter');
      const answer = await answerPromise;

      expect(answer).toBe(3);
    });
  });

  describe('screen.clear()', () => {
    it('resets screen state between test runs', async () => {
      const demo1 = confirmDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toContain('Confirm?');

      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await demo1;

      screen.clear();

      const demo2 = confirmDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toContain('Confirm?');

      // After clear, full output only contains second run
      const matches = screen.getFullOutput().match(/Confirm\?/g) || [];
      expect(matches.length).toBe(1);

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
