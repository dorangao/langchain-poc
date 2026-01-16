# Agent Guidelines

These instructions apply to work within this repository.

## Best Practices
- Prefer small, incremental changes with clear intent.
- Keep logic simple and explicit; add brief comments only when needed.
- Use robust selectors and explicit waits in test code.
- Avoid flaky patterns; add timeouts and retries where appropriate.
- Update docs when behavior, defaults, or paths change.

## Generated Scripts Policy
- Generated specs are overwritten on each run. Always fix issues by updating the generator in `poc2_test_automation/python/agent.py` (or related templates) and then regenerating.
- If you need to tweak a specific spec for local debugging, save it a different name in `wdio-runner/specs/` and leave the generated output untouched.
