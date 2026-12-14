import LendingWorkspace from './workspace/LendingWorkspace'

/** Stable entry point retained for existing route imports. */
export default function LendingOperations({institutionSlug}:{institutionSlug?:string}={}) {
  return <LendingWorkspace institutionSlug={institutionSlug} />
}
