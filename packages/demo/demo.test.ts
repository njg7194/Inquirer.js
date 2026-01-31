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
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"? Confirm with default to no? (y/N)"`,
      );

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"? Confirm with your custom transformer function? (Y/n)"`,
      );

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

      screen.keypress('enter');
      await demo;

      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "? Confirm? (Y/n)✔ Confirm? Yes
        ? Confirm with default to no? (y/N)✔ Confirm with default to no? No
        ? Confirm with your custom transformer function? (Y/n)✔ Confirm with your custom transformer function? 👍
        ? Confirm? (Y/n)✔ Confirm? Yes"
      `);
    });
  });

  describe('screen.getFullOutput()', () => {
    it('accumulates all output across prompts', async () => {
      const demo = confirmDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"? Confirm with default to no? (y/N)"`,
      );

      // Full output contains both prompts
      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "? Confirm? (Y/n)✔ Confirm? Yes
        ? Confirm with default to no? (y/N)"
      `);

      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await screen.nextPrompt();
      screen.keypress('enter');
      await demo;

      // Final output contains all prompts
      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "? Confirm? (Y/n)✔ Confirm? Yes
        ? Confirm with default to no? (y/N)✔ Confirm with default to no? No
        ? Confirm with your custom transformer function? (Y/n)✔ Confirm with your custom transformer function? 👍
        ? Confirm? (Y/n)✔ Confirm? Yes"
      `);
    });
  });

  describe('screen.type()', () => {
    it('types text into input prompts', async () => {
      const demo = inputDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"? What's your favorite food? (Croissant)"`,
      );

      screen.type('Pizza');
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"? What's your favorite food? Pizza"`,
      );

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Enter an hex color?"`);

      screen.type('fff');
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Enter an hex color? fff"`);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"? (Slow validation) provide a number:"`,
      );

      screen.type('42');
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"? (Slow validation) provide a number: 42"`,
      );

      screen.keypress('enter');
      await demo;

      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "? What's your favorite food? (Croissant)? What's your favorite food? P? What's your favorite food? Pi? What's your favorite food? Piz? What's your favorite food? Pizz? What's your favorite food? Pizza? What's your favorite food? Pizza✔ What's your favorite food? Pizza
        ? Enter an hex color?? Enter an hex color? f? Enter an hex color? ff? Enter an hex color? fff? Enter an hex color? fff✔ Enter an hex color? fff
        ? (Slow validation) provide a number:? (Slow validation) provide a number: 4? (Slow validation) provide a number: 42? (Slow validation) provide a number: 42⠋ (Slow validation) provide a number: 42⠙ (Slow validation) provide a number: 42⠹ (Slow validation) provide a number: 42⠸ (Slow validation) provide a number: 42⠼ (Slow validation) provide a number: 42⠴ (Slow validation) provide a number: 42⠦ (Slow validation) provide a number: 42⠧ (Slow validation) provide a number: 42⠇ (Slow validation) provide a number: 42⠏ (Slow validation) provide a number: 42⠋ (Slow validation) provide a number: 42⠙ (Slow validation) provide a number: 42⠹ (Slow validation) provide a number: 42⠸ (Slow validation) provide a number: 42⠼ (Slow validation) provide a number: 42⠴ (Slow validation) provide a number: 42⠦ (Slow validation) provide a number: 42⠧ (Slow validation) provide a number: 42⠇ (Slow validation) provide a number: 42⠏ (Slow validation) provide a number: 42⠋ (Slow validation) provide a number: 42⠙ (Slow validation) provide a number: 42⠹ (Slow validation) provide a number: 42⠸ (Slow validation) provide a number: 42⠼ (Slow validation) provide a number: 42⠴ (Slow validation) provide a number: 42⠦ (Slow validation) provide a number: 42⠧ (Slow validation) provide a number: 42⠇ (Slow validation) provide a number: 42⠏ (Slow validation) provide a number: 42⠋ (Slow validation) provide a number: 42⠙ (Slow validation) provide a number: 42⠹ (Slow validation) provide a number: 42⠹ (Slow validation) provide a number: 42✔ (Slow validation) provide a number: 42
        "
      `);
    }, 10000);
  });

  describe('screen.keypress()', () => {
    it('navigates with arrow keys', async () => {
      const demo = selectDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select a package manager
        ❯ npm
          yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        npm is the most popular package manager
        ↑↓ navigate • ⏎ select"
      `);

      screen.keypress('down');
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select a package manager
          npm
        ❯ yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        yarn is an awesome package manager
        ↑↓ navigate • ⏎ select"
      `);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select your favorite letter
         == Alphabet (choices cycle as you scroll through) ==
        ❯ A
          B
          C
          D
          E
          F

        ↑↓ navigate • ⏎ select"
      `);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select your favorite letter (example without loop)
         == Alphabet (choices cycle as you scroll through) ==
        ❯ A
          B
          C
          D
          E
          F

        ↑↓ navigate • ⏎ select"
      `);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select a recipe
        ❯ Spaghetti Carbonara
            Eggs, Pecorino Romano, Pancetta
            30 minutes
          Margherita Pizza
            Tomatoes, Mozzarella, Basil
            45 minutes
          Caesar Salad

        ↑↓ navigate • ⏎ select"
      `);

      screen.keypress('enter');
      await demo;

      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "? Select a package manager
        ❯ npm
          yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        npm is the most popular package manager
        ↑↓ navigate • ⏎ select? Select a package manager
          npm
        ❯ yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        yarn is an awesome package manager
        ↑↓ navigate • ⏎ select✔ Select a package manager yarn
        ? Select your favorite letter
         == Alphabet (choices cycle as you scroll through) ==
        ❯ A
          B
          C
          D
          E
          F

        ↑↓ navigate • ⏎ select✔ Select your favorite letter A
        ? Select your favorite letter (example without loop)
         == Alphabet (choices cycle as you scroll through) ==
        ❯ A
          B
          C
          D
          E
          F

        ↑↓ navigate • ⏎ select✔ Select your favorite letter (example without loop) A
        ? Select a recipe
        ❯ Spaghetti Carbonara
            Eggs, Pecorino Romano, Pancetta
            30 minutes
          Margherita Pizza
            Tomatoes, Mozzarella, Basil
            45 minutes
          Caesar Salad

        ↑↓ navigate • ⏎ select✔ Select a recipe Spaghetti Carbonara
        "
      `);
    });

    it('toggles with space key', async () => {
      const demo = checkboxDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select a package manager
        ❯◯ npm
         ◯ yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        ↑↓ navigate • space select • a all • i invert • ⏎ submit"
      `);

      screen.keypress({ name: 'space' });
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select a package manager
        ❯◉ npm
         ◯ yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        ↑↓ navigate • space select • a all • i invert • ⏎ submit"
      `);

      screen.keypress('enter');
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`
        "? Select your favorite letters
         == Alphabet (choices cycle as you scroll through) ==
        ❯◉ A
         ◯ B
         ◉ C
         ◯ D
         ◯ E
         ◯ F

        ↑↓ navigate • space select • a all • i invert • ⏎ submit"
      `);

      screen.keypress('enter');
      await demo;

      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "? Select a package manager
        ❯◯ npm
         ◯ yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        ↑↓ navigate • space select • a all • i invert • ⏎ submit? Select a package manager
        ❯◉ npm
         ◯ yarn
         ──────────────
        - jspm (disabled)
        - pnpm (pnpm is not available)

        ↑↓ navigate • space select • a all • i invert • ⏎ submit✔ Select a package manager npm
        ? Select your favorite letters
         == Alphabet (choices cycle as you scroll through) ==
        ❯◉ A
         ◯ B
         ◉ C
         ◯ D
         ◯ E
         ◯ F

        ↑↓ navigate • space select • a all • i invert • ⏎ submit✔ Select your favorite letters A, C
        "
      `);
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
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"Custom: Press keys (0 keys pressed)"`,
      );

      screen.keypress('a');
      screen.keypress('b');
      screen.keypress('c');
      expect(screen.getScreen()).toMatchInlineSnapshot(
        `"Custom: Press keys (3 keys pressed)"`,
      );

      screen.keypress('enter');
      const answer = await answerPromise;
      expect(answer).toBe(3);

      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "Custom: Press keys (0 keys pressed)Custom: Press keys (1 keys pressed)Custom: Press keys (2 keys pressed)Custom: Press keys (3 keys pressed)
        "
      `);
    });
  });

  describe('screen.clear()', () => {
    it('resets screen state between test runs', async () => {
      const demo1 = confirmDemo();
      await screen.nextPrompt();
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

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
      expect(screen.getScreen()).toMatchInlineSnapshot(`"? Confirm? (Y/n)"`);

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

      expect(screen.getFullOutput()).toMatchInlineSnapshot(`
        "? Confirm? (Y/n)✔ Confirm? Yes
        ? Confirm with default to no? (y/N)✔ Confirm with default to no? No
        ? Confirm with your custom transformer function? (Y/n)✔ Confirm with your custom transformer function? 👍
        ? Confirm? (Y/n)✔ Confirm? Yes"
      `);
    });
  });
});
