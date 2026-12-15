import { expect, test } from '@playwright/test';
import { runNative } from '../helpers/shell.js';

const validator = 'tools/check-commit-message.sh';

const accepted = [
  'fix: preserve keyboard focus',
  'feat(layout)!: adjust the grid contract',
  'Docs: explain sign-off',
  'chore(build tooling): tidy the checks',
  'build-deps: update tooling',
  'fix: 日本語の説明',
  'revert: restore the previous layout\n\nRefs: #42\n',
  'feat: add a token\r\n\r\nDescribe the behavior.\r\n\r\nBREAKING CHANGE: remove an alias.\r\n',
  'fix: restore the control\n\nReviewed-by: A Reviewer\nRefs #42\n',
];

const rejected = [
  '',
  'Restore the control',
  'fix control',
  'fix:control',
  'fix:\tcontrol',
  'fix:    ',
  'fix(): restore the control',
  'fix( ): restore the control',
  'fix!: ',
  'fix!!: restore the control',
  'fix (forms): restore the control',
  'fix(forms): restore the control\nMissing blank line.',
  'fix: restore the control\nBREAKING CHANGE: remove an alias.',
  '\nfix: leading blank line',
  'fixup! fix: temporary autosquash commit',
  'Merge branch main',
];

for (const [messages, status] of [[accepted, 0], [rejected, 1]] as const) {
  for (const [index, input] of messages.entries()) {
    test(`commit message ${status === 0 ? 'accepts' : 'rejects'} case ${index + 1}`, () => {
      const result = runNative(validator, [], { input });
      expect(result.status, result.stderr).toBe(status);
      if (status === 1) expect(result.stderr).toContain('Conventional Commits 1.0.0');
    });
  }
}

test('commit range rejects unsafe and missing revisions', () => {
  expect(runNative(validator, ['HEAD', 'HEAD']).status).toBe(2);
  expect(runNative(validator, ['a'.repeat(40), 'b'.repeat(40)]).status).not.toBe(0);
});
