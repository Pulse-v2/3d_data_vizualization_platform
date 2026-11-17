// Uses the global `expect` (test.globals = true) instead of `import { expect } from 'vitest'`:
// on Windows a workspace opened as `c:\…` vs `C:\…` can load two vitest instances, and
// importing 'vitest' here would then extend the wrong one.
import * as matchers from '@testing-library/jest-dom/matchers'

expect.extend(matchers)
