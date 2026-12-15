# Business Suite payroll calculations

Converted the two executable files in the original Smart ERP `src/lib/payroll/` folder:

- `formula-engine.ts`: original recursive-descent arithmetic parser, validation helpers, preview, dependency extraction and circular-dependency detection. It uses no `eval()`.
- `compute-salary-slip.ts`: original salary computation rules rewritten as a pure React-compatible TypeScript service.

## Salary calculation behavior retained

- Active salary structure and ordered components.
- Earning components calculated before deductions.
- Component formula overrides and fixed-amount overrides.
- Component abbreviation references in later formulas.
- Optional payment-day proration.
- Commission included in gross pay.
- Employer contributions tracked separately.
- Components marked do-not-include-in-total remain visible but do not affect totals.
- Advance recovery for disbursed and partially recovered advances, capped at outstanding balance.
- Two-decimal currency rounding and original validation errors.

## React/Supabase architecture

The source function accepted a Drizzle `TenantDb` and queried employee profiles, salary structures, components and advances directly. This conversion separates computation from persistence: `computeSalarySlip` receives a typed employee/structure/component/advance snapshot and returns the calculated slip. This keeps the algorithm deterministic and avoids reintroducing Drizzle or server-only database dependencies into the Vite client.

The corresponding Business Suite payroll tables and secure payroll-run persistence workflow must be ported before the UI can load these inputs or save finalized salary slips. No payroll schema or data access layer is invented here.

The source also contains two Jest test files. They were reviewed as behavioral references but have not been copied because the repository's test-runner configuration has not been established for this feature. No tests or build were run.
