# Request a feature

When the user asks for a new feature in plain words, use the
`request_feature` tool first. It saves a plan under
`.opencode/requests/<slug>.md` and records the request in the Activity Log.

Then follow the plan in order:
1. Check whether the feature already exists — do not rebuild it.
2. Make the smallest change that adds it, keeping existing workflows working.
3. Run the relevant tests and fix any failures.
4. Update the plan status to "done" and record the result in the Activity Log
   with what changed, when, and why.

Do not claim the feature is done until the tests pass.
