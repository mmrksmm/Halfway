import { test, assert } from './harness.js';
import { choicesIn } from '../src/engine/choice.js';

test('choice: finds the two options in an either-or question', () => {
  assert.deepEqual(choicesIn('Would you like coffee or tea?'), ['Coffee', 'Tea']);
  assert.deepEqual(choicesIn('Do you want soup or a sandwich?'), ['Soup', 'Sandwich']);
  assert.deepEqual(choicesIn('Are you hot or cold?'), ['Hot', 'Cold']);
  assert.deepEqual(choicesIn('Shall we go outside or stay in?'), ['Go outside', 'Stay in']);
  assert.deepEqual(choicesIn('Now or later?'), ['Now', 'Later']);
});

test('choice: answers from the person\'s side ("your leg" becomes "my leg")', () => {
  assert.deepEqual(choicesIn('Is it your leg or your back?'), ['My leg', 'My back']);
});

test('choice: yes/no questions and statements are not choices', () => {
  assert.equal(choicesIn('Do you want some tea?'), null);
  assert.equal(choicesIn('Tea or coffee.'), null);
  assert.equal(choicesIn('Do you want tea or not?'), null);
  assert.equal(choicesIn('Do you want tea or something else?'), null);
  assert.equal(choicesIn('Is it hot or cold or warm?'), null);
  assert.equal(choicesIn(''), null);
});

test('choice: long options are left to the hints', () => {
  assert.equal(choicesIn('Do you want to go or would you rather we stayed at home tonight?'), null);
});
