---
name: tdd
description: Test-driven development with a strict red-green-refactor loop, built in small vertical slices that test behaviour through public interfaces. Use this whenever the user asks for TDD, "test first", "write tests", "red green refactor", or when implementing or fixing any non-trivial logic (parsers, prompt builders, state machines, ranking, data transforms, bug fixes) where a wrong result would be silent - even if the user does not explicitly mention tests.
---

# Test-Driven Development

Write the test that describes the behaviour you want, watch it fail, make it pass with
the simplest code, then clean up. Repeat in small steps. The point is not coverage
numbers; it is that every piece of logic is pinned down by an example that would catch
a regression, and that the design stays simple because you only build what a test demands.

## The loop

1. **Pick one behaviour.** A single, observable thing: "when hints are empty, the
   fallback engine returns the three default replies". Not "the engine".
2. **Red - write one failing test.** Use the public interface the real caller will use.
   Run it and confirm it fails *for the right reason* (assertion failure, not a typo or
   missing import). A test you never saw fail proves nothing.
3. **Green - make it pass with the simplest code.** Hard-coding is fine if the next
   test will force generalisation. Do not add behaviour no test asks for.
4. **Refactor - with all tests green.** Remove duplication, improve names, extract
   functions. Run the tests after each change.
5. **Commit or checkpoint** when a slice is green, then pick the next behaviour.

## Vertical slices, not horizontal layers

Do not write all the tests first and all the code later. Do not build the whole data
layer before any behaviour works. Each cycle should cut through every layer it needs,
end to end, for one behaviour. This keeps feedback fast and avoids tests that encode
guesses about an imagined design.

## What makes a good test

- **Tests behaviour, not implementation.** Assert on outputs and observable effects,
  not on private helpers or call counts. If a refactor that keeps behaviour breaks the
  test, the test was too coupled.
- **Reads like a specification.** Name it as a sentence: `"strips numbering and quotes
  from model output"`. Arrange, act, assert - visibly separated.
- **One reason to fail.** Several assertions are fine if they describe one behaviour.
- **Deterministic.** No real network, clock or randomness - inject them. For AI or
  model calls, test the code around the model (prompt construction, output parsing,
  fallbacks, timeouts), and feed the parser realistic messy model outputs as fixtures.
- **Fast.** The whole suite should run in seconds so you run it constantly.

## Mocking rules

Mock only at system boundaries you do not own: network, model runtimes, speech APIs,
storage, time. Never mock your own modules just to isolate them - that tests the mock.
Prefer passing dependencies as arguments over global patching.

## Bugs

Every bug fix starts with a failing test that reproduces the bug. Then fix it. The test
stays forever.

## Choosing a test runner

Use whatever the project already has. If there is none:
- Node available: `node --test` with `node:assert/strict` (zero dependencies).
- Browser-only project: a small `tests.html` page that imports the modules, runs the
  test functions and prints pass/fail counts, plus a global `window.__TEST_RESULTS__`
  so the results can be read automatically.
- Python: `pytest`.

## Reporting

When you finish, report honestly: how many tests, which pass, which fail and why, and
anything that is untested (for example, UI that was only checked by eye). Never claim
tests pass without having run them.
